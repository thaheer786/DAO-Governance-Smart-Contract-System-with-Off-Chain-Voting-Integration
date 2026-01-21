// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title Treasury
 * @dev Simple treasury contract to be governed by the DAO through the Timelock.
 * Holds funds (ETH and potentially tokens) and allows withdrawals only by the owner (Timelock).
 * 
 * Key Features:
 * - Accepts ETH deposits from anyone
 * - Withdrawals only by owner (should be set to DAOTimelock)
 * - View balance function for transparency
 * 
 * Security:
 * - Ownable: Only the timelock (and thus the DAO) can withdraw funds
 * - Simple design: Reduces attack surface
 */
contract Treasury is Ownable {
    
    /// @notice Emitted when ETH is deposited into the treasury
    event Deposited(address indexed sender, uint256 amount);
    
    /// @notice Emitted when ETH is withdrawn from the treasury
    event Withdrawn(address indexed recipient, uint256 amount);

    /**
     * @dev Constructor that sets the initial owner
     * @param initialOwner Address that will own the treasury (should be Timelock)
     */
    constructor(address initialOwner) Ownable(initialOwner) {}

    /**
     * @dev Allows anyone to deposit ETH into the treasury
     * Emits a Deposited event
     */
    function deposit() external payable {
        require(msg.value > 0, "Treasury: must send ETH");
        emit Deposited(msg.sender, msg.value);
    }

    /**
     * @dev Allows the owner (Timelock) to withdraw ETH from the treasury
     * @param recipient Address to receive the withdrawn funds
     * @param amount Amount of ETH to withdraw in wei
     * 
     * Requirements:
     * - Can only be called by the owner (Timelock)
     * - Treasury must have sufficient balance
     */
    function withdrawFunds(address payable recipient, uint256 amount) external onlyOwner {
        require(recipient != address(0), "Treasury: invalid recipient");
        require(address(this).balance >= amount, "Treasury: insufficient balance");
        
        (bool success, ) = recipient.call{value: amount}("");
        require(success, "Treasury: transfer failed");
        
        emit Withdrawn(recipient, amount);
    }

    /**
     * @dev Returns the current ETH balance of the treasury
     * @return Current balance in wei
     */
    function getBalance() external view returns (uint256) {
        return address(this).balance;
    }

    /**
     * @dev Fallback function to accept ETH transfers
     */
    receive() external payable {
        emit Deposited(msg.sender, msg.value);
    }
}
