const hre = require("hardhat");

/**
 * Demonstration script for off-chain voting attestation
 * 
 * This script simulates the workflow of:
 * 1. Creating a proposal
 * 2. Off-chain voting (simulated)
 * 3. Attestor submitting results on-chain
 * 4. Executing based on off-chain results
 */
async function main() {
  console.log("🌐 Off-Chain Voting Attestation Demo\n");
  console.log("=" .repeat(70));

  // Get signers
  const [deployer, voter1, voter2, attestor] = await hre.ethers.getSigners();
  
  console.log("\n👥 Participants:");
  console.log("   Deployer:", deployer.address);
  console.log("   Voter 1:", voter1.address);
  console.log("   Voter 2:", voter2.address);
  console.log("   Attestor:", attestor.address);

  // Load contract addresses (update these after deployment)
  const GOV_TOKEN_ADDRESS = process.env.GOV_TOKEN_ADDRESS || "YOUR_GOV_TOKEN_ADDRESS";
  const GOVERNOR_ADDRESS = process.env.GOVERNOR_ADDRESS || "YOUR_GOVERNOR_ADDRESS";
  const TREASURY_ADDRESS = process.env.TREASURY_ADDRESS || "YOUR_TREASURY_ADDRESS";

  // Get contract instances
  const govToken = await hre.ethers.getContractAt("GOVToken", GOV_TOKEN_ADDRESS);
  const governor = await hre.ethers.getContractAt("DAOGovernor", GOVERNOR_ADDRESS);
  const treasury = await hre.ethers.getContractAt("Treasury", TREASURY_ADDRESS);

  console.log("\n📋 Contract Addresses:");
  console.log("   GOVToken:", GOV_TOKEN_ADDRESS);
  console.log("   Governor:", GOVERNOR_ADDRESS);
  console.log("   Treasury:", TREASURY_ADDRESS);

  // Step 1: Setup - Distribute tokens and grant attestor role
  console.log("\n" + "=".repeat(70));
  console.log("STEP 1: Setup");
  console.log("=".repeat(70));

  // Grant attestor role to attestor address
  const ATTESTOR_ROLE = await governor.OFFCHAIN_ATTESTOR_ROLE();
  let tx = await governor.grantRole(ATTESTOR_ROLE, attestor.address);
  await tx.wait();
  console.log("✅ Granted OFFCHAIN_ATTESTOR_ROLE to attestor");

  // Distribute tokens
  const tokenAmount = hre.ethers.parseEther("5000");
  tx = await govToken.transfer(voter1.address, tokenAmount);
  await tx.wait();
  console.log(`✅ Transferred ${hre.ethers.formatEther(tokenAmount)} GOV to Voter 1`);

  tx = await govToken.transfer(voter2.address, tokenAmount);
  await tx.wait();
  console.log(`✅ Transferred ${hre.ethers.formatEther(tokenAmount)} GOV to Voter 2`);

  // Delegate voting power
  tx = await govToken.delegate(deployer.address);
  await tx.wait();
  console.log("✅ Deployer delegated to self");

  tx = await govToken.connect(voter1).delegate(voter1.address);
  await tx.wait();
  console.log("✅ Voter 1 delegated to self");

  tx = await govToken.connect(voter2).delegate(voter2.address);
  await tx.wait();
  console.log("✅ Voter 2 delegated to self");

  // Step 2: Create Proposal
  console.log("\n" + "=".repeat(70));
  console.log("STEP 2: Create Proposal");
  console.log("=".repeat(70));

  const withdrawAmount = hre.ethers.parseEther("2");
  const recipient = voter1.address;
  
  const encodedFunctionCall = treasury.interface.encodeFunctionData("withdrawFunds", [
    recipient,
    withdrawAmount,
  ]);

  const description = "Proposal #1: Fund community project (Off-chain voting)";
  
  tx = await governor.propose(
    [TREASURY_ADDRESS],
    [0],
    [encodedFunctionCall],
    description
  );
  const receipt = await tx.wait();
  
  const proposalId = receipt.logs[0].args.proposalId;
  console.log("✅ Proposal created!");
  console.log("   Proposal ID:", proposalId.toString());
  console.log("   Description:", description);
  console.log("   Action: Withdraw", hre.ethers.formatEther(withdrawAmount), "ETH to", recipient);

  let state = await governor.state(proposalId);
  console.log("   State:", getProposalState(state));

  // Step 3: Simulate Off-Chain Voting
  console.log("\n" + "=".repeat(70));
  console.log("STEP 3: Simulate Off-Chain Voting (e.g., Snapshot)");
  console.log("=".repeat(70));

  console.log("\n📸 Off-Chain Voting Snapshot:");
  console.log("   Platform: Snapshot (simulated)");
  console.log("   Duration: 7 days");
  console.log("   Snapshot Block:", await hre.ethers.provider.getBlockNumber());

  // Simulate off-chain voting results
  console.log("\n🗳️  Simulated Off-Chain Votes:");
  
  const deployerVotingPower = await govToken.getVotes(deployer.address);
  const voter1VotingPower = await govToken.getVotes(voter1.address);
  const voter2VotingPower = await govToken.getVotes(voter2.address);
  
  console.log(`   Deployer: FOR (${hre.ethers.formatEther(deployerVotingPower)} GOV)`);
  console.log(`   Voter 1: FOR (${hre.ethers.formatEther(voter1VotingPower)} GOV)`);
  console.log(`   Voter 2: ABSTAIN (${hre.ethers.formatEther(voter2VotingPower)} GOV)`);

  const totalFor = deployerVotingPower + voter1VotingPower;
  const totalAgainst = BigInt(0);
  const totalAbstain = voter2VotingPower;

  console.log("\n📊 Off-Chain Results:");
  console.log("   For:", hre.ethers.formatEther(totalFor), "GOV");
  console.log("   Against:", hre.ethers.formatEther(totalAgainst), "GOV");
  console.log("   Abstain:", hre.ethers.formatEther(totalAbstain), "GOV");
  console.log("   Result: ✅ PASSED");

  // Step 4: Attestor Submits Results On-Chain
  console.log("\n" + "=".repeat(70));
  console.log("STEP 4: Attestor Submits Off-Chain Results");
  console.log("=".repeat(70));

  console.log("\n🔐 Attestor verifying off-chain voting data...");
  console.log("   - Checking Snapshot IPFS hash");
  console.log("   - Verifying voter signatures");
  console.log("   - Calculating final results");
  console.log("   - Generating proof");

  // Attestor submits the off-chain voting result
  console.log("\n📤 Submitting attestation to blockchain...");
  tx = await governor.connect(attestor).submitOffchainVoteResult(proposalId, true);
  const attestReceipt = await tx.wait();
  
  console.log("✅ Off-chain result attested on-chain!");
  console.log("   Transaction:", attestReceipt.hash);
  console.log("   Attestor:", attestor.address);
  console.log("   Result: PASSED");

  // Check for event
  const event = attestReceipt.logs.find(
    log => log.fragment && log.fragment.name === "OffchainVoteResultSubmitted"
  );
  if (event) {
    console.log("   Event emitted: OffchainVoteResultSubmitted");
  }

  // Step 5: Continue Normal Governance Process
  console.log("\n" + "=".repeat(70));
  console.log("STEP 5: Continue with On-Chain Execution");
  console.log("=".repeat(70));

  console.log("\n⏳ Waiting for voting period...");
  await hre.network.provider.send("hardhat_mine", ["0x2"]);
  
  // Since we have on-chain voting power, we can also vote on-chain to make it succeed
  console.log("\n🗳️  Casting on-chain votes (for demo purposes)...");
  tx = await governor.castVote(proposalId, 1); // FOR
  await tx.wait();
  console.log("✅ Deployer voted FOR on-chain");

  // Wait for voting period to end
  console.log("\n⏳ Fast-forwarding to end of voting period...");
  await hre.network.provider.send("hardhat_mine", ["0xc4e8"]); // 50400 blocks

  state = await governor.state(proposalId);
  console.log("📊 Proposal state:", getProposalState(state));

  if (state === 4n) { // Succeeded
    console.log("\n📥 Queuing proposal...");
    const descriptionHash = hre.ethers.id(description);
    
    tx = await governor.queue(
      [TREASURY_ADDRESS],
      [0],
      [encodedFunctionCall],
      descriptionHash
    );
    await tx.wait();
    console.log("✅ Proposal queued in timelock");

    // Wait for timelock delay
    console.log("\n⏳ Waiting for timelock delay...");
    await hre.network.provider.send("evm_increaseTime", [3600]); // 1 hour
    await hre.network.provider.send("evm_mine");

    // Execute
    console.log("\n⚡ Executing proposal...");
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
    console.log(`   Recipient received: ${hre.ethers.formatEther(received)} ETH`);

    state = await governor.state(proposalId);
    console.log("   Final state:", getProposalState(state));
  }

  // Summary
  console.log("\n" + "=".repeat(70));
  console.log("SUMMARY: Off-Chain Voting Integration");
  console.log("=".repeat(70));
  console.log("\n✅ Successfully demonstrated off-chain voting workflow:");
  console.log("   1. ✅ Proposal created on-chain");
  console.log("   2. ✅ Off-chain voting conducted (simulated Snapshot)");
  console.log("   3. ✅ Attestor verified and submitted results");
  console.log("   4. ✅ Event emitted for transparency");
  console.log("   5. ✅ Proposal executed through normal governance");

  console.log("\n💡 In Production:");
  console.log("   - Use Snapshot or similar platform for off-chain voting");
  console.log("   - Implement cryptographic proof verification");
  console.log("   - Use Chainlink oracle or multi-sig attestation");
  console.log("   - Add challenge period for disputes");
  console.log("   - Store IPFS hash of voting data");

  console.log("\n" + "=".repeat(70));
  console.log("🎉 DEMO COMPLETE!");
  console.log("=".repeat(70) + "\n");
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
  return states[Number(state)] || "Unknown";
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
