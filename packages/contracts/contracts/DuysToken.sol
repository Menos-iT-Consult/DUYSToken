// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Burnable} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract DuysToken is ERC20, ERC20Burnable, Ownable {
    uint256 public constant MAX_SUPPLY = 1_000_000_000 * 10 ** 18;

    error ZeroTreasuryAddress();

    constructor(address treasury) ERC20("DUYS Token", "DUYS") Ownable(msg.sender) {
        if (treasury == address(0)) revert ZeroTreasuryAddress();
        _mint(treasury, MAX_SUPPLY);
    }
}
