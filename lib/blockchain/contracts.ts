import { AgentRegistryABI, WorkforceStreamControllerABI } from "./abis";
import { monadTestnet } from "./config";

// ============================================
// CONTRACT ADDRESSES CONFIGURATION
// ============================================
// TODO: Paste your deployed contract addresses here after running:
//       forge script script/Deploy.s.sol --rpc-url $MONAD_RPC_URL --broadcast
//
// You can also use environment variables:
//   NEXT_PUBLIC_AGENT_REGISTRY_ADDRESS
//   NEXT_PUBLIC_STREAM_CONTROLLER_ADDRESS
// ============================================

// Deployed contract addresses for Monad Testnet (Chain ID: 10143)
// ✅ DEPLOYED: 2026-02-03
const MONAD_TESTNET_ADDRESSES = {
  // AgentRegistry - Deployed on Monad Testnet
  agentRegistry: (process.env.NEXT_PUBLIC_AGENT_REGISTRY_ADDRESS || 
    "0xba132818e81447650E0F91F4C0B82AEdcB9FFeF9") as `0x${string}`,
  
  // WorkforceStreamController - Deployed on Monad Testnet
  workforceStreamController: (process.env.NEXT_PUBLIC_STREAM_CONTROLLER_ADDRESS || 
    "0x67134097C59d9Ccd63099B68E87dFaA11095Ccd0") as `0x${string}`,
} as const;

// Contract addresses per chain
const CONTRACTS = {
  [monadTestnet.id]: MONAD_TESTNET_ADDRESSES,
} as const;

// ============================================
// HELPER FUNCTIONS
// ============================================

// Type for supported chain IDs
export type SupportedChainId = keyof typeof CONTRACTS;

// Check if chain is supported
export function isSupportedChain(chainId: number): chainId is SupportedChainId {
  return chainId in CONTRACTS;
}

// Get contract addresses for a specific chain
export function getContractAddresses(chainId: number) {
  if (!isSupportedChain(chainId)) {
    throw new Error(`Chain ${chainId} is not supported. Expected Monad Testnet (10143).`);
  }
  return CONTRACTS[chainId];
}

// Check if contracts are deployed (not zero address)
export function areContractsDeployed(chainId: number): boolean {
  try {
    const addresses = getContractAddresses(chainId);
    const zeroAddress = "0x0000000000000000000000000000000000000000";
    return (
      addresses.agentRegistry !== zeroAddress &&
      addresses.workforceStreamController !== zeroAddress
    );
  } catch {
    return false;
  }
}

// ============================================
// CONTRACT CONFIGURATIONS
// ============================================

// Contract configurations with ABI and address
export function getAgentRegistryConfig(chainId: number) {
  const addresses = getContractAddresses(chainId);
  return {
    address: addresses.agentRegistry,
    abi: AgentRegistryABI,
  } as const;
}

export function getStreamControllerConfig(chainId: number) {
  const addresses = getContractAddresses(chainId);
  return {
    address: addresses.workforceStreamController,
    abi: WorkforceStreamControllerABI,
  } as const;
}

// Combined contract config getter
export function getContractConfig(chainId: number) {
  const addresses = getContractAddresses(chainId);
  return {
    agentRegistry: {
      address: addresses.agentRegistry,
      abi: AgentRegistryABI,
    },
    streamController: {
      address: addresses.workforceStreamController,
      abi: WorkforceStreamControllerABI,
    },
  } as const;
}

// ============================================
// EXPORTS
// ============================================

// Export ABIs for direct use
export { AgentRegistryABI, WorkforceStreamControllerABI };

// Export addresses for quick access
export { MONAD_TESTNET_ADDRESSES };

// ============================================
// TYPE DEFINITIONS
// ============================================

// Agent type from contract
export interface Agent {
  id: bigint;
  owner: `0x${string}`;
  salaryPerSecond: bigint;
  metadataURI: string;
  active: boolean;
}

// Stream type from contract
export interface Stream {
  employer: `0x${string}`;
  agentId: bigint;
  startTime: bigint;
  depositBalance: bigint;
  isActive: boolean;
}

// Agent metadata type (stored off-chain, e.g., IPFS)
export interface AgentMetadata {
  name: string;
  description: string;
  avatar: string;
  skills: string[];
  category: "coding" | "design" | "analysis" | "writing" | "general";
  // PHASE 2: Agent Brain - System Instructions for LLM
  instructions?: string;
}

// Stream status type
export interface StreamStatus {
  amountOwed: bigint;
  timeRemaining: bigint;
}
