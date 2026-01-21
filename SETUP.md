# DAO Governance System - Setup Guide

This guide will walk you through setting up and running the DAO Governance System.

## Quick Start (5 minutes)

### Option 1: Docker (Recommended)

```bash
# 1. Clone repository
git clone <your-repo-url>
cd DAO-Governance-Smart-Contract-System-with-Off-Chain-Voting-Integration

# 2. Start services
docker-compose up -d hardhat-node

# 3. Wait for node to be ready (10-15 seconds)
docker-compose logs -f hardhat-node

# 4. Run tests
docker-compose run --rm dao-test

# 5. Deploy contracts
docker-compose --profile deploy up dao-deploy
```

### Option 2: Local Setup

```bash
# 1. Clone repository
git clone <your-repo-url>
cd DAO-Governance-Smart-Contract-System-with-Off-Chain-Voting-Integration

# 2. Install dependencies
npm install

# 3. Terminal 1 - Start local node
npx hardhat node

# 4. Terminal 2 - Deploy contracts
npm run deploy:local

# 5. Run tests
npm test
```

## Detailed Setup Instructions

### Prerequisites

1. **Install Node.js**
   - Download from https://nodejs.org/
   - Recommended: v18 LTS or later
   - Verify: `node --version`

2. **Install Git**
   - Download from https://git-scm.com/
   - Verify: `git --version`

3. **Install Docker** (Optional)
   - Download from https://www.docker.com/
   - Verify: `docker --version`

### Step 1: Clone Repository

```bash
git clone <your-repo-url>
cd DAO-Governance-Smart-Contract-System-with-Off-Chain-Voting-Integration
```

### Step 2: Install Dependencies

```bash
npm install
```

This will install:
- Hardhat (Ethereum development environment)
- OpenZeppelin Contracts (secure smart contract library)
- Ethers.js (Ethereum JavaScript library)
- Testing libraries (Chai, Mocha)

### Step 3: Configure Environment

```bash
# Copy example environment file
cp .env.example .env

# Edit .env with your settings (optional for local testing)
```

For local testing, default values work fine. For testnet/mainnet:

```env
PRIVATE_KEY=your_private_key_without_0x_prefix
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_API_KEY
ETHERSCAN_API_KEY=your_etherscan_api_key
```

### Step 4: Compile Contracts

```bash
npm run compile
```

Expected output:
```
Compiled 15 Solidity files successfully
```

### Step 5: Run Tests

```bash
npm test
```

Expected output:
```
  DAO Governance System
    GOVToken
      ✓ Should deploy with correct initial supply
      ✓ Should have correct name and symbol
      ... (38 tests)

  38 passing (15s)
```

### Step 6: Deploy Locally

```bash
# Terminal 1: Start Hardhat node
npx hardhat node

# Terminal 2: Deploy contracts
npm run deploy:local
```

Expected output:
```
🚀 Starting DAO Governance System Deployment...
✅ GOVToken deployed to: 0x5FbDB...
✅ DAOTimelock deployed to: 0xe7f17...
✅ DAOGovernor deployed to: 0x9fE46...
✅ Treasury deployed to: 0xCf7Ed...
🎉 DEPLOYMENT COMPLETE!
```

## Common Issues & Solutions

### Issue 1: "Cannot find module '@openzeppelin/contracts'"

**Solution:**
```bash
npm install @openzeppelin/contracts
```

### Issue 2: "Error: could not detect network"

**Solution:**
- Ensure Hardhat node is running: `npx hardhat node`
- Check port 8545 is not in use
- Restart Hardhat node

### Issue 3: "Insufficient funds for gas"

**Solution:**
- Use Hardhat's default accounts (pre-funded)
- For testnet, get test ETH from faucet

### Issue 4: Docker containers not starting

**Solution:**
```bash
# Stop all containers
docker-compose down

# Remove volumes
docker-compose down -v

# Rebuild
docker-compose build

# Start again
docker-compose up -d hardhat-node
```

## Next Steps

After successful setup:

1. **Explore Contracts**: Read smart contract code in `contracts/`
2. **Run Interaction Script**: `node scripts/interact.js`
3. **Modify Parameters**: Edit governance parameters in `scripts/deploy.js`
4. **Create Custom Proposals**: Write your own proposal scripts
5. **Deploy to Testnet**: Configure `.env` and run `npm run deploy:sepolia`

## Testing Checklist

- [ ] Dependencies installed successfully
- [ ] Contracts compile without errors
- [ ] All tests pass (38/38)
- [ ] Local deployment succeeds
- [ ] Can interact with deployed contracts

## Development Workflow

```bash
# 1. Make changes to smart contracts
vim contracts/DAOGovernor.sol

# 2. Compile
npm run compile

# 3. Run tests
npm test

# 4. Deploy locally
npm run deploy:local

# 5. Interact
node scripts/interact.js
```

## Getting Help

- Read the main README.md for detailed documentation
- Check test files for usage examples
- Review OpenZeppelin documentation: https://docs.openzeppelin.com/
- Check Hardhat documentation: https://hardhat.org/docs

## Production Deployment Checklist

Before deploying to mainnet:

- [ ] All tests passing with >90% coverage
- [ ] Security audit completed
- [ ] Gas optimization reviewed
- [ ] Governance parameters finalized
- [ ] Multi-sig wallet prepared
- [ ] Emergency pause procedures documented
- [ ] Community voting on deployment
- [ ] Timelock delay set to 2+ days
- [ ] Token distribution plan finalized
- [ ] Backup and recovery procedures tested

---

**Happy Building! 🚀**
