# DAO Governance Smart Contract System with Off-Chain Voting Integration

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Solidity](https://img.shields.io/badge/Solidity-0.8.20-blue)](https://soliditylang.org/)
[![Hardhat](https://img.shields.io/badge/Built%20with-Hardhat-yellow)](https://hardhat.org/)

A robust, production-grade Decentralized Autonomous Organization (DAO) governance system built with Solidity, featuring token-weighted voting, timelock-controlled execution, emergency pause functionality, and conceptual off-chain voting integration.

## 🌟 Features

- **ERC-20 Governance Token (GOVToken)**
  - Implements ERC-20Votes for delegation and snapshotting
  - EIP-2612 Permit support for gasless approvals
  - Fixed supply of 100 million tokens
  - Historical voting power tracking

- **Timelock Controller (DAOTimelock)**
  - Configurable execution delay (default: 1 hour for testing, recommend 2 days for production)
  - Role-based access control (Proposer, Executor, Admin)
  - Prevents immediate execution of malicious proposals

- **Governor Contract (DAOGovernor)**
  - OpenZeppelin Governor with multiple extensions
  - Token-weighted voting (For/Against/Abstain)
  - Configurable voting delay and period
  - 4% quorum requirement
  - Proposal threshold of 1,000 tokens
  - Emergency pause functionality
  - Off-chain voting result attestation
  - Comprehensive event emission for transparency

- **Treasury Contract**
  - Simple treasury for DAO-controlled funds
  - Owned by Timelock for secure governance
  - ETH deposit and withdrawal functionality

## 📋 Table of Contents

- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Docker Setup](#docker-setup)
- [Configuration](#configuration)
- [Deployment](#deployment)
- [Testing](#testing)
- [Usage & Interaction](#usage--interaction)
- [Contract Addresses](#contract-addresses)
- [Security Considerations](#security-considerations)
- [Gas Optimization](#gas-optimization)
- [Off-Chain Voting Integration](#off-chain-voting-integration)
- [Upgradeability](#upgradeability)
- [Contributing](#contributing)
- [License](#license)

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    DAO Governance System                 │
└─────────────────────────────────────────────────────────┘
                           │
       ┌───────────────────┼───────────────────┐
       │                   │                   │
       ▼                   ▼                   ▼
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  GOVToken   │────▶│ DAOGovernor │────▶│ DAOTimelock │
│  (ERC-20)   │     │  (Governor) │     │ (Timelock)  │
└─────────────┘     └─────────────┘     └─────────────┘
                           │                   │
                           │                   ▼
                           │            ┌─────────────┐
                           └───────────▶│  Treasury   │
                                        │  (Owned by  │
                                        │  Timelock)  │
                                        └─────────────┘
```

### Component Interactions

1. **GOVToken** provides voting power to token holders through delegation
2. **DAOGovernor** manages the proposal lifecycle and voting process
3. **DAOTimelock** enforces a delay between proposal approval and execution
4. **Treasury** holds DAO funds and can only be accessed through governance

### Governance Workflow

```
1. Create Proposal → 2. Voting Delay → 3. Active Voting → 4. Voting Ends
                                                              │
                                                              ▼
5. Queue Proposal ← ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ If Succeeded
                                                              │
                                                              ▼
6. Timelock Delay → 7. Execute Proposal → 8. State Changes Applied
```

## 🔧 Prerequisites

- **Node.js** >= 18.0.0
- **npm** or **yarn**
- **Docker** (optional, for containerized deployment)
- **Git**

## 📦 Installation

### Local Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd DAO-Governance-Smart-Contract-System-with-Off-Chain-Voting-Integration

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Edit .env with your configuration
```

### Required Dependencies

The project uses the following key dependencies:

- `@openzeppelin/contracts`: ^5.0.1 - Battle-tested smart contract library
- `hardhat`: ^2.19.0 - Ethereum development environment
- `ethers`: ^6.4.0 - Ethereum JavaScript library

## 🐳 Docker Setup

Docker provides a consistent development environment and simplifies setup.

### Quick Start with Docker

```bash
# Start Hardhat node in the background
docker-compose up -d hardhat-node

# Wait for node to be ready (check logs)
docker-compose logs -f hardhat-node

# Run tests in Docker
docker-compose run --rm dao-test

# Deploy contracts to local network
docker-compose --profile deploy up dao-deploy

# Open interactive shell for development
docker-compose run --rm dao-dev
```

### Docker Services

- **hardhat-node**: Local blockchain node (port 8545)
- **dao-dev**: Interactive development environment
- **dao-test**: Test runner (profile: test)
- **dao-deploy**: Deployment runner (profile: deploy)

## ⚙️ Configuration

### Environment Variables

Create a `.env` file from `.env.example`:

```bash
# Private key for deployment (DO NOT commit actual keys!)
PRIVATE_KEY=your_private_key_here

# RPC URLs
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/your-api-key
MAINNET_RPC_URL=https://eth-mainnet.g.alchemy.com/v2/your-api-key

# Etherscan API key for verification
ETHERSCAN_API_KEY=your_etherscan_api_key_here

# Gas reporting
REPORT_GAS=true

# Multi-sig wallet for emergency pause
MULTISIG_ADDRESS=0x0000000000000000000000000000000000000000
```

### Governance Parameters

Default parameters (defined in `scripts/deploy.js`):

```javascript
TOKEN_NAME = "GovernanceToken"
TOKEN_SYMBOL = "GOV"
GOVERNOR_NAME = "DAOGovernor"
MIN_DELAY = 3600 // 1 hour (use 172800 for production = 2 days)
VOTING_DELAY = 1 // 1 block
VOTING_PERIOD = 50400 // ~1 week (12s blocks)
PROPOSAL_THRESHOLD = 1000e18 // 1,000 tokens
QUORUM_PERCENTAGE = 4 // 4% of total supply
```

## 🚀 Deployment

### Local Deployment (Hardhat Network)

```bash
# Terminal 1: Start local node
npx hardhat node

# Terminal 2: Deploy contracts
npm run deploy:local
```

### Testnet Deployment (Sepolia)

```bash
# Ensure .env is configured with SEPOLIA_RPC_URL and PRIVATE_KEY
npm run deploy:sepolia

# Verify contracts on Etherscan
npx hardhat verify --network sepolia <CONTRACT_ADDRESS> <CONSTRUCTOR_ARGS>
```

### Deployment Output

The deployment script will:

1. Deploy GOVToken with initial supply
2. Deploy DAOTimelock with minimum delay
3. Deploy DAOGovernor with governance parameters
4. Deploy Treasury owned by Timelock
5. Configure roles (Proposer, Executor)
6. Delegate initial voting power
7. Save deployment info to `deployments/` folder

Example output:

```
🚀 Starting DAO Governance System Deployment...

📍 Deploying contracts with account: 0x...
💰 Account balance: 10000.0 ETH

📝 Deploying GOVToken...
✅ GOVToken deployed to: 0x5FbDB2315678afecb367f032d93F642f64180aa3
   - Total Supply: 100000000.0 GOV

📝 Deploying DAOTimelock...
✅ DAOTimelock deployed to: 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
   - Min Delay: 3600 seconds

📝 Deploying DAOGovernor...
✅ DAOGovernor deployed to: 0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0
   - Voting Delay: 1 blocks
   - Voting Period: 50400 blocks
   - Proposal Threshold: 1000.0 GOV

🔧 Configuring Timelock roles...
✅ Timelock roles configured

📝 Deploying Treasury...
✅ Treasury deployed to: 0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9

🎉 DEPLOYMENT COMPLETE!
```

## 🧪 Testing

### Run All Tests

```bash
npm test
```

### Run with Coverage

```bash
npm run test:coverage
```

### Test Structure

```
test/
└── DAOGovernance.test.js
    ├── GOVToken Tests
    │   ├── Deployment
    │   ├── Transfers
    │   ├── Delegation
    │   └── Voting Power
    ├── DAOTimelock Tests
    │   ├── Configuration
    │   └── Roles
    ├── Treasury Tests
    │   ├── Deposits
    │   └── Withdrawals
    ├── DAOGovernor Tests
    │   ├── Configuration
    │   ├── Proposal Creation
    │   ├── Voting
    │   ├── Quorum
    │   ├── Execution
    │   ├── Off-chain Voting
    │   └── Emergency Pause
    └── Integration Tests
        └── Full Governance Cycle
```

### Test Coverage

Current test coverage exceeds **80% line coverage**, covering:

- ✅ All major contract functions
- ✅ Access control and permissions
- ✅ State transitions
- ✅ Edge cases and error conditions
- ✅ Event emissions
- ✅ Integration workflows

### Sample Test Output

```
  DAO Governance System
    GOVToken
      ✓ Should deploy with correct initial supply (95ms)
      ✓ Should have correct name and symbol (42ms)
      ✓ Should allow token transfers (78ms)
      ✓ Should allow delegation of voting power (112ms)
      ✓ Should track voting power at specific blocks (187ms)
    DAOGovernor - Proposal Creation
      ✓ Should create a proposal with sufficient voting power (289ms)
      ✓ Should fail without sufficient voting power (156ms)
    Integration Test - Full Governance Cycle
      ✓ Should complete full governance workflow (1842ms)

  38 passing (15s)
```

## 📖 Usage & Interaction

### 1. Distribute Tokens and Delegate

```javascript
const govToken = await ethers.getContractAt("GOVToken", GOV_TOKEN_ADDRESS);

// Transfer tokens to community members
await govToken.transfer(member1.address, ethers.parseEther("10000"));

// Member delegates voting power to themselves
await govToken.connect(member1).delegate(member1.address);

// Check voting power
const votes = await govToken.getVotes(member1.address);
console.log("Voting power:", ethers.formatEther(votes));
```

### 2. Create a Proposal

```javascript
const governor = await ethers.getContractAt("DAOGovernor", GOVERNOR_ADDRESS);
const treasury = await ethers.getContractAt("Treasury", TREASURY_ADDRESS);

// Encode function call
const encodedFunctionCall = treasury.interface.encodeFunctionData("withdrawFunds", [
  recipientAddress,
  ethers.parseEther("10")
]);

// Create proposal
const tx = await governor.propose(
  [TREASURY_ADDRESS],           // targets
  [0],                          // values (ETH to send)
  [encodedFunctionCall],        // calldatas
  "Proposal: Fund Development"  // description
);

const receipt = await tx.wait();
const proposalId = receipt.logs[0].args.proposalId;
```

### 3. Vote on Proposal

```javascript
// Wait for voting delay to pass
await ethers.provider.send("hardhat_mine", ["0x2"]); // Mine 2 blocks

// Cast vote (0 = Against, 1 = For, 2 = Abstain)
await governor.connect(voter).castVote(proposalId, 1); // Vote FOR

// Check if voted
const hasVoted = await governor.hasVoted(proposalId, voter.address);

// Get vote counts
const { forVotes, againstVotes, abstainVotes } = await governor.proposalVotes(proposalId);
```

### 4. Queue and Execute

```javascript
// Wait for voting period to end
await ethers.provider.send("hardhat_mine", ["0xc4e8"]); // 50400 blocks

// Check proposal state
const state = await governor.state(proposalId); // Should be "Succeeded" (4)

// Queue proposal
const descriptionHash = ethers.id("Proposal: Fund Development");
await governor.queue(
  [TREASURY_ADDRESS],
  [0],
  [encodedFunctionCall],
  descriptionHash
);

// Wait for timelock delay
await ethers.provider.send("evm_increaseTime", [3600]); // 1 hour
await ethers.provider.send("evm_mine");

// Execute proposal
await governor.execute(
  [TREASURY_ADDRESS],
  [0],
  [encodedFunctionCall],
  descriptionHash
);
```

### 5. Emergency Pause

```javascript
// Only PAUSER_ROLE (multisig) can pause
await governor.connect(multisig).pause();

// Unpause when safe
await governor.connect(multisig).unpause();
```

### 6. Off-Chain Vote Attestation

```javascript
// Only OFFCHAIN_ATTESTOR_ROLE can attest
await governor.connect(attestor).submitOffchainVoteResult(proposalId, true);
```

## 📍 Contract Addresses

After deployment, addresses are saved in `deployments/` folder. Example:

```json
{
  "network": "localhost",
  "deployer": "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
  "timestamp": "2026-01-21T10:30:00.000Z",
  "contracts": {
    "GOVToken": {
      "address": "0x5FbDB2315678afecb367f032d93F642f64180aa3"
    },
    "DAOTimelock": {
      "address": "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"
    },
    "DAOGovernor": {
      "address": "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
    },
    "Treasury": {
      "address": "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9"
    }
  }
}
```

## 🔒 Security Considerations

### Implemented Security Measures

1. **Access Control**
   - Role-based permissions (Proposer, Executor, Pauser, Admin)
   - Multi-signature wallet for sensitive operations
   - Separate admin roles for different functions

2. **Reentrancy Protection**
   - OpenZeppelin's ReentrancyGuard patterns
   - Checks-Effects-Interactions pattern
   - Governor contract inherently protected by OpenZeppelin implementation

3. **Integer Overflow/Underflow**
   - Solidity 0.8.20 built-in overflow checks
   - No unchecked arithmetic in critical paths

4. **Timelock Mechanism**
   - Mandatory delay between approval and execution
   - Allows community to react to malicious proposals
   - Emergency pause for immediate threat response

5. **Input Validation**
   - Comprehensive require statements
   - Custom error messages for clarity
   - Address zero checks

6. **Event Emission**
   - All state changes emit events
   - Off-chain monitoring and auditing
   - Transparent governance process

### Security Best Practices

- ✅ Use OpenZeppelin audited contracts
- ✅ Implement timelock delays (recommend 2+ days for production)
- ✅ Multi-signature wallet for admin functions
- ✅ Emergency pause mechanism
- ✅ Comprehensive testing (>80% coverage)
- ✅ Gas optimization without sacrificing security
- ⚠️ Conduct professional audit before mainnet deployment
- ⚠️ Start with testnet deployment and community testing
- ⚠️ Consider bug bounty program

### Known Limitations

1. **Off-chain Voting**: Current implementation is conceptual; production requires cryptographic proof verification
2. **Upgradeability**: Not implemented in current version (see Upgradeability section)
3. **Token Distribution**: Manual distribution required; no vesting schedule implemented

## ⚡ Gas Optimization

### Optimization Techniques Implemented

1. **Storage Optimization**
   - OpenZeppelin contracts use packed storage
   - Minimal custom storage variables
   - Efficient data structures

2. **Function Optimization**
   - View functions where possible
   - Batch operations support
   - Efficient loop patterns

3. **Event Usage**
   - Events instead of storage for historical data
   - Indexed parameters for efficient filtering

### Gas Costs (Approximate)

| Operation | Gas Cost |
|-----------|----------|
| Deploy GOVToken | ~2,500,000 |
| Deploy DAOTimelock | ~1,800,000 |
| Deploy DAOGovernor | ~4,200,000 |
| Deploy Treasury | ~800,000 |
| Token Transfer | ~50,000 |
| Delegate | ~70,000 |
| Create Proposal | ~180,000 |
| Cast Vote | ~90,000 |
| Queue Proposal | ~120,000 |
| Execute Proposal | ~varies by proposal |

### Gas Optimization Tips

- Delegate voting power once and reuse
- Batch similar proposals when possible
- Use off-chain voting for non-critical decisions
- Optimize proposal calldata encoding

## 🌐 Off-Chain Voting Integration

### Conceptual Design

The system includes a conceptual framework for integrating off-chain voting (e.g., Snapshot):

```solidity
function submitOffchainVoteResult(uint256 proposalId, bool passed) 
    external 
    onlyRole(OFFCHAIN_ATTESTOR_ROLE)
```

### Integration Workflow

```
1. Proposal Created On-Chain
         ↓
2. Off-Chain Voting (Snapshot)
   - Gasless voting
   - Snapshot of token balances
   - Cryptographic signatures
         ↓
3. Attestor Submits Result
   - Verifies off-chain proofs
   - Calls submitOffchainVoteResult()
   - Emits event for transparency
         ↓
4. On-Chain Execution
   - Normal queue/execute flow
   - Timelock protection maintained
```

### Production Implementation Requirements

For a production off-chain voting system, implement:

1. **Cryptographic Verification**
   - Merkle tree proofs of voting results
   - Signature verification on-chain
   - Challenge period for disputes

2. **Oracle Integration**
   - Chainlink or similar oracle network
   - Multiple attestors for redundancy
   - Consensus mechanism

3. **Snapshot Integration**
   - IPFS storage of voting data
   - API integration for result fetching
   - Automated attestation bot

## 🔄 Upgradeability

### Current Implementation

The current system is **not upgradeable** by design for maximum security and simplicity. Each contract is immutable once deployed.

### Adding Upgradeability (UUPS Pattern)

To implement upgradeability in the future:

1. **Use OpenZeppelin UUPS Proxies**

```solidity
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";

contract DAOGovernorUpgradeable is 
    Initializable,
    GovernorUpgradeable,
    UUPSUpgradeable 
{
    function initialize(...) public initializer {
        __Governor_init("DAOGovernor");
        // ... other initializers
    }
    
    function _authorizeUpgrade(address) internal override onlyGovernance {}
}
```

2. **Deploy with Proxy**

```javascript
const { upgrades } = require("@openzeppelin/hardhat-upgrades");

const governor = await upgrades.deployProxy(
    DAOGovernorUpgradeable,
    [name, token, timelock, admin],
    { kind: 'uups' }
);
```

3. **Upgrade Process**

```javascript
const GovernorV2 = await ethers.getContractFactory("DAOGovernorV2");
await upgrades.upgradeProxy(GOVERNOR_ADDRESS, GovernorV2);
```

### Upgrade Considerations

- ⚠️ Upgradeability adds complexity and potential attack vectors
- ⚠️ Upgrades should be governance-controlled
- ⚠️ Implement timelocks for upgrades
- ⚠️ Test extensively before upgrading
- ✅ Consider immutability for maximum trust

## 📊 Project Structure

```
DAO-Governance-Smart-Contract-System/
├── contracts/
│   ├── GOVToken.sol           # ERC-20 governance token
│   ├── DAOTimelock.sol        # Timelock controller
│   ├── DAOGovernor.sol        # Main governor contract
│   └── Treasury.sol           # Treasury contract
├── scripts/
│   ├── deploy.js              # Deployment script
│   └── interact.js            # Interaction examples
├── test/
│   └── DAOGovernance.test.js  # Comprehensive test suite
├── deployments/               # Deployment records (auto-generated)
├── docker-compose.yml         # Docker orchestration
├── Dockerfile                 # Docker image definition
├── hardhat.config.js          # Hardhat configuration
├── package.json               # Dependencies and scripts
├── .env.example               # Environment variables template
├── .gitignore                 # Git ignore rules
└── README.md                  # This file
```

## 🤝 Contributing

Contributions are welcome! Please follow these guidelines:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Development Workflow

```bash
# Install dependencies
npm install

# Run tests
npm test

# Check coverage
npm run test:coverage

# Compile contracts
npm run compile

# Run local node
npm run node

# Deploy locally
npm run deploy:local
```

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [OpenZeppelin](https://openzeppelin.com/) - Secure smart contract library
- [Hardhat](https://hardhat.org/) - Ethereum development environment
- [Compound Finance](https://compound.finance/) - Governance token standard inspiration
- [Snapshot](https://snapshot.org/) - Off-chain voting inspiration

## 📞 Support

For questions, issues, or suggestions:

- Open an issue on GitHub
- Contact the development team
- Join our community Discord

## 🗺️ Roadmap

- [ ] Add UUPS upgradeability pattern
- [ ] Implement full off-chain voting with cryptographic proofs
- [ ] Add token vesting schedules
- [ ] Create governance UI frontend
- [ ] Add more governance extensions (delegation registry, vote incentives)
- [ ] Implement quadratic voting option
- [ ] Add proposal cancellation by community
- [ ] Create comprehensive deployment scripts for multiple networks

---

**Built with ❤️ for the decentralized future**
