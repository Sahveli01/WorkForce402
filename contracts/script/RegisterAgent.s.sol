// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Script, console} from "forge-std/Script.sol";
import {AgentRegistry} from "../src/AgentRegistry.sol";

/**
 * @title RegisterAgent Script
 * @notice Creates the Genesis Agent on Monad Testnet
 * @dev Run with: forge script script/RegisterAgent.s.sol --rpc-url $MONAD_RPC_URL --broadcast --legacy
 */
contract RegisterAgentScript is Script {
    // ============================================
    // HARDCODED CONTRACT ADDRESS
    // AgentRegistry deployed on Monad Testnet
    // ============================================
    address constant AGENT_REGISTRY_ADDRESS = 0xba132818e81447650E0F91F4C0B82AEdcB9FFeF9;

    function run() external {
        // Load private key from environment
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        
        console.log("================================================");
        console.log("   WORKFORCE402 - GENESIS AGENT CREATION");
        console.log("================================================");
        console.log("");
        console.log("Target Registry:", AGENT_REGISTRY_ADDRESS);

        // Start broadcast with private key
        vm.startBroadcast(deployerPrivateKey);

        // Get the AgentRegistry contract instance
        AgentRegistry registry = AgentRegistry(AGENT_REGISTRY_ADDRESS);

        // ============================================
        // GENESIS AGENT PARAMETERS
        // ============================================
        // Salary: 100000000000000 wei/second = 0.0001 MON/sec = 0.36 MON/hour
        uint256 salaryPerSecond = 100000000000000;
        
        // Metadata URI: IPFS link to agent metadata JSON
        string memory metadataURI = "https://ipfs.io/ipfs/QmGenesisAgent";

        console.log("");
        console.log("Agent Configuration:");
        console.log("  Salary (wei/sec):", salaryPerSecond);
        console.log("  Metadata URI:", metadataURI);
        console.log("");

        // Register the Genesis Agent
        uint256 agentId = registry.registerAgent(salaryPerSecond, metadataURI);

        vm.stopBroadcast();

        console.log("================================================");
        console.log("  [SUCCESS] Genesis Agent Created!");
        console.log("================================================");
        console.log("  Agent ID:", agentId);
        console.log("  Registry:", AGENT_REGISTRY_ADDRESS);
        console.log("");
        console.log("  Your agent is now live on Monad Testnet!");
        console.log("  Visit the Dashboard to see it in action.");
        console.log("================================================");
    }
}
