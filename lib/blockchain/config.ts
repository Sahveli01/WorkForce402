import { http, createConfig } from "wagmi";
import { defineChain } from "viem";

// Monad Testnet Chain Definition
export const monadTestnet = defineChain({
  id: 10143,
  name: "Monad Testnet",
  nativeCurrency: {
    name: "Monad",
    symbol: "MON",
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: ["https://testnet-rpc.monad.xyz"],
    },
  },
  blockExplorers: {
    default: {
      name: "MonadExplorer",
      url: "https://testnet.monad.xyz",
    },
  },
  testnet: true,
});

// Wagmi Configuration
export const config = createConfig({
  chains: [monadTestnet],
  transports: {
    [monadTestnet.id]: http(),
  },
  ssr: true,
});

// Contract Addresses (to be updated after deployment)
export const CONTRACT_ADDRESSES = {
  agentRegistry: "0x0000000000000000000000000000000000000000" as `0x${string}`,
  workforceStreamController: "0x0000000000000000000000000000000000000000" as `0x${string}`,
} as const;
