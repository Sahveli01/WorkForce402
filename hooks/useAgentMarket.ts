"use client";

import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { useQueryClient } from "@tanstack/react-query";
import { parseEther } from "viem";
import { getAgentRegistryConfig, type Agent } from "@/lib/blockchain/contracts";
import { monadTestnet } from "@/lib/blockchain/config";

const chainId = monadTestnet.id;
const contractConfig = getAgentRegistryConfig(chainId);

// Hook to get a single agent by ID
export function useAgent(agentId: bigint | undefined) {
  return useReadContract({
    ...contractConfig,
    functionName: "getAgent",
    args: agentId ? [agentId] : undefined,
    query: {
      enabled: !!agentId,
    },
  });
}

// Hook to get next agent ID (for knowing total count)
export function useNextAgentId() {
  return useReadContract({
    ...contractConfig,
    functionName: "nextAgentId",
  });
}

// Hook to check if agent is active
export function useIsAgentActive(agentId: bigint | undefined) {
  return useReadContract({
    ...contractConfig,
    functionName: "isAgentActive",
    args: agentId ? [agentId] : undefined,
    query: {
      enabled: !!agentId,
    },
  });
}

// Hook to get agent salary
export function useAgentSalary(agentId: bigint | undefined) {
  return useReadContract({
    ...contractConfig,
    functionName: "getAgentSalary",
    args: agentId ? [agentId] : undefined,
    query: {
      enabled: !!agentId,
    },
  });
}

// Hook to get agents by owner
export function useAgentsByOwner(owner: `0x${string}` | undefined) {
  return useReadContract({
    ...contractConfig,
    functionName: "getAgentsByOwner",
    args: owner ? [owner] : undefined,
    query: {
      enabled: !!owner,
    },
  });
}

// Hook to register a new agent
export function useRegisterAgent() {
  const queryClient = useQueryClient();
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const registerAgent = async (salaryPerHour: string, metadataURI: string) => {
    // Convert hourly rate to per-second rate (wei)
    const salaryPerSecond = parseEther(salaryPerHour) / BigInt(3600);

    writeContract({
      ...contractConfig,
      functionName: "registerAgent",
      args: [salaryPerSecond, metadataURI],
    });
  };

  // Invalidate queries on success
  if (isSuccess) {
    queryClient.invalidateQueries({ queryKey: ["readContract", { functionName: "nextAgentId" }] });
    queryClient.invalidateQueries({ queryKey: ["readContract", { functionName: "getAgentsByOwner" }] });
  }

  return {
    registerAgent,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
  };
}

// Hook to update an agent
export function useUpdateAgent() {
  const queryClient = useQueryClient();
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const updateAgent = async (agentId: bigint, salaryPerHour: string, active: boolean) => {
    const salaryPerSecond = parseEther(salaryPerHour) / BigInt(3600);

    writeContract({
      ...contractConfig,
      functionName: "updateAgent",
      args: [agentId, salaryPerSecond, active],
    });
  };

  if (isSuccess) {
    queryClient.invalidateQueries({ queryKey: ["readContract", { functionName: "getAgent" }] });
  }

  return {
    updateAgent,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
  };
}

// Hook to deactivate an agent
export function useDeactivateAgent() {
  const queryClient = useQueryClient();
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const deactivateAgent = async (agentId: bigint) => {
    writeContract({
      ...contractConfig,
      functionName: "deactivateAgent",
      args: [agentId],
    });
  };

  if (isSuccess) {
    queryClient.invalidateQueries({ queryKey: ["readContract", { functionName: "getAgent" }] });
    queryClient.invalidateQueries({ queryKey: ["readContract", { functionName: "isAgentActive" }] });
  }

  return {
    deactivateAgent,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
  };
}
