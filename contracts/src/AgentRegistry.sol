// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/access/Ownable.sol";

/**
 * @title AgentRegistry
 * @notice Registry for AI Agents on the WorkForce402 platform
 * @dev Minimalist production-grade contract for Monad hackathon
 */
contract AgentRegistry is Ownable {
    // ============ Structs ============
    struct Agent {
        uint256 id;
        address owner;
        uint256 salaryPerSecond; // in wei
        string metadataURI;
        bool active;
    }

    // ============ State Variables ============
    uint256 public nextAgentId;
    mapping(uint256 => Agent) public agents;
    mapping(address => uint256[]) public ownerAgents;

    // ============ Events ============
    event AgentRegistered(
        uint256 indexed id,
        address indexed owner,
        uint256 salary
    );
    
    event AgentUpdated(
        uint256 indexed id,
        uint256 newSalary,
        bool active
    );
    
    event AgentDeactivated(uint256 indexed id);

    // ============ Errors ============
    error AgentNotFound();
    error NotAgentOwner();
    error InvalidSalary();
    error InvalidURI();

    // ============ Constructor ============
    constructor() Ownable(msg.sender) {
        nextAgentId = 1; // Start IDs at 1
    }

    // ============ External Functions ============

    /**
     * @notice Register a new AI agent
     * @param salary Salary per second in wei
     * @param uri IPFS or HTTP URI for agent metadata
     * @return agentId The ID of the newly registered agent
     */
    function registerAgent(
        uint256 salary,
        string memory uri
    ) external returns (uint256 agentId) {
        if (salary == 0) revert InvalidSalary();
        if (bytes(uri).length == 0) revert InvalidURI();

        agentId = nextAgentId++;

        agents[agentId] = Agent({
            id: agentId,
            owner: msg.sender,
            salaryPerSecond: salary,
            metadataURI: uri,
            active: true
        });

        ownerAgents[msg.sender].push(agentId);

        emit AgentRegistered(agentId, msg.sender, salary);
    }

    /**
     * @notice Update agent salary and status
     * @param agentId The agent ID to update
     * @param newSalary New salary per second
     * @param active New active status
     */
    function updateAgent(
        uint256 agentId,
        uint256 newSalary,
        bool active
    ) external {
        Agent storage agent = agents[agentId];
        if (agent.id == 0) revert AgentNotFound();
        if (agent.owner != msg.sender) revert NotAgentOwner();
        if (newSalary == 0) revert InvalidSalary();

        agent.salaryPerSecond = newSalary;
        agent.active = active;

        emit AgentUpdated(agentId, newSalary, active);
    }

    /**
     * @notice Deactivate an agent
     * @param agentId The agent ID to deactivate
     */
    function deactivateAgent(uint256 agentId) external {
        Agent storage agent = agents[agentId];
        if (agent.id == 0) revert AgentNotFound();
        if (agent.owner != msg.sender) revert NotAgentOwner();

        agent.active = false;

        emit AgentDeactivated(agentId);
    }

    // ============ View Functions ============

    /**
     * @notice Get agent details
     * @param agentId The agent ID
     * @return Agent struct
     */
    function getAgent(uint256 agentId) external view returns (Agent memory) {
        if (agents[agentId].id == 0) revert AgentNotFound();
        return agents[agentId];
    }

    /**
     * @notice Get all agent IDs for an owner
     * @param owner The owner address
     * @return Array of agent IDs
     */
    function getAgentsByOwner(address owner) external view returns (uint256[] memory) {
        return ownerAgents[owner];
    }

    /**
     * @notice Check if agent is active and available
     * @param agentId The agent ID
     * @return bool True if active
     */
    function isAgentActive(uint256 agentId) external view returns (bool) {
        return agents[agentId].active;
    }

    /**
     * @notice Get agent salary
     * @param agentId The agent ID
     * @return Salary per second in wei
     */
    function getAgentSalary(uint256 agentId) external view returns (uint256) {
        if (agents[agentId].id == 0) revert AgentNotFound();
        return agents[agentId].salaryPerSecond;
    }
}
