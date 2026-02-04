// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/utils/ReentrancyGuard.sol";

/**
 * @title IAgentRegistry
 * @notice Interface for AgentRegistry contract
 */
interface IAgentRegistry {
    function getAgentSalary(uint256 agentId) external view returns (uint256);
    function isAgentActive(uint256 agentId) external view returns (bool);
    function agents(uint256 agentId) external view returns (
        uint256 id,
        address owner,
        uint256 salaryPerSecond,
        string memory metadataURI,
        bool active
    );
}

/**
 * @title WorkforceStreamController
 * @notice Manages salary streaming for AI Agent hiring
 * @dev MVP implementation with credit-based deposits for Monad hackathon
 */
contract WorkforceStreamController is ReentrancyGuard {
    // ============ Structs ============
    struct Stream {
        address employer;
        uint256 agentId;
        uint256 startTime;
        uint256 depositBalance;
        bool isActive;
    }

    // ============ State Variables ============
    IAgentRegistry public immutable agentRegistry;
    mapping(bytes32 => Stream) public streams;
    mapping(address => bytes32[]) public employerStreams;
    mapping(uint256 => bytes32) public activeAgentStream; // agentId => streamId

    // ============ Events ============
    event StreamStarted(
        bytes32 indexed streamId,
        address indexed employer,
        uint256 indexed agentId,
        uint256 deposit
    );
    
    event StreamStopped(
        bytes32 indexed streamId,
        uint256 totalPaid,
        uint256 refunded
    );
    
    event DepositAdded(
        bytes32 indexed streamId,
        uint256 amount,
        uint256 newBalance
    );

    // ============ Errors ============
    error AgentNotActive();
    error AgentAlreadyHired();
    error StreamNotFound();
    error StreamNotActive();
    error NotStreamOwner();
    error InsufficientDeposit();
    error TransferFailed();

    // ============ Constructor ============
    constructor(address _agentRegistry) {
        agentRegistry = IAgentRegistry(_agentRegistry);
    }

    // ============ External Functions ============

    /**
     * @notice Hire an agent and start salary stream
     * @param agentId The agent ID to hire
     */
    function hireAgent(uint256 agentId) external payable nonReentrant {
        // Verify agent is active
        if (!agentRegistry.isAgentActive(agentId)) revert AgentNotActive();
        
        // Check agent isn't already hired
        bytes32 existingStreamId = activeAgentStream[agentId];
        if (existingStreamId != bytes32(0) && streams[existingStreamId].isActive) {
            revert AgentAlreadyHired();
        }

        // Require minimum deposit (at least 1 hour of work)
        uint256 salary = agentRegistry.getAgentSalary(agentId);
        uint256 minDeposit = salary * 3600; // 1 hour minimum
        if (msg.value < minDeposit) revert InsufficientDeposit();

        // Create stream ID
        bytes32 streamId = getStreamId(msg.sender, agentId);

        // Create stream
        streams[streamId] = Stream({
            employer: msg.sender,
            agentId: agentId,
            startTime: block.timestamp,
            depositBalance: msg.value,
            isActive: true
        });

        employerStreams[msg.sender].push(streamId);
        activeAgentStream[agentId] = streamId;

        emit StreamStarted(streamId, msg.sender, agentId, msg.value);
    }

    /**
     * @notice Stop stream and settle payments
     * @param agentId The agent ID to stop streaming
     */
    function stopStream(uint256 agentId) external nonReentrant {
        bytes32 streamId = getStreamId(msg.sender, agentId);
        Stream storage stream = streams[streamId];

        if (stream.employer == address(0)) revert StreamNotFound();
        if (!stream.isActive) revert StreamNotActive();
        if (stream.employer != msg.sender) revert NotStreamOwner();

        // Calculate payment
        uint256 elapsed = block.timestamp - stream.startTime;
        uint256 salary = agentRegistry.getAgentSalary(agentId);
        uint256 totalOwed = elapsed * salary;

        // Cap at deposit balance
        uint256 payment = totalOwed > stream.depositBalance 
            ? stream.depositBalance 
            : totalOwed;
        uint256 refund = stream.depositBalance - payment;

        // Update state before transfers (CEI pattern)
        stream.isActive = false;
        stream.depositBalance = 0;
        delete activeAgentStream[agentId];

        // Get agent owner
        (, address agentOwner, , , ) = agentRegistry.agents(agentId);

        // Transfer payment to agent owner
        if (payment > 0) {
            (bool successPayment, ) = payable(agentOwner).call{value: payment}("");
            if (!successPayment) revert TransferFailed();
        }

        // Refund remaining to employer
        if (refund > 0) {
            (bool successRefund, ) = payable(msg.sender).call{value: refund}("");
            if (!successRefund) revert TransferFailed();
        }

        emit StreamStopped(streamId, payment, refund);
    }

    /**
     * @notice Add more deposit to an active stream
     * @param agentId The agent ID of the stream
     */
    function addDeposit(uint256 agentId) external payable nonReentrant {
        bytes32 streamId = getStreamId(msg.sender, agentId);
        Stream storage stream = streams[streamId];

        if (stream.employer == address(0)) revert StreamNotFound();
        if (!stream.isActive) revert StreamNotActive();
        if (stream.employer != msg.sender) revert NotStreamOwner();

        stream.depositBalance += msg.value;

        emit DepositAdded(streamId, msg.value, stream.depositBalance);
    }

    // ============ View Functions ============

    /**
     * @notice Calculate stream ID from employer and agent
     * @param employer The employer address
     * @param agentId The agent ID
     * @return streamId The calculated stream ID
     */
    function getStreamId(
        address employer,
        uint256 agentId
    ) public pure returns (bytes32) {
        return keccak256(abi.encodePacked(employer, agentId));
    }

    /**
     * @notice Get stream details
     * @param streamId The stream ID
     * @return Stream struct
     */
    function getStream(bytes32 streamId) external view returns (Stream memory) {
        return streams[streamId];
    }

    /**
     * @notice Calculate current amount owed in a stream
     * @param streamId The stream ID
     * @return amountOwed Current amount owed to agent
     * @return timeRemaining Estimated seconds until deposit depleted
     */
    function calculateStreamStatus(
        bytes32 streamId
    ) external view returns (uint256 amountOwed, uint256 timeRemaining) {
        Stream memory stream = streams[streamId];
        if (!stream.isActive) return (0, 0);

        uint256 elapsed = block.timestamp - stream.startTime;
        uint256 salary = agentRegistry.getAgentSalary(stream.agentId);
        amountOwed = elapsed * salary;

        if (amountOwed >= stream.depositBalance) {
            amountOwed = stream.depositBalance;
            timeRemaining = 0;
        } else {
            uint256 remaining = stream.depositBalance - amountOwed;
            timeRemaining = remaining / salary;
        }
    }

    /**
     * @notice Get all stream IDs for an employer
     * @param employer The employer address
     * @return Array of stream IDs
     */
    function getEmployerStreams(
        address employer
    ) external view returns (bytes32[] memory) {
        return employerStreams[employer];
    }

    /**
     * @notice Check if an agent is currently hired
     * @param agentId The agent ID
     * @return bool True if agent has an active stream
     */
    function isAgentHired(uint256 agentId) external view returns (bool) {
        bytes32 streamId = activeAgentStream[agentId];
        return streamId != bytes32(0) && streams[streamId].isActive;
    }
}
