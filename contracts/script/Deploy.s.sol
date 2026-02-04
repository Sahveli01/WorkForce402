// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {AgentRegistry} from "../src/AgentRegistry.sol";
import {WorkforceStreamController} from "../src/WorkforceStreamController.sol";

/**
 * @title Deploy
 * @notice Deployment script for WorkForce402 contracts on Monad Testnet
 * @dev 
 * DEPLOYMENT COMMANDS:
 * 
 * 1. Dry run (simulation):
 *    forge script script/Deploy.s.sol --rpc-url $MONAD_RPC_URL
 * 
 * 2. Real deployment (broadcast):
 *    forge script script/Deploy.s.sol --rpc-url $MONAD_RPC_URL --broadcast
 * 
 * 3. With verification (if explorer supports):
 *    forge script script/Deploy.s.sol --rpc-url $MONAD_RPC_URL --broadcast --verify
 */
contract Deploy is Script {
    function run() external {
        // ============================================
        // CONFIGURATION
        // ============================================
        
        // Load private key from environment
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);
        
        console.log("");
        console.log("================================================");
        console.log("   WORKFORCE402 DEPLOYMENT :: MONAD TESTNET     ");
        console.log("================================================");
        console.log("");
        console.log("Deployer Address:", deployer);
        console.log("Chain ID: 10143 (Monad Testnet)");
        console.log("");

        // ============================================
        // DEPLOYMENT
        // ============================================
        
        vm.startBroadcast(deployerPrivateKey);

        // 1. Deploy AgentRegistry
        console.log("[1/2] Deploying AgentRegistry...");
        AgentRegistry agentRegistry = new AgentRegistry();
        console.log("      SUCCESS! Address:", address(agentRegistry));

        // 2. Deploy WorkforceStreamController (depends on AgentRegistry)
        console.log("[2/2] Deploying WorkforceStreamController...");
        WorkforceStreamController streamController = new WorkforceStreamController(
            address(agentRegistry)
        );
        console.log("      SUCCESS! Address:", address(streamController));

        vm.stopBroadcast();

        // ============================================
        // DEPLOYMENT SUMMARY
        // ============================================
        
        console.log("");
        console.log("================================================");
        console.log("            DEPLOYMENT SUCCESSFUL!              ");
        console.log("================================================");
        console.log("");
        console.log("COPY THESE ADDRESSES TO YOUR .env.local FILE:");
        console.log("");
        console.log("NEXT_PUBLIC_AGENT_REGISTRY_ADDRESS=", address(agentRegistry));
        console.log("NEXT_PUBLIC_STREAM_CONTROLLER_ADDRESS=", address(streamController));
        console.log("");
        console.log("================================================");
        console.log("");
        console.log("ALSO UPDATE: lib/blockchain/contracts.ts");
        console.log("");
        console.log("agentRegistry:", address(agentRegistry));
        console.log("workforceStreamController:", address(streamController));
        console.log("");
        console.log("================================================");
        console.log("View on Explorer:");
        console.log("https://testnet.monad.xyz/address/", address(agentRegistry));
        console.log("https://testnet.monad.xyz/address/", address(streamController));
        console.log("================================================");
    }
}
