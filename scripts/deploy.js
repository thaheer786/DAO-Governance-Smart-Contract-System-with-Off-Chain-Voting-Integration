const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

/**
 * Deployment script for DAO Governance System
 * 
 * Deploys and configures:
 * 1. GOVToken - ERC-20 governance token with voting capabilities
 * 2. DAOTimelock - TimelockController for delayed execution
 * 3. DAOGovernor - Main governance contract
 * 4. Treasury - Simple treasury contract governed by the DAO
 * 
 * Configuration:
 * - Sets up roles properly between contracts
 * - Transfers ownership where appropriate
 * - Saves deployment addresses for reference
 */
async function main() {
  console.log("🚀 Starting DAO Governance System Deployment...\n");

  const [deployer] = await hre.ethers.getSigners();
  console.log("📍 Deploying contracts with account:", deployer.address);
  console.log("💰 Account balance:", hre.ethers.formatEther(await hre.ethers.provider.getBalance(deployer.address)), "ETH\n");

  // Configuration parameters
  const TOKEN_NAME = "GovernanceToken";
  const TOKEN_SYMBOL = "GOV";
  const GOVERNOR_NAME = "DAOGovernor";
  const MIN_DELAY = 3600; // 1 hour in seconds (for production, use 2 days: 172800)
  
  // Get multisig address from environment or use deployer as fallback
  const MULTISIG_ADDRESS = process.env.MULTISIG_ADDRESS || deployer.address;
  console.log("🔐 Multisig/Admin address:", MULTISIG_ADDRESS, "\n");

  // Step 1: Deploy GOVToken
  console.log("📝 Deploying GOVToken...");
  const GOVToken = await hre.ethers.getContractFactory("GOVToken");
  const govToken = await GOVToken.deploy(TOKEN_NAME, TOKEN_SYMBOL);
  await govToken.waitForDeployment();
  const govTokenAddress = await govToken.getAddress();
  console.log("✅ GOVToken deployed to:", govTokenAddress);
  
  // Get token info
  const totalSupply = await govToken.totalSupply();
  console.log("   - Total Supply:", hre.ethers.formatEther(totalSupply), TOKEN_SYMBOL);
  console.log("   - Deployer Balance:", hre.ethers.formatEther(await govToken.balanceOf(deployer.address)), TOKEN_SYMBOL, "\n");

  // Step 2: Deploy DAOTimelock
  console.log("📝 Deploying DAOTimelock...");
  const DAOTimelock = await hre.ethers.getContractFactory("DAOTimelock");
  const daoTimelock = await DAOTimelock.deploy(
    MIN_DELAY,
    [], // proposers (will be set to Governor after deployment)
    [], // executors (empty array means anyone can execute once timelock expires)
    deployer.address // admin (will be renounced after setup)
  );
  await daoTimelock.waitForDeployment();
  const timelockAddress = await daoTimelock.getAddress();
  console.log("✅ DAOTimelock deployed to:", timelockAddress);
  console.log("   - Min Delay:", MIN_DELAY, "seconds\n");

  // Step 3: Deploy DAOGovernor
  console.log("📝 Deploying DAOGovernor...");
  const DAOGovernor = await hre.ethers.getContractFactory("DAOGovernor");
  const daoGovernor = await DAOGovernor.deploy(
    GOVERNOR_NAME,
    govTokenAddress,
    timelockAddress,
    MULTISIG_ADDRESS
  );
  await daoGovernor.waitForDeployment();
  const governorAddress = await daoGovernor.getAddress();
  console.log("✅ DAOGovernor deployed to:", governorAddress);
  console.log("   - Voting Delay:", (await daoGovernor.votingDelay()).toString(), "blocks");
  console.log("   - Voting Period:", (await daoGovernor.votingPeriod()).toString(), "blocks");
  console.log("   - Proposal Threshold:", hre.ethers.formatEther(await daoGovernor.proposalThreshold()), TOKEN_SYMBOL, "\n");

  // Step 4: Configure Timelock Roles
  console.log("🔧 Configuring Timelock roles...");
  
  const PROPOSER_ROLE = await daoTimelock.PROPOSER_ROLE();
  const EXECUTOR_ROLE = await daoTimelock.EXECUTOR_ROLE();
  const ADMIN_ROLE = await daoTimelock.DEFAULT_ADMIN_ROLE();

  // Grant proposer role to Governor
  console.log("   - Granting PROPOSER_ROLE to Governor...");
  let tx = await daoTimelock.grantRole(PROPOSER_ROLE, governorAddress);
  await tx.wait();

  // Grant executor role to zero address (anyone can execute)
  console.log("   - Granting EXECUTOR_ROLE to address(0) for public execution...");
  tx = await daoTimelock.grantRole(EXECUTOR_ROLE, hre.ethers.ZeroAddress);
  await tx.wait();

  // Optionally revoke admin role from deployer (uncomment for production)
  // console.log("   - Revoking admin role from deployer...");
  // tx = await daoTimelock.revokeRole(ADMIN_ROLE, deployer.address);
  // await tx.wait();
  
  console.log("✅ Timelock roles configured\n");

  // Step 5: Deploy Treasury
  console.log("📝 Deploying Treasury...");
  const Treasury = await hre.ethers.getContractFactory("Treasury");
  const treasury = await Treasury.deploy(timelockAddress);
  await treasury.waitForDeployment();
  const treasuryAddress = await treasury.getAddress();
  console.log("✅ Treasury deployed to:", treasuryAddress);
  console.log("   - Owner:", await treasury.owner(), "(should be Timelock)\n");

  // Step 6: Delegate voting power to deployer (optional, for testing)
  console.log("🗳️  Delegating voting power...");
  tx = await govToken.delegate(deployer.address);
  await tx.wait();
  console.log("✅ Deployer delegated voting power to self\n");

  // Step 7: Save deployment addresses
  const deploymentInfo = {
    network: hre.network.name,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: {
      GOVToken: {
        address: govTokenAddress,
        name: TOKEN_NAME,
        symbol: TOKEN_SYMBOL,
        totalSupply: totalSupply.toString()
      },
      DAOTimelock: {
        address: timelockAddress,
        minDelay: MIN_DELAY
      },
      DAOGovernor: {
        address: governorAddress,
        name: GOVERNOR_NAME,
        votingDelay: (await daoGovernor.votingDelay()).toString(),
        votingPeriod: (await daoGovernor.votingPeriod()).toString(),
        proposalThreshold: (await daoGovernor.proposalThreshold()).toString()
      },
      Treasury: {
        address: treasuryAddress,
        owner: timelockAddress
      }
    }
  };

  const deploymentsDir = path.join(__dirname, "..", "deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir);
  }

  const filename = `deployment-${hre.network.name}-${Date.now()}.json`;
  const filepath = path.join(deploymentsDir, filename);
  fs.writeFileSync(filepath, JSON.stringify(deploymentInfo, null, 2));
  
  console.log("📄 Deployment info saved to:", filename);
  console.log("\n" + "=".repeat(70));
  console.log("🎉 DEPLOYMENT COMPLETE!");
  console.log("=".repeat(70));
  console.log("\n📋 Contract Addresses:");
  console.log("   GOVToken:", govTokenAddress);
  console.log("   DAOTimelock:", timelockAddress);
  console.log("   DAOGovernor:", governorAddress);
  console.log("   Treasury:", treasuryAddress);
  console.log("\n💡 Next Steps:");
  console.log("   1. Verify contracts on Etherscan (if deploying to testnet/mainnet)");
  console.log("   2. Distribute governance tokens to community members");
  console.log("   3. Create your first proposal using the Governor contract");
  console.log("   4. Consider revoking admin roles for full decentralization\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
