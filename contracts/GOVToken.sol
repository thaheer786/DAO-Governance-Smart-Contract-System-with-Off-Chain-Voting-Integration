// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Votes.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";

/**
 * @title GOVToken
 * @dev ERC-20 governance token with voting capabilities, delegation, and permit functionality.
 * Implements the Compound/OpenZeppelin voting standard for DAO governance.
 * 
 * Key Features:
 * - Delegation: Token holders can delegate voting power to themselves or others
 * - Snapshots: Tracks historical voting power at specific block numbers
 * - Permit: Gasless approvals via EIP-2612
 * - Fixed Supply: Initial supply minted to deployer
 */
contract GOVToken is ERC20, ERC20Permit, ERC20Votes {
    
    /// @notice Initial supply of governance tokens (100 million tokens with 18 decimals)
    uint256 public constant INITIAL_SUPPLY = 100_000_000 * 10**18;

    /**
     * @dev Constructor that mints the initial token supply to the deployer
     * @param name_ Token name
     * @param symbol_ Token symbol
     */
    constructor(string memory name_, string memory symbol_) 
        ERC20(name_, symbol_)
        ERC20Permit(name_) 
    {
        _mint(msg.sender, INITIAL_SUPPLY);
    }

    /**
     * @dev Hook that is called after any token transfer
     * Required override for ERC20Votes to update voting power tracking
     */
    function _update(address from, address to, uint256 amount) 
        internal 
        override(ERC20, ERC20Votes) 
    {
        super._update(from, to, amount);
    }

    /**
     * @dev Returns the current nonce for `owner`. Required for EIP-2612 permit
     */
    function nonces(address owner)
        public
        view
        override(ERC20Permit, Nonces)
        returns (uint256)
    {
        return super.nonces(owner);
    }
}
