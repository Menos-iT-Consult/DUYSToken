// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract DuysClaim is EIP712, Ownable, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    bytes32 private constant CLAIM_TYPEHASH =
        keccak256("Claim(address claimant,uint256 amount,uint256 nonce,uint256 deadline)");

    IERC20 public immutable token;
    address public signer;
    mapping(address claimant => uint256 nonce) public nonces;
    mapping(address claimant => uint256 amount) public claimedAmount;
    uint256 public totalClaimed;

    error ZeroAddress();
    error InvalidToken();
    error InvalidAmount();
    error InvalidNonce(uint256 expected, uint256 provided);
    error SignatureExpired();
    error InvalidSigner(address recovered);
    error ClaimTokenCannotBeRescued();
    error NativeTransferFailed();

    event SignerUpdated(address indexed previousSigner, address indexed newSigner);
    event Claimed(address indexed claimant, uint256 amount, uint256 nonce);
    event EmergencyTokenWithdrawal(address indexed token, address indexed recipient, uint256 amount);
    event EmergencyNativeWithdrawal(address indexed recipient, uint256 amount);

    constructor(IERC20 token_, address signer_)
        EIP712("DUYS Claim", "1")
        Ownable(msg.sender)
    {
        if (address(token_) == address(0)) revert InvalidToken();
        if (address(token_).code.length == 0) revert InvalidToken();
        if (signer_ == address(0)) revert ZeroAddress();

        token = token_;
        signer = signer_;
    }

    function claim(uint256 amount, uint256 nonce, uint256 deadline, bytes calldata signature)
        external
        whenNotPaused
        nonReentrant
    {
        if (amount == 0) revert InvalidAmount();
        if (block.timestamp > deadline) revert SignatureExpired();

        uint256 expectedNonce = nonces[msg.sender];
        if (nonce != expectedNonce) revert InvalidNonce(expectedNonce, nonce);

        bytes32 structHash = keccak256(abi.encode(CLAIM_TYPEHASH, msg.sender, amount, nonce, deadline));
        address recovered = ECDSA.recover(_hashTypedDataV4(structHash), signature);
        if (recovered != signer) revert InvalidSigner(recovered);

        nonces[msg.sender] = expectedNonce + 1;
        claimedAmount[msg.sender] += amount;
        totalClaimed += amount;
        token.safeTransfer(msg.sender, amount);

        emit Claimed(msg.sender, amount, nonce);
    }

    function setSigner(address newSigner) external onlyOwner {
        if (newSigner == address(0)) revert ZeroAddress();
        address previousSigner = signer;
        signer = newSigner;
        emit SignerUpdated(previousSigner, newSigner);
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    function emergencyWithdrawToken(IERC20 asset, address recipient, uint256 amount)
        external
        onlyOwner
        whenPaused
        nonReentrant
    {
        if (address(asset) == address(token)) revert ClaimTokenCannotBeRescued();
        if (recipient == address(0)) revert ZeroAddress();
        asset.safeTransfer(recipient, amount);
        emit EmergencyTokenWithdrawal(address(asset), recipient, amount);
    }

    function emergencyWithdrawNative(address payable recipient, uint256 amount)
        external
        onlyOwner
        whenPaused
        nonReentrant
    {
        if (recipient == address(0)) revert ZeroAddress();
        (bool success,) = recipient.call{value: amount}("");
        if (!success) revert NativeTransferFailed();
        emit EmergencyNativeWithdrawal(recipient, amount);
    }

    receive() external payable {}
}
