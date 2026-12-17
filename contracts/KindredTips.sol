// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title KindredCaregivers USDC Tips
/// @notice Sends approved USDC directly from a tipper to a recipient without fees.
/// @dev Post IDs and recipient attribution are managed offchain, not validated here.
///      Amounts assume six-decimal USDC. No native-token payments are accepted.
///      Unsolicited ERC-20 transfers cannot be prevented or recovered.
contract KindredTips is ReentrancyGuard {
    using SafeERC20 for IERC20;

    /// @notice The immutable ERC-20 used for all tips.
    IERC20 public immutable usdc;

    /// @notice Small tip: 0.1 USDC in base units.
    uint256 public constant TIP_SMALL = 100000;
    /// @notice Medium tip: 0.5 USDC in base units.
    uint256 public constant TIP_MEDIUM = 500000;
    /// @notice Large tip: 1 USDC in base units.
    uint256 public constant TIP_LARGE = 1000000;

    /// @notice Total USDC base units tipped by each address.
    mapping(address => uint256) public tipsGiven;
    /// @notice Total USDC base units received by each address.
    mapping(address => uint256) public tipsReceived;
    /// @notice Total USDC base units tipped for each backend post ID.
    mapping(uint256 => uint256) public postTipTotal;
    /// @notice Number of tips sent by each address.
    mapping(address => uint256) public tipCountGiven;
    /// @notice Number of tips received by each address.
    mapping(address => uint256) public tipCountReceived;

    /// @notice The USDC token address cannot be zero.
    error ZeroUSDCAddress();
    /// @notice The recipient cannot be zero or this pass-through contract.
    error InvalidRecipient();
    /// @notice A sender cannot tip themselves.
    error SelfTip();
    /// @notice Only the three predefined tip amounts are accepted.
    error InvalidTipAmount();

    /// @notice Emitted after a successful direct USDC transfer.
    /// @param from The tipper whose USDC was transferred.
    /// @param to The recipient of the USDC.
    /// @param postId The backend-assigned forum post ID.
    /// @param amount The tip amount in USDC base units.
    event Tipped(address indexed from, address indexed to, uint256 indexed postId, uint256 amount);

    /// @param usdc_ ERC-20 USDC address; on Arc: 0x3600000000000000000000000000000000000000.
    constructor(address usdc_) {
        if (usdc_ == address(0)) revert ZeroUSDCAddress();
        usdc = IERC20(usdc_);
    }

    /// @notice Tip a recipient for a forum post using a prior USDC allowance.
    /// @dev Updates accounting before interacting; a failed transfer reverts all updates.
    /// @param to Recipient, excluding zero, this contract, and the sender.
    /// @param postId Backend-assigned post ID, without onchain ownership validation.
    /// @param amount One of TIP_SMALL, TIP_MEDIUM, or TIP_LARGE, in base units.
    function tip(address to, uint256 postId, uint256 amount) external nonReentrant {
        if (to == address(0) || to == address(this)) revert InvalidRecipient();
        if (to == msg.sender) revert SelfTip();
        if (!isAllowedAmount(amount)) revert InvalidTipAmount();

        tipsGiven[msg.sender] += amount;
        tipsReceived[to] += amount;
        postTipTotal[postId] += amount;
        tipCountGiven[msg.sender] += 1;
        tipCountReceived[to] += 1;

        usdc.safeTransferFrom(msg.sender, to, amount);

        emit Tipped(msg.sender, to, postId, amount);
    }

    /// @notice Whether an amount is an accepted six-decimal USDC tip size.
    /// @param amount Amount in USDC base units.
    /// @return True if the amount matches a predefined tip size.
    function isAllowedAmount(uint256 amount) public pure returns (bool) {
        return amount == TIP_SMALL || amount == TIP_MEDIUM || amount == TIP_LARGE;
    }
}
