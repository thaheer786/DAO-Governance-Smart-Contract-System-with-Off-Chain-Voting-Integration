const hre = require("hardhat");

/**
 * Interaction script to demonstrate DAO governance workflow
 * 
 * This script demonstrates:
 * 1. Creating a proposal
 * 2. Voting on the proposal
 * 3. Queuing the proposal
 * 4. Executing the proposal
 */
async function main() {
  console.log("🎯 DAO Governance Interaction Demo\n");

  // Get signers
  const [deployer, voter1, voter2] = await hre.ethers.getSigners();
  console.log("Deployer:", deployer.address);
  console.log("Voter 1:", voter1.address);
  console.log("Voter 2:", voter2.address, "\n");

  // Load deployment addresses (you'll need to update these after deployment)
  const GOV_TOKEN_ADDRESS = process.env.GOV_TOKEN_ADDRESS || "YOUR_GOV_TOKEN_ADDRESS";
  const GOVERNOR_ADDRESS = process.env.GOVERNOR_ADDRESS || "YOUR_GOVERNOR_ADDRESS";
  const TREASURY_ADDRESS = process.env.TREASURY_ADDRESS || "YOUR_TREASURY_ADDRESS";

  // Get contract instances
  const govToken = await hre.ethers.getContractAt("GOVToken", GOV_TOKEN_ADDRESS);
  const governor = await hre.ethers.getContractAt("DAOGovernor", GOVERNOR_ADDRESS);
  const treasury = await hre.ethers.getContractAt("Treasury", TREASURY_ADDRESS);

  console.log("📋 Contract Addresses:");
  console.log("GOVToken:", GOV_TOKEN_ADDRESS);
  console.log("Governor:", GOVERNOR_ADDRESS);
  console.log("Treasury:", TREASURY_ADDRESS, "\n");

  // Step 1: Distribute tokens and delegate
  console.log("💸 Distributing tokens and delegating...");
  const transferAmount = hre.ethers.parseEther("10000");
  
  let tx = await govToken.transfer(voter1.address, transferAmount);
  await tx.wait();
  console.log(`✅ Transferred ${hre.ethers.formatEther(transferAmount)} GOV to Voter 1`);

  tx = await govToken.transfer(voter2.address, transferAmount);
  await tx.wait();
  console.log(`✅ Transferred ${hre.ethers.formatEther(transferAmount)} GOV to Voter 2`);

  // Delegate voting power
  tx = await govToken.connect(voter1).delegate(voter1.address);
  await tx.wait();
  console.log("✅ Voter 1 delegated to self");

  tx = await govToken.connect(voter2).delegate(voter2.address);
  await tx.wait();
  console.log("✅ Voter 2 delegated to self\n");

  // Step 2: Fund the treasury
  console.log("💰 Funding treasury...");
  tx = await treasury.deposit({ value: hre.ethers.parseEther("10") });
  await tx.wait();
  const treasuryBalance = await treasury.getBalance();
  console.log(`✅ Treasury funded with ${hre.ethers.formatEther(treasuryBalance)} ETH\n`);

  // Step 3: Create a proposal
  console.log("📝 Creating proposal...");
  
  // Proposal: Withdraw 1 ETH from treasury to voter1
  const withdrawAmount = hre.ethers.parseEther("1");
  const recipient = voter1.address;
  
  const encodedFunctionCall = treasury.interface.encodeFunctionData("withdrawFunds", [
    recipient,
    withdrawAmount,
  ]);

  const proposalDescription = "Proposal #1: Withdraw 1 ETH from treasury to fund community project";
  
  tx = await governor.propose(
    [TREASURY_ADDRESS],
    [0],
    [encodedFunctionCall],
    proposalDescription
  );
  const receipt = await tx.wait();
  
  // Get proposal ID from event
  const proposalId = receipt.logs[0].args.proposalId;
  console.log("✅ Proposal created!");
  console.log("   Proposal ID:", proposalId.toString());
  console.log("   Description:", proposalDescription, "\n");

  // Step 4: Wait for voting delay
  console.log("⏳ Waiting for voting delay...");
  const votingDelay = await governor.votingDelay();
  await hre.network.provider.send("hardhat_mine", [votingDelay.toString()]);
  console.log(`✅ Mined ${votingDelay} blocks\n`);

  // Step 5: Vote on proposal
  console.log("🗳️  Voting on proposal...");
  
  // Vote: 0 = Against, 1 = For, 2 = Abstain
  tx = await governor.connect(deployer).castVote(proposalId, 1);
  await tx.wait();
  console.log("✅ Deployer voted FOR");

  tx = await governor.connect(voter1).castVote(proposalId, 1);
  await tx.wait();
  console.log("✅ Voter 1 voted FOR");

  tx = await governor.connect(voter2).castVote(proposalId, 1);
  await tx.wait();
  console.log("✅ Voter 2 voted FOR\n");

  // Check proposal state
  let proposalState = await governor.state(proposalId);
  console.log("📊 Current proposal state:", getProposalState(proposalState), "\n");

  // Step 6: Wait for voting period to end
  console.log("⏳ Waiting for voting period to end...");
  const votingPeriod = await governor.votingPeriod();
  await hre.network.provider.send("hardhat_mine", [votingPeriod.toString()]);
  console.log(`✅ Mined ${votingPeriod} blocks\n`);

  proposalState = await governor.state(proposalId);
  console.log("📊 Proposal state after voting:", getProposalState(proposalState), "\n");

  // Step 7: Queue the proposal
  console.log("📥 Queuing proposal...");
  const descriptionHash = hre.ethers.id(proposalDescription);
  
  tx = await governor.queue(
    [TREASURY_ADDRESS],
    [0],
    [encodedFunctionCall],
    descriptionHash
  );
  await tx.wait();
  console.log("✅ Proposal queued\n");

  // Step 8: Wait for timelock delay
  console.log("⏳ Waiting for timelock delay...");
  await hre.network.provider.send("evm_increaseTime", [3600]); // 1 hour
  await hre.network.provider.send("evm_mine");
  console.log("✅ Timelock delay passed\n");

  // Step 9: Execute the proposal
  console.log("⚡ Executing proposal...");
  const balanceBefore = await hre.ethers.provider.getBalance(recipient);
  
  tx = await governor.execute(
    [TREASURY_ADDRESS],
    [0],
    [encodedFunctionCall],
    descriptionHash
  );
  await tx.wait();
  
  const balanceAfter = await hre.ethers.provider.getBalance(recipient);
  const received = balanceAfter - balanceBefore;
  
  console.log("✅ Proposal executed!");
  console.log(`   ${recipient} received ${hre.ethers.formatEther(received)} ETH`);
  console.log(`   Treasury balance: ${hre.ethers.formatEther(await treasury.getBalance())} ETH\n`);

  proposalState = await governor.state(proposalId);
  console.log("📊 Final proposal state:", getProposalState(proposalState), "\n");

  console.log("=".repeat(70));
  console.log("🎉 GOVERNANCE WORKFLOW COMPLETED SUCCESSFULLY!");
  console.log("=".repeat(70));
}

function getProposalState(state) {
  const states = [
    "Pending",
    "Active",
    "Canceled",
    "Defeated",
    "Succeeded",
    "Queued",
    "Expired",
    "Executed"
  ];
  return states[state] || "Unknown";
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
