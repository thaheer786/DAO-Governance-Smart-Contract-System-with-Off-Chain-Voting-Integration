// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/governance/TimelockController.sol";

/**
 * @title DAOTimelock
 * @dev TimelockController for delayed execution of governance proposals.
 * Provides a time delay between proposal approval and execution for security.
 * 
 * Key Features:
 * - Minimum delay: Configurable delay period before execution
 * - Role-based access: Proposers can schedule, executors can execute
 * - Cancellation: Admin can cancel pending operations
 * - Security: Prevents immediate execution of malicious proposals
 * 
 * Roles:
 * - PROPOSER_ROLE: Can schedule operations (typically the Governor contract)
 * - EXECUTOR_ROLE: Can execute operations (can be set to address(0) for public execution)
 * - DEFAULT_ADMIN_ROLE: Can manage roles (should be renounced or set to multisig)
 */
contract DAOTimelock is TimelockController {
    
    /**
     * @dev Constructor that sets up the timelock with initial configuration
     * @param minDelay_ Minimum delay in seconds before execution
     * @param proposers_ Array of addresses that can propose operations (Governor)
     * @param executors_ Array of addresses that can execute operations (use [address(0)] for anyone)
     * @param admin_ Address that can manage roles (should be multisig or zero address)
     */
    constructor(
        uint256 minDelay_,
        address[] memory proposers_,
        address[] memory executors_,
        address admin_
    ) TimelockController(minDelay_, proposers_, executors_, admin_) {
        // Constructor body is empty as TimelockController handles all setup
    }
}
