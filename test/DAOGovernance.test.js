const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture, time } = require("@nomicfoundation/hardhat-network-helpers");

describe("DAO Governance System", function () {
  // Deployment fixture for efficiency
  async function deployGovernanceFixture() {
    const [owner, addr1, addr2, addr3, multisig] = await ethers.getSigners();

    // Deploy GOVToken
    const GOVToken = await ethers.getContractFactory("GOVToken");
    const govToken = await GOVToken.deploy("GovernanceToken", "GOV");
    await govToken.waitForDeployment();

    // Deploy DAOTimelock
    const MIN_DELAY = 3600; // 1 hour
    const DAOTimelock = await ethers.getContractFactory("DAOTimelock");
    const timelock = await DAOTimelock.deploy(
      MIN_DELAY,
      [], // proposers
      [], // executors
      owner.address // admin
    );
    await timelock.waitForDeployment();

    // Deploy DAOGovernor
    const DAOGovernor = await ethers.getContractFactory("DAOGovernor");
    const governor = await DAOGovernor.deploy(
      "DAOGovernor",
      await govToken.getAddress(),
      await timelock.getAddress(),
      multisig.address
    );
    await governor.waitForDeployment();

    // Deploy Treasury
    const Treasury = await ethers.getContractFactory("Treasury");
    const treasury = await Treasury.deploy(await timelock.getAddress());
    await treasury.waitForDeployment();

    // Configure roles
    const PROPOSER_ROLE = await timelock.PROPOSER_ROLE();
    const EXECUTOR_ROLE = await timelock.EXECUTOR_ROLE();
    
    await timelock.grantRole(PROPOSER_ROLE, await governor.getAddress());
    await timelock.grantRole(EXECUTOR_ROLE, ethers.ZeroAddress);

    // Fund treasury
    await treasury.deposit({ value: ethers.parseEther("100") });

    return {
      govToken,
      timelock,
      governor,
      treasury,
      owner,
      addr1,
      addr2,
      addr3,
      multisig,
      MIN_DELAY,
    };
  }

  describe("GOVToken", function () {
    it("Should deploy with correct initial supply", async function () {
      const { govToken, owner } = await loadFixture(deployGovernanceFixture);
      
      const expectedSupply = ethers.parseEther("100000000"); // 100 million
      expect(await govToken.totalSupply()).to.equal(expectedSupply);
      expect(await govToken.balanceOf(owner.address)).to.equal(expectedSupply);
    });

    it("Should have correct name and symbol", async function () {
      const { govToken } = await loadFixture(deployGovernanceFixture);
      
      expect(await govToken.name()).to.equal("GovernanceToken");
      expect(await govToken.symbol()).to.equal("GOV");
    });

    it("Should allow token transfers", async function () {
      const { govToken, owner, addr1 } = await loadFixture(deployGovernanceFixture);
      
      const amount = ethers.parseEther("1000");
      await govToken.transfer(addr1.address, amount);
      
      expect(await govToken.balanceOf(addr1.address)).to.equal(amount);
    });

    it("Should allow delegation of voting power", async function () {
      const { govToken, owner, addr1 } = await loadFixture(deployGovernanceFixture);
      
      await govToken.delegate(owner.address);
      
      const votes = await govToken.getVotes(owner.address);
      expect(votes).to.equal(await govToken.balanceOf(owner.address));
    });

    it("Should track voting power at specific blocks", async function () {
      const { govToken, owner, addr1 } = await loadFixture(deployGovernanceFixture);
      
      await govToken.delegate(owner.address);
      const block1 = await ethers.provider.getBlockNumber();
      
      const amount = ethers.parseEther("1000");
      await govToken.transfer(addr1.address, amount);
      await addr1.sendTransaction({ to: owner.address, value: 0 }); // mine a block
      
      const block2 = await ethers.provider.getBlockNumber();
      
      const votesBlock1 = await govToken.getPastVotes(owner.address, block1);
      const votesBlock2 = await govToken.getPastVotes(owner.address, block2);
      
      expect(votesBlock2).to.be.lt(votesBlock1);
    });

    it("Should allow approve and transferFrom", async function () {
      const { govToken, owner, addr1, addr2 } = await loadFixture(deployGovernanceFixture);
      
      const amount = ethers.parseEther("1000");
      await govToken.approve(addr1.address, amount);
      
      await govToken.connect(addr1).transferFrom(owner.address, addr2.address, amount);
      
      expect(await govToken.balanceOf(addr2.address)).to.equal(amount);
    });
  });

  describe("DAOTimelock", function () {
    it("Should have correct min delay", async function () {
      const { timelock, MIN_DELAY } = await loadFixture(deployGovernanceFixture);
      
      expect(await timelock.getMinDelay()).to.equal(MIN_DELAY);
    });

    it("Should have Governor as proposer", async function () {
      const { timelock, governor } = await loadFixture(deployGovernanceFixture);
      
      const PROPOSER_ROLE = await timelock.PROPOSER_ROLE();
      expect(await timelock.hasRole(PROPOSER_ROLE, await governor.getAddress())).to.be.true;
    });

    it("Should allow anyone to execute (executor role set to address(0))", async function () {
      const { timelock } = await loadFixture(deployGovernanceFixture);
      
      const EXECUTOR_ROLE = await timelock.EXECUTOR_ROLE();
      expect(await timelock.hasRole(EXECUTOR_ROLE, ethers.ZeroAddress)).to.be.true;
    });
  });

  describe("Treasury", function () {
    it("Should be owned by Timelock", async function () {
      const { treasury, timelock } = await loadFixture(deployGovernanceFixture);
      
      expect(await treasury.owner()).to.equal(await timelock.getAddress());
    });

    it("Should accept deposits", async function () {
      const { treasury, addr1 } = await loadFixture(deployGovernanceFixture);
      
      const depositAmount = ethers.parseEther("5");
      await treasury.connect(addr1).deposit({ value: depositAmount });
      
      expect(await treasury.getBalance()).to.be.gte(depositAmount);
    });

    it("Should not allow non-owner to withdraw", async function () {
      const { treasury, addr1 } = await loadFixture(deployGovernanceFixture);
      
      await expect(
        treasury.connect(addr1).withdrawFunds(addr1.address, ethers.parseEther("1"))
      ).to.be.revertedWithCustomError(treasury, "OwnableUnauthorizedAccount");
    });

    it("Should emit Deposited event", async function () {
      const { treasury, addr1 } = await loadFixture(deployGovernanceFixture);
      
      const depositAmount = ethers.parseEther("1");
      await expect(treasury.connect(addr1).deposit({ value: depositAmount }))
        .to.emit(treasury, "Deposited")
        .withArgs(addr1.address, depositAmount);
    });
  });

  describe("DAOGovernor - Configuration", function () {
    it("Should have correct voting parameters", async function () {
      const { governor } = await loadFixture(deployGovernanceFixture);
      
      expect(await governor.votingDelay()).to.equal(1);
      expect(await governor.votingPeriod()).to.equal(50400);
      expect(await governor.proposalThreshold()).to.equal(ethers.parseEther("1000"));
    });

    it("Should have correct quorum (4%)", async function () {
      const { governor, govToken } = await loadFixture(deployGovernanceFixture);
      
      const totalSupply = await govToken.totalSupply();
      const expectedQuorum = totalSupply * BigInt(4) / BigInt(100);
      const currentBlock = await ethers.provider.getBlockNumber();
      
      expect(await governor.quorum(currentBlock - 1)).to.equal(expectedQuorum);
    });

    it("Should use correct token", async function () {
      const { governor, govToken } = await loadFixture(deployGovernanceFixture);
      
      expect(await governor.token()).to.equal(await govToken.getAddress());
    });

    it("Should use correct timelock", async function () {
      const { governor, timelock } = await loadFixture(deployGovernanceFixture);
      
      expect(await governor.timelock()).to.equal(await timelock.getAddress());
    });
  });

  describe("DAOGovernor - Proposal Creation", function () {
    it("Should create a proposal with sufficient voting power", async function () {
      const { governor, govToken, treasury, owner, addr1 } = await loadFixture(deployGovernanceFixture);
      
      // Delegate voting power
      await govToken.delegate(owner.address);
      
      // Create proposal
      const encodedFunctionCall = treasury.interface.encodeFunctionData("withdrawFunds", [
        addr1.address,
        ethers.parseEther("1"),
      ]);
      
      const tx = await governor.propose(
        [await treasury.getAddress()],
        [0],
        [encodedFunctionCall],
        "Test Proposal #1"
      );
      
      expect(tx).to.emit(governor, "ProposalCreated");
    });

    it("Should fail to create proposal without sufficient voting power", async function () {
      const { governor, govToken, treasury, addr1 } = await loadFixture(deployGovernanceFixture);
      
      // Transfer insufficient tokens
      await govToken.transfer(addr1.address, ethers.parseEther("500"));
      await govToken.connect(addr1).delegate(addr1.address);
      
      const encodedFunctionCall = treasury.interface.encodeFunctionData("withdrawFunds", [
        addr1.address,
        ethers.parseEther("1"),
      ]);
      
      await expect(
        governor.connect(addr1).propose(
          [await treasury.getAddress()],
          [0],
          [encodedFunctionCall],
          "Test Proposal"
        )
      ).to.be.revertedWithCustomError(governor, "GovernorInsufficientProposerVotes");
    });

    it("Should not allow proposal creation when paused", async function () {
      const { governor, govToken, treasury, multisig, addr1 } = await loadFixture(deployGovernanceFixture);
      
      await govToken.delegate(multisig.address);
      
      // Pause governance
      await governor.connect(multisig).pause();
      
      const encodedFunctionCall = treasury.interface.encodeFunctionData("withdrawFunds", [
        addr1.address,
        ethers.parseEther("1"),
      ]);
      
      await expect(
        governor.connect(multisig).propose(
          [await treasury.getAddress()],
          [0],
          [encodedFunctionCall],
          "Test Proposal"
        )
      ).to.be.revertedWithCustomError(governor, "EnforcedPause");
    });
  });

  describe("DAOGovernor - Voting", function () {
    async function createProposal(governor, treasury, addr1) {
      const encodedFunctionCall = treasury.interface.encodeFunctionData("withdrawFunds", [
        addr1.address,
        ethers.parseEther("1"),
      ]);
      
      const tx = await governor.propose(
        [await treasury.getAddress()],
        [0],
        [encodedFunctionCall],
        "Test Proposal #1"
      );
      
      const receipt = await tx.wait();
      return receipt.logs[0].args.proposalId;
    }

    it("Should allow voting on active proposals", async function () {
      const { governor, govToken, treasury, owner, addr1 } = await loadFixture(deployGovernanceFixture);
      
      await govToken.delegate(owner.address);
      const proposalId = await createProposal(governor, treasury, addr1);
      
      // Move past voting delay
      await ethers.provider.send("hardhat_mine", ["0x2"]);
      
      const tx = await governor.castVote(proposalId, 1); // Vote FOR
      expect(tx).to.emit(governor, "VoteCast");
    });

    it("Should record vote weight correctly", async function () {
      const { governor, govToken, treasury, owner, addr1 } = await loadFixture(deployGovernanceFixture);
      
      await govToken.delegate(owner.address);
      const proposalId = await createProposal(governor, treasury, addr1);
      
      await ethers.provider.send("hardhat_mine", ["0x2"]);
      
      await governor.castVote(proposalId, 1); // Vote FOR
      
      const hasVoted = await governor.hasVoted(proposalId, owner.address);
      expect(hasVoted).to.be.true;
    });

    it("Should not allow double voting", async function () {
      const { governor, govToken, treasury, owner, addr1 } = await loadFixture(deployGovernanceFixture);
      
      await govToken.delegate(owner.address);
      const proposalId = await createProposal(governor, treasury, addr1);
      
      await ethers.provider.send("hardhat_mine", ["0x2"]);
      
      await governor.castVote(proposalId, 1);
      
      await expect(
        governor.castVote(proposalId, 1)
      ).to.be.revertedWithCustomError(governor, "GovernorAlreadyCastVote");
    });

    it("Should count votes correctly (for, against, abstain)", async function () {
      const { governor, govToken, treasury, owner, addr1, addr2 } = await loadFixture(deployGovernanceFixture);
      
      // Distribute tokens
      await govToken.transfer(addr1.address, ethers.parseEther("10000"));
      await govToken.transfer(addr2.address, ethers.parseEther("10000"));
      
      await govToken.delegate(owner.address);
      await govToken.connect(addr1).delegate(addr1.address);
      await govToken.connect(addr2).delegate(addr2.address);
      
      const proposalId = await createProposal(governor, treasury, addr1);
      
      await ethers.provider.send("hardhat_mine", ["0x2"]);
      
      await governor.castVote(proposalId, 1); // FOR
      await governor.connect(addr1).castVote(proposalId, 0); // AGAINST
      await governor.connect(addr2).castVote(proposalId, 2); // ABSTAIN
      
      const votes = await governor.proposalVotes(proposalId);
      expect(votes.forVotes).to.be.gt(0);
      expect(votes.againstVotes).to.be.gt(0);
      expect(votes.abstainVotes).to.be.gt(0);
    });
  });

  describe("DAOGovernor - Quorum and Execution", function () {
    async function createAndVoteProposal(governor, govToken, treasury, owner, addr1) {
      await govToken.delegate(owner.address);
      
      const encodedFunctionCall = treasury.interface.encodeFunctionData("withdrawFunds", [
        addr1.address,
        ethers.parseEther("1"),
      ]);
      
      const description = "Withdraw 1 ETH";
      const tx = await governor.propose(
        [await treasury.getAddress()],
        [0],
        [encodedFunctionCall],
        description
      );
      
      const receipt = await tx.wait();
      const proposalId = receipt.logs[0].args.proposalId;
      
      // Move past voting delay
      await ethers.provider.send("hardhat_mine", ["0x2"]);
      
      // Vote FOR
      await governor.castVote(proposalId, 1);
      
      return { proposalId, description, encodedFunctionCall };
    }

    it("Should succeed when quorum is met", async function () {
      const { governor, govToken, treasury, owner, addr1 } = await loadFixture(deployGovernanceFixture);
      
      const { proposalId } = await createAndVoteProposal(governor, govToken, treasury, owner, addr1);
      
      // Move past voting period
      await ethers.provider.send("hardhat_mine", ["0xc4e8"]); // 50400 blocks
      
      const state = await governor.state(proposalId);
      expect(state).to.equal(4); // Succeeded
    });

    it("Should allow queuing of successful proposals", async function () {
      const { governor, govToken, treasury, owner, addr1 } = await loadFixture(deployGovernanceFixture);
      
      const { proposalId, description, encodedFunctionCall } = await createAndVoteProposal(
        governor,
        govToken,
        treasury,
        owner,
        addr1
      );
      
      await ethers.provider.send("hardhat_mine", ["0xc4e8"]);
      
      const descriptionHash = ethers.id(description);
      const tx = await governor.queue(
        [await treasury.getAddress()],
        [0],
        [encodedFunctionCall],
        descriptionHash
      );
      
      expect(tx).to.emit(governor, "ProposalQueued");
    });

    it("Should allow execution after timelock delay", async function () {
      const { governor, govToken, treasury, owner, addr1, MIN_DELAY } = await loadFixture(deployGovernanceFixture);
      
      const { proposalId, description, encodedFunctionCall } = await createAndVoteProposal(
        governor,
        govToken,
        treasury,
        owner,
        addr1
      );
      
      await ethers.provider.send("hardhat_mine", ["0xc4e8"]);
      
      const descriptionHash = ethers.id(description);
      await governor.queue(
        [await treasury.getAddress()],
        [0],
        [encodedFunctionCall],
        descriptionHash
      );
      
      // Wait for timelock delay
      await time.increase(MIN_DELAY + 1);
      
      const balanceBefore = await ethers.provider.getBalance(addr1.address);
      
      const tx = await governor.execute(
        [await treasury.getAddress()],
        [0],
        [encodedFunctionCall],
        descriptionHash
      );
      
      expect(tx).to.emit(governor, "ProposalExecuted");
      
      const balanceAfter = await ethers.provider.getBalance(addr1.address);
      expect(balanceAfter).to.be.gt(balanceBefore);
    });

    it("Should not allow execution before timelock delay", async function () {
      const { governor, govToken, treasury, owner, addr1 } = await loadFixture(deployGovernanceFixture);
      
      const { proposalId, description, encodedFunctionCall } = await createAndVoteProposal(
        governor,
        govToken,
        treasury,
        owner,
        addr1
      );
      
      await ethers.provider.send("hardhat_mine", ["0xc4e8"]);
      
      const descriptionHash = ethers.id(description);
      await governor.queue(
        [await treasury.getAddress()],
        [0],
        [encodedFunctionCall],
        descriptionHash
      );
      
      // Try to execute immediately
      await expect(
        governor.execute(
          [await treasury.getAddress()],
          [0],
          [encodedFunctionCall],
          descriptionHash
        )
      ).to.be.reverted;
    });
  });

  describe("DAOGovernor - Off-chain Voting", function () {
    it("Should allow attestor to submit off-chain results", async function () {
      const { governor, govToken, treasury, owner, addr1, multisig } = await loadFixture(deployGovernanceFixture);
      
      await govToken.delegate(owner.address);
      
      const encodedFunctionCall = treasury.interface.encodeFunctionData("withdrawFunds", [
        addr1.address,
        ethers.parseEther("1"),
      ]);
      
      const tx = await governor.propose(
        [await treasury.getAddress()],
        [0],
        [encodedFunctionCall],
        "Off-chain Proposal"
      );
      
      const receipt = await tx.wait();
      const proposalId = receipt.logs[0].args.proposalId;
      
      const submitTx = await governor.connect(multisig).submitOffchainVoteResult(proposalId, true);
      
      expect(submitTx).to.emit(governor, "OffchainVoteResultSubmitted")
        .withArgs(proposalId, true, multisig.address);
    });

    it("Should not allow non-attestor to submit results", async function () {
      const { governor, govToken, treasury, owner, addr1, addr2 } = await loadFixture(deployGovernanceFixture);
      
      await govToken.delegate(owner.address);
      
      const encodedFunctionCall = treasury.interface.encodeFunctionData("withdrawFunds", [
        addr1.address,
        ethers.parseEther("1"),
      ]);
      
      const tx = await governor.propose(
        [await treasury.getAddress()],
        [0],
        [encodedFunctionCall],
        "Off-chain Proposal"
      );
      
      const receipt = await tx.wait();
      const proposalId = receipt.logs[0].args.proposalId;
      
      await expect(
        governor.connect(addr2).submitOffchainVoteResult(proposalId, true)
      ).to.be.revertedWithCustomError(governor, "AccessControlUnauthorizedAccount");
    });
  });

  describe("DAOGovernor - Emergency Pause", function () {
    it("Should allow pauser to pause governance", async function () {
      const { governor, multisig } = await loadFixture(deployGovernanceFixture);
      
      const tx = await governor.connect(multisig).pause();
      expect(tx).to.emit(governor, "GovernancePaused");
      
      expect(await governor.paused()).to.be.true;
    });

    it("Should allow pauser to unpause governance", async function () {
      const { governor, multisig } = await loadFixture(deployGovernanceFixture);
      
      await governor.connect(multisig).pause();
      
      const tx = await governor.connect(multisig).unpause();
      expect(tx).to.emit(governor, "GovernanceUnpaused");
      
      expect(await governor.paused()).to.be.false;
    });

    it("Should not allow non-pauser to pause", async function () {
      const { governor, addr1 } = await loadFixture(deployGovernanceFixture);
      
      await expect(
        governor.connect(addr1).pause()
      ).to.be.revertedWithCustomError(governor, "AccessControlUnauthorizedAccount");
    });
  });

  describe("Integration Test - Full Governance Cycle", function () {
    it("Should complete full governance workflow", async function () {
      const { governor, govToken, treasury, owner, addr1, MIN_DELAY } = await loadFixture(deployGovernanceFixture);
      
      // 1. Delegate voting power
      await govToken.delegate(owner.address);
      
      // 2. Create proposal
      const withdrawAmount = ethers.parseEther("5");
      const encodedFunctionCall = treasury.interface.encodeFunctionData("withdrawFunds", [
        addr1.address,
        withdrawAmount,
      ]);
      
      const description = "Withdraw 5 ETH for development";
      let tx = await governor.propose(
        [await treasury.getAddress()],
        [0],
        [encodedFunctionCall],
        description
      );
      
      let receipt = await tx.wait();
      const proposalId = receipt.logs[0].args.proposalId;
      
      // 3. Wait for voting delay
      await ethers.provider.send("hardhat_mine", ["0x2"]);
      
      // 4. Vote
      await governor.castVote(proposalId, 1);
      
      // 5. Wait for voting period
      await ethers.provider.send("hardhat_mine", ["0xc4e8"]);
      
      // 6. Queue proposal
      const descriptionHash = ethers.id(description);
      await governor.queue(
        [await treasury.getAddress()],
        [0],
        [encodedFunctionCall],
        descriptionHash
      );
      
      // 7. Wait for timelock
      await time.increase(MIN_DELAY + 1);
      
      // 8. Execute proposal
      const treasuryBalanceBefore = await treasury.getBalance();
      const addr1BalanceBefore = await ethers.provider.getBalance(addr1.address);
      
      tx = await governor.execute(
        [await treasury.getAddress()],
        [0],
        [encodedFunctionCall],
        descriptionHash
      );
      
      receipt = await tx.wait();
      
      const treasuryBalanceAfter = await treasury.getBalance();
      const addr1BalanceAfter = await ethers.provider.getBalance(addr1.address);
      
      // Verify state
      expect(await governor.state(proposalId)).to.equal(7); // Executed
      expect(treasuryBalanceAfter).to.equal(treasuryBalanceBefore - withdrawAmount);
      expect(addr1BalanceAfter).to.equal(addr1BalanceBefore + withdrawAmount);
    });
  });
});
