"use client";

import { useReadContract, useWriteContract, useWaitForTransactionReceipt, useAccount } from "wagmi";
import { useQueryClient } from "@tanstack/react-query";
import { parseEther, formatEther, encodeAbiParameters, keccak256 } from "viem";
import { getStreamControllerConfig, type Stream } from "@/lib/blockchain/contracts";
import { monadTestnet } from "@/lib/blockchain/config";

const chainId = monadTestnet.id;
const contractConfig = getStreamControllerConfig(chainId);

// Helper to calculate stream ID (matches contract logic)
export function calculateStreamId(employer: `0x${string}`, agentId: bigint): `0x${string}` {
  const encoded = encodeAbiParameters(
    [{ type: "address" }, { type: "uint256" }],
    [employer, agentId]
  );
  return keccak256(encoded);
}

// Hook to check if an agent is currently hired
export function useIsAgentHired(agentId: bigint | undefined) {
  return useReadContract({
    ...contractConfig,
    functionName: "isAgentHired",
    args: agentId ? [agentId] : undefined,
    query: {
      enabled: !!agentId,
      refetchInterval: 5000, // Refetch every 5 seconds for real-time status
    },
  });
}

// Hook to get stream details by streamId
export function useStream(streamId: `0x${string}` | undefined) {
  return useReadContract({
    ...contractConfig,
    functionName: "getStream",
    args: streamId ? [streamId] : undefined,
    query: {
      enabled: !!streamId,
      refetchInterval: 1000, // Refetch every second for real-time balance
    },
  });
}

// Hook to get stream status (amount owed and time remaining)
export function useStreamStatus(streamId: `0x${string}` | undefined) {
  return useReadContract({
    ...contractConfig,
    functionName: "calculateStreamStatus",
    args: streamId ? [streamId] : undefined,
    query: {
      enabled: !!streamId,
      refetchInterval: 1000,
    },
  });
}

// Hook to get all streams for current employer
export function useEmployerStreams(employer: `0x${string}` | undefined) {
  return useReadContract({
    ...contractConfig,
    functionName: "getEmployerStreams",
    args: employer ? [employer] : undefined,
    query: {
      enabled: !!employer,
    },
  });
}

// Hook to hire an agent (start stream)
export function useHireAgent() {
  const queryClient = useQueryClient();
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const hireAgent = async (agentId: bigint, depositAmount: string) => {
    const value = parseEther(depositAmount);

    writeContract({
      ...contractConfig,
      functionName: "hireAgent",
      args: [agentId],
      value,
    });
  };

  // Invalidate queries on success
  if (isSuccess) {
    queryClient.invalidateQueries({ queryKey: ["readContract", { functionName: "isAgentHired" }] });
    queryClient.invalidateQueries({ queryKey: ["readContract", { functionName: "getEmployerStreams" }] });
    queryClient.invalidateQueries({ queryKey: ["readContract", { functionName: "getStream" }] });
  }

  return {
    hireAgent,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
  };
}

// Hook to stop a stream
export function useStopStream() {
  const queryClient = useQueryClient();
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const stopStream = async (agentId: bigint) => {
    writeContract({
      ...contractConfig,
      functionName: "stopStream",
      args: [agentId],
    });
  };

  // Invalidate all stream-related queries
  if (isSuccess) {
    queryClient.invalidateQueries({ queryKey: ["readContract", { functionName: "isAgentHired" }] });
    queryClient.invalidateQueries({ queryKey: ["readContract", { functionName: "getStream" }] });
    queryClient.invalidateQueries({ queryKey: ["readContract", { functionName: "getEmployerStreams" }] });
    queryClient.invalidateQueries({ queryKey: ["readContract", { functionName: "calculateStreamStatus" }] });
  }

  return {
    stopStream,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
  };
}

// Hook to add more deposit to a stream
export function useAddDeposit() {
  const queryClient = useQueryClient();
  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const addDeposit = async (agentId: bigint, amount: string) => {
    const value = parseEther(amount);

    writeContract({
      ...contractConfig,
      functionName: "addDeposit",
      args: [agentId],
      value,
    });
  };

  if (isSuccess) {
    queryClient.invalidateQueries({ queryKey: ["readContract", { functionName: "getStream" }] });
    queryClient.invalidateQueries({ queryKey: ["readContract", { functionName: "calculateStreamStatus" }] });
  }

  return {
    addDeposit,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
  };
}

// Combined hook for managing a specific agent's stream
export function useAgentStream(agentId: bigint | undefined) {
  const { address } = useAccount();
  
  const streamId = agentId && address 
    ? calculateStreamId(address, agentId) 
    : undefined;

  const { data: isHired, isLoading: isHiredLoading } = useIsAgentHired(agentId);
  const { data: stream, isLoading: isStreamLoading } = useStream(streamId);
  const { data: status, isLoading: isStatusLoading } = useStreamStatus(streamId);

  const { hireAgent, isPending: isHiring, isConfirming: isHireConfirming } = useHireAgent();
  const { stopStream, isPending: isStopping, isConfirming: isStopConfirming } = useStopStream();
  const { addDeposit, isPending: isDepositing, isConfirming: isDepositConfirming } = useAddDeposit();

  return {
    // State
    streamId,
    isHired: !!isHired,
    stream,
    amountOwed: status?.[0],
    timeRemaining: status?.[1],
    
    // Loading states
    isLoading: isHiredLoading || isStreamLoading || isStatusLoading,
    
    // Actions
    hire: (depositAmount: string) => agentId && hireAgent(agentId, depositAmount),
    stop: () => agentId && stopStream(agentId),
    deposit: (amount: string) => agentId && addDeposit(agentId, amount),
    
    // Action states
    isHiring: isHiring || isHireConfirming,
    isStopping: isStopping || isStopConfirming,
    isDepositing: isDepositing || isDepositConfirming,
  };
}
