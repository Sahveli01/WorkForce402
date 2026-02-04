"use client";

import { useState, useEffect, useMemo } from "react";
import { useAccount, useBalance, useConnect, useDisconnect } from "wagmi";
import { injected } from "wagmi/connectors";
import { formatEther, parseEther } from "viem";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { 
  Wallet, 
  Users, 
  Activity, 
  RefreshCw,
  Zap,
  AlertCircle,
  Bot,
  Sparkles,
  Search,
  ShoppingBag,
  Briefcase,
  Filter,
  TrendingUp,
  Coins,
  FileCode,
  Palette,
  PenTool,
  BarChart3,
  X
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

import { AgentCard, AgentCardSkeleton, AgentCardCompact, AgentCardCompactSkeleton } from "@/components/dashboard/AgentCard";
import { TerminalLog } from "@/components/dashboard/TerminalLog";

import { monadTestnet } from "@/lib/blockchain/config";
import { useNextAgentId, useAgent, useAgentsByOwner } from "@/hooks/useAgentMarket";
import { useHireAgent, useStopStream, useIsAgentHired, useStream, calculateStreamId, useEmployerStreams } from "@/hooks/useStreamControl";
import { areContractsDeployed } from "@/lib/blockchain/contracts";
import { parseAgentMetadata } from "@/lib/metadata";
import type { Agent, AgentMetadata } from "@/lib/blockchain/contracts";

// ============================================
// TYPES
// ============================================

type CategoryFilter = "all" | "coding" | "design" | "writing" | "analysis";

interface ParsedAgent {
  agent: Agent;
  metadata: AgentMetadata;
}

// ============================================
// CONSTANTS
// ============================================

const CATEGORY_FILTERS: { value: CategoryFilter; label: string; icon: React.ReactNode }[] = [
  { value: "all", label: "All", icon: <Filter className="w-4 h-4" /> },
  { value: "coding", label: "Coding", icon: <FileCode className="w-4 h-4" /> },
  { value: "design", label: "Design", icon: <Palette className="w-4 h-4" /> },
  { value: "writing", label: "Writing", icon: <PenTool className="w-4 h-4" /> },
  { value: "analysis", label: "Analysis", icon: <BarChart3 className="w-4 h-4" /> },
];

const REAL_TERMINAL_LOGS = [
  { id: "1", timestamp: new Date(), type: "system" as const, message: "Initializing WorkForce402 Protocol..." },
  { id: "2", timestamp: new Date(), type: "success" as const, message: "Connected to Monad Testnet (Chain ID: 10143)" },
  { id: "3", timestamp: new Date(), type: "info" as const, message: "Marketplace loaded. Awaiting user interaction..." },
];

// ============================================
// AGENT FETCHER COMPONENT
// ============================================

function useAgentData(agentId: bigint) {
  const { data: agentData, isLoading } = useAgent(agentId);
  const { data: isHired } = useIsAgentHired(agentId);
  
  return {
    agent: agentData ? {
      id: agentData.id ?? agentId,
      owner: agentData.owner,
      salaryPerSecond: agentData.salaryPerSecond,
      metadataURI: agentData.metadataURI,
      active: agentData.active,
    } : null,
    isHired: !!isHired,
    isLoading,
  };
}

// Real Agent Card with data fetching
function RealAgentCard({ 
  agentId, 
  onHire,
  onTerminate,
  isHiring,
  isStopping,
  address,
  currentUserAddress,
}: { 
  agentId: bigint;
  onHire: (agentId: bigint) => void;
  onTerminate: (agentId: bigint) => void;
  isHiring: boolean;
  isStopping: boolean;
  address?: `0x${string}`;
  currentUserAddress?: `0x${string}`;
}) {
  const { agent, isHired, isLoading } = useAgentData(agentId);
  
  // Get stream data if hired
  const streamId = address ? calculateStreamId(address, agentId) : undefined;
  const { data: streamData } = useStream(streamId);

  if (isLoading || !agent) {
    return <AgentCardSkeleton />;
  }

  const isOwner = currentUserAddress?.toLowerCase() === agent.owner.toLowerCase();

  return (
    <AgentCard
      agent={agent}
      isHired={isHired}
      streamStartTime={streamData?.startTime}
      depositBalance={streamData?.depositBalance}
      onHire={() => onHire(agentId)}
      onTerminate={() => onTerminate(agentId)}
      isLoading={isHiring || isStopping}
      isOwner={isOwner}
    />
  );
}

// ============================================
// EMPTY STATES
// ============================================

function EmptyMarketplace({ searchQuery, category }: { searchQuery: string; category: CategoryFilter }) {
  const hasFilters = searchQuery || category !== "all";
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="col-span-full"
    >
      <Card className="bg-[#111111] border-[#333333] p-12 text-center">
        <div className="flex flex-col items-center gap-6">
          <div className="w-20 h-20 rounded-full bg-[#1a1a1a] flex items-center justify-center">
            {hasFilters ? (
              <Search className="w-10 h-10 text-[#555555]" />
            ) : (
              <Bot className="w-10 h-10 text-[#888888]" />
            )}
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-[#ededed]">
              {hasFilters ? "No Agents Match Your Search" : "No Agents in Marketplace"}
            </h3>
            <p className="text-[#888888] max-w-md">
              {hasFilters 
                ? "Try adjusting your filters or search query to find what you're looking for."
                : "Be the first to deploy an AI agent and kickstart the workforce revolution!"
              }
            </p>
          </div>
          {hasFilters ? (
            <Badge variant="outline" className="border-[#555555] text-[#888888]">
              No results for &quot;{searchQuery || category}&quot;
            </Badge>
          ) : (
            <Link href="/create">
              <Button className="bg-[#00FF41] text-[#0a0a0a] hover:bg-[#00FF41]/90 font-mono">
                <Sparkles className="w-4 h-4 mr-2" />
                Create First Agent
              </Button>
            </Link>
          )}
        </div>
      </Card>
    </motion.div>
  );
}

function EmptyMyHires() {
  return (
    <Card className="bg-[#111111] border-[#333333] p-8 text-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-[#1a1a1a] flex items-center justify-center">
          <Briefcase className="w-8 h-8 text-[#555555]" />
        </div>
        <div>
          <h4 className="text-lg font-medium text-[#ededed]">No Active Hires</h4>
          <p className="text-[#888888] text-sm mt-1">
            Visit the marketplace to hire your first AI agent
          </p>
        </div>
      </div>
    </Card>
  );
}

function EmptyMyDeployments() {
  return (
    <Card className="bg-[#111111] border-[#333333] p-8 text-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-[#1a1a1a] flex items-center justify-center">
          <Bot className="w-8 h-8 text-[#555555]" />
        </div>
        <div>
          <h4 className="text-lg font-medium text-[#ededed]">No Deployed Agents</h4>
          <p className="text-[#888888] text-sm mt-1">
            Create and deploy your first AI agent to start earning
          </p>
        </div>
        <Link href="/create">
          <Button variant="outline" className="border-[#00FF41]/30 text-[#00FF41] hover:bg-[#00FF41]/10">
            <Sparkles className="w-4 h-4 mr-2" />
            Deploy Agent
          </Button>
        </Link>
      </div>
    </Card>
  );
}

function ContractsNotDeployed() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="col-span-full"
    >
      <Card className="bg-[#111111] border-[#FF4B2B]/30 p-12 text-center">
        <div className="flex flex-col items-center gap-6">
          <div className="w-20 h-20 rounded-full bg-[#FF4B2B]/10 flex items-center justify-center">
            <AlertCircle className="w-10 h-10 text-[#FF4B2B]" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-[#ededed]">Contracts Not Deployed</h3>
            <p className="text-[#888888] max-w-md">
              The smart contracts have not been deployed yet. Please deploy the contracts first.
            </p>
          </div>
          <code className="text-xs text-[#888888] bg-[#0a0a0a] px-4 py-2 rounded font-mono">
            forge script script/Deploy.s.sol --rpc-url $MONAD_RPC_URL --broadcast
          </code>
        </div>
      </Card>
    </motion.div>
  );
}

// ============================================
// FILTER BAR COMPONENT
// ============================================

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  categoryFilter: CategoryFilter;
  onCategoryChange: (value: CategoryFilter) => void;
  totalAgents: number;
  filteredCount: number;
}

function FilterBar({ 
  searchQuery, 
  onSearchChange, 
  categoryFilter, 
  onCategoryChange,
  totalAgents,
  filteredCount,
}: FilterBarProps) {
  return (
    <div className="flex flex-col md:flex-row gap-4 mb-6">
      {/* Search */}
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#555555]" />
        <Input
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search agents by name or description..."
          className="pl-10 bg-[#111111] border-[#333333] text-[#ededed] placeholder:text-[#555555]"
        />
        {searchQuery && (
          <button
            onClick={() => onSearchChange("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#555555] hover:text-[#888888]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Category Filters */}
      <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0">
        {CATEGORY_FILTERS.map((cat) => (
          <Button
            key={cat.value}
            variant="outline"
            size="sm"
            onClick={() => onCategoryChange(cat.value)}
            className={`shrink-0 ${
              categoryFilter === cat.value
                ? "bg-[#00FF41]/20 border-[#00FF41] text-[#00FF41]"
                : "border-[#333333] text-[#888888] hover:border-[#555555] hover:text-[#ededed]"
            }`}
          >
            {cat.icon}
            <span className="ml-2">{cat.label}</span>
          </Button>
        ))}
      </div>

      {/* Results count */}
      <div className="hidden md:flex items-center text-sm text-[#888888]">
        <span className="font-mono">{filteredCount}</span>
        <span className="mx-1">/</span>
        <span className="font-mono">{totalAgents}</span>
        <span className="ml-1">agents</span>
      </div>
    </div>
  );
}

// ============================================
// STATS CARDS
// ============================================

interface StatsBarProps {
  totalAgents: number;
  isLoading: boolean;
  balance: bigint | undefined;
  isConnected: boolean;
  activeHiresCount: number;
  myDeploymentsCount: number;
}

function StatsBar({ 
  totalAgents, 
  isLoading, 
  balance, 
  isConnected,
  activeHiresCount,
  myDeploymentsCount,
}: StatsBarProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
      {/* Total Agents */}
      <Card className="bg-[#111111] border-[#333333] p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[#888888] text-xs">MARKETPLACE</span>
          <Users className="w-4 h-4 text-[#00FF41]" />
        </div>
        {isLoading ? (
          <Skeleton className="h-7 w-16 bg-[#1a1a1a]" />
        ) : (
          <span className="text-2xl font-mono text-[#00FF41]">{totalAgents}</span>
        )}
        <p className="text-[#555555] text-xs mt-1">Total Agents</p>
      </Card>

      {/* Wallet Balance */}
      <Card className="bg-[#111111] border-[#333333] p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[#888888] text-xs">BALANCE</span>
          <Wallet className="w-4 h-4 text-[#00FF41]" />
        </div>
        {isConnected ? (
          <span className="text-2xl font-mono text-[#ededed]">
            {balance ? parseFloat(formatEther(balance)).toFixed(2) : "0.00"}
          </span>
        ) : (
          <span className="text-lg font-mono text-[#555555]">---</span>
        )}
        <p className="text-[#555555] text-xs mt-1">MON Available</p>
      </Card>

      {/* Active Hires */}
      <Card className="bg-[#111111] border-[#333333] p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[#888888] text-xs">ACTIVE HIRES</span>
          <Briefcase className="w-4 h-4 text-purple-400" />
        </div>
        <span className="text-2xl font-mono text-purple-400">{activeHiresCount}</span>
        <p className="text-[#555555] text-xs mt-1">Running Contracts</p>
      </Card>

      {/* My Deployments */}
      <Card className="bg-[#111111] border-[#333333] p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[#888888] text-xs">MY AGENTS</span>
          <Bot className="w-4 h-4 text-cyan-400" />
        </div>
        <span className="text-2xl font-mono text-cyan-400">{myDeploymentsCount}</span>
        <p className="text-[#555555] text-xs mt-1">Deployed</p>
      </Card>
    </div>
  );
}

// ============================================
// MAIN COMPONENT
// ============================================

export default function DashboardPage() {
  const { address, isConnected } = useAccount();
  const { connect, isPending: isConnecting } = useConnect();
  const { disconnect } = useDisconnect();
  const { data: balance } = useBalance({ address });

  // Tab state
  const [activeTab, setActiveTab] = useState("explore");

  // Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");

  // Check if contracts are deployed
  const contractsDeployed = areContractsDeployed(monadTestnet.id);

  // Get total number of agents from contract
  const { data: nextAgentId, isLoading: isLoadingAgentCount, refetch: refetchAgentCount } = useNextAgentId();

  // Get user's owned agents
  const { data: myAgentIds } = useAgentsByOwner(address);

  // Hire and stop stream hooks
  const { 
    hireAgent, 
    isPending: isHirePending, 
    isConfirming: isHireConfirming,
    isSuccess: isHireSuccess,
    error: hireError 
  } = useHireAgent();
  
  const { 
    stopStream, 
    isPending: isStopPending, 
    isConfirming: isStopConfirming,
    isSuccess: isStopSuccess,
  } = useStopStream();

  // Dialog state for hiring
  const [selectedAgentId, setSelectedAgentId] = useState<bigint | null>(null);
  const [depositAmount, setDepositAmount] = useState("0.01");

  // PHASE 1 FIX: Track which specific agent is being hired/stopped
  const [pendingHireAgentId, setPendingHireAgentId] = useState<bigint | null>(null);
  const [pendingStopAgentId, setPendingStopAgentId] = useState<bigint | null>(null);

  // Calculate all agent IDs (1 to nextAgentId - 1)
  const allAgentIds: bigint[] = useMemo(() => {
    const ids: bigint[] = [];
    if (nextAgentId && nextAgentId > BigInt(1)) {
      for (let i = BigInt(1); i < nextAgentId; i = i + BigInt(1)) {
        ids.push(i);
      }
    }
    return ids;
  }, [nextAgentId]);

  // Total agent count
  const totalAgents = allAgentIds.length;

  // My deployments count
  const myDeploymentsCount = myAgentIds?.length || 0;

  // TODO: Track active hires count (would need state management)
  const activeHiresCount = 0; // Placeholder - would need real tracking

  // Handle hire action
  const handleHireClick = (agentId: bigint) => {
    setSelectedAgentId(agentId);
  };

  const handleConfirmHire = async () => {
    if (selectedAgentId) {
      try {
        // PHASE 1 FIX: Track the specific agent being hired
        setPendingHireAgentId(selectedAgentId);
        await hireAgent(selectedAgentId, depositAmount);
      } catch (err) {
        console.error("Hire failed:", err);
      }
    }
  };

  // Close dialog on success and reset pending state
  useEffect(() => {
    if (isHireSuccess) {
      setSelectedAgentId(null);
      setPendingHireAgentId(null);
      refetchAgentCount();
    }
  }, [isHireSuccess, refetchAgentCount]);

  // Reset pending hire on error
  useEffect(() => {
    if (hireError) {
      setPendingHireAgentId(null);
    }
  }, [hireError]);

  // Handle terminate action
  const handleTerminate = async (agentId: bigint) => {
    try {
      // PHASE 1 FIX: Track the specific agent being terminated
      setPendingStopAgentId(agentId);
      await stopStream(agentId);
    } catch (err) {
      console.error("Stop stream failed:", err);
      setPendingStopAgentId(null);
    }
  };

  // Reset pending stop on success
  useEffect(() => {
    if (isStopSuccess) {
      setPendingStopAgentId(null);
    }
  }, [isStopSuccess]);

  const formatAddress = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`;

  // PHASE 1 FIX: Check if a specific agent is in loading state
  const isAgentHiring = (agentId: bigint) => 
    pendingHireAgentId !== null && 
    pendingHireAgentId === agentId && 
    (isHirePending || isHireConfirming);
    
  const isAgentStopping = (agentId: bigint) => 
    pendingStopAgentId !== null && 
    pendingStopAgentId === agentId && 
    (isStopPending || isStopConfirming);

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Header */}
      <header className="border-b border-[#333333] bg-[#0a0a0a]/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-3">
                <Zap className="w-8 h-8 text-[#00FF41]" />
                <span className="text-xl font-bold">
                  <span className="text-[#ededed]">WORK</span>
                  <span className="text-[#00FF41]">FORCE</span>
                  <span className="text-[#ededed]">402</span>
                </span>
              </Link>
              <Badge className="bg-[#00FF41]/20 text-[#00FF41] border-[#00FF41]/30 text-xs">
                LIVE
              </Badge>
              
              {/* Create Agent CTA */}
              <Link href="/create">
                <Button 
                  className="ml-4 bg-gradient-to-r from-[#00FF41] to-[#00CC33] text-[#0a0a0a] hover:from-[#00FF41] hover:to-[#00FF41] font-mono font-bold shadow-[0_0_20px_rgba(0,255,65,0.3)] hover:shadow-[0_0_30px_rgba(0,255,65,0.5)] transition-all"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Create Agent
                </Button>
              </Link>
            </div>

            {/* Wallet Section */}
            <div className="flex items-center gap-4">
              {isConnected ? (
                <>
                  {/* Balance */}
                  <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-[#111111] rounded-lg border border-[#333333]">
                    <Wallet className="w-4 h-4 text-[#00FF41]" />
                    <span className="font-mono text-[#ededed]">
                      {balance ? parseFloat(formatEther(balance.value)).toFixed(4) : "0.0000"} MON
                    </span>
                  </div>
                  
                  {/* Address */}
                  <Badge variant="outline" className="border-[#00FF41]/30 text-[#00FF41] font-mono">
                    {formatAddress(address!)}
                  </Badge>
                  
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => disconnect()}
                    className="border-[#FF4B2B]/30 text-[#FF4B2B] hover:bg-[#FF4B2B]/10"
                  >
                    Disconnect
                  </Button>
                </>
              ) : (
                <Button
                  onClick={() => connect({ connector: injected() })}
                  disabled={isConnecting}
                  className="bg-[#00FF41] text-[#0a0a0a] hover:bg-[#00FF41]/90 font-mono"
                >
                  <Wallet className="w-4 h-4 mr-2" />
                  {isConnecting ? "Connecting..." : "Connect Wallet"}
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Stats Bar */}
        <StatsBar
          totalAgents={totalAgents}
          isLoading={isLoadingAgentCount}
          balance={balance?.value}
          isConnected={isConnected}
          activeHiresCount={activeHiresCount}
          myDeploymentsCount={myDeploymentsCount}
        />

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full md:w-auto mb-6">
            <TabsTrigger value="explore" className="flex-1 md:flex-none gap-2">
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">EXPLORE</span> MARKET
            </TabsTrigger>
            <TabsTrigger value="dashboard" className="flex-1 md:flex-none gap-2">
              <Briefcase className="w-4 h-4" />
              MY <span className="hidden sm:inline">DASHBOARD</span>
            </TabsTrigger>
          </TabsList>

          {/* ============================================ */}
          {/* TAB 1: EXPLORE MARKET */}
          {/* ============================================ */}
          <TabsContent value="explore">
            {/* Filter Bar */}
            <FilterBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              categoryFilter={categoryFilter}
              onCategoryChange={setCategoryFilter}
              totalAgents={totalAgents}
              filteredCount={totalAgents} // Will be updated with real filtering
            />

            {/* Agent Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {!contractsDeployed ? (
                <ContractsNotDeployed />
              ) : isLoadingAgentCount ? (
                <>
                  <AgentCardSkeleton />
                  <AgentCardSkeleton />
                  <AgentCardSkeleton />
                </>
              ) : allAgentIds.length === 0 ? (
                <EmptyMarketplace searchQuery={searchQuery} category={categoryFilter} />
              ) : (
                allAgentIds.map((agentId) => (
                  <FilteredAgentCard
                    key={agentId.toString()}
                    agentId={agentId}
                    searchQuery={searchQuery}
                    categoryFilter={categoryFilter}
                    onHire={handleHireClick}
                    onTerminate={handleTerminate}
                    isHiring={isAgentHiring(agentId)}
                    isStopping={isAgentStopping(agentId)}
                    address={address}
                    currentUserAddress={address}
                  />
                ))
              )}
            </div>

            {/* Status indicator */}
            <Card className="bg-[#0a0a0a] border-[#00FF41]/20 p-4 mt-6">
              <div className="flex items-center gap-2 text-[#00FF41]">
                <div className="w-2 h-2 bg-[#00FF41] rounded-full animate-pulse" />
                <span className="text-sm font-mono">
                  REAL MODE :: All data fetched from Monad Testnet contracts
                </span>
              </div>
            </Card>
          </TabsContent>

          {/* ============================================ */}
          {/* TAB 2: MY DASHBOARD */}
          {/* ============================================ */}
          <TabsContent value="dashboard">
            {!isConnected ? (
              <Card className="bg-[#111111] border-[#333333] p-12 text-center">
                <div className="flex flex-col items-center gap-6">
                  <div className="w-20 h-20 rounded-full bg-[#1a1a1a] flex items-center justify-center">
                    <Wallet className="w-10 h-10 text-[#555555]" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold text-[#ededed]">Connect Your Wallet</h3>
                    <p className="text-[#888888] max-w-md">
                      Connect your wallet to view your active hires and deployed agents.
                    </p>
                  </div>
                  <Button
                    onClick={() => connect({ connector: injected() })}
                    disabled={isConnecting}
                    className="bg-[#00FF41] text-[#0a0a0a] hover:bg-[#00FF41]/90 font-mono font-bold"
                  >
                    <Wallet className="w-4 h-4 mr-2" />
                    Connect Wallet
                  </Button>
                </div>
              </Card>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Active Hires (Expenses) */}
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <Briefcase className="w-5 h-5 text-purple-400" />
                    <h2 className="text-lg font-bold text-[#ededed]">Active Hires</h2>
                    <Badge variant="outline" className="border-purple-500/30 text-purple-400 text-xs">
                      EXPENSES
                    </Badge>
                  </div>
                  
                  <div className="space-y-4">
                    {/* Show hired agents - for now showing placeholder */}
                    <EmptyMyHires />
                    
                    {/* Note: Real implementation would filter allAgentIds by isHired status */}
                  </div>
                </div>

                {/* My Deployments (Income) */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Bot className="w-5 h-5 text-cyan-400" />
                      <h2 className="text-lg font-bold text-[#ededed]">My Deployments</h2>
                      <Badge variant="outline" className="border-cyan-500/30 text-cyan-400 text-xs">
                        INCOME
                      </Badge>
                    </div>
                    <Link href="/create">
                      <Button variant="outline" size="sm" className="border-[#00FF41]/30 text-[#00FF41]">
                        <Sparkles className="w-3 h-3 mr-1" />
                        New
                      </Button>
                    </Link>
                  </div>

                  {/* Earnings Stats */}
                  <Card className="bg-gradient-to-r from-cyan-500/10 to-purple-500/10 border-cyan-500/20 p-4 mb-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[#888888] text-xs">TOTAL EARNINGS</p>
                        <p className="text-2xl font-mono text-[#ededed]">0.000 <span className="text-[#888888] text-sm">MON</span></p>
                      </div>
                      <div className="flex items-center gap-1 text-[#00FF41]">
                        <TrendingUp className="w-4 h-4" />
                        <span className="text-sm font-mono">+0%</span>
                      </div>
                    </div>
                  </Card>

                  <div className="space-y-3">
                    {myAgentIds && myAgentIds.length > 0 ? (
                      myAgentIds.map((agentId) => (
                        <MyDeploymentCard key={agentId.toString()} agentId={agentId} />
                      ))
                    ) : (
                      <EmptyMyDeployments />
                    )}
                  </div>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* x402 Stream Initialization Dialog */}
      <Dialog open={!!selectedAgentId} onOpenChange={() => setSelectedAgentId(null)}>
        <DialogContent className="bg-[#111111] border-[#333333] text-[#ededed]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-[#00FF41]" />
              Initialize x402 Stream
            </DialogTitle>
          </DialogHeader>
          
          {/* x402 Protocol Badge */}
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline" className="border-cyan-500/30 text-cyan-400 text-xs">
              x402 PROTOCOL
            </Badge>
            <span className="text-[#888888] text-xs">Agent #{selectedAgentId?.toString()}</span>
          </div>
          
          <div className="space-y-4">
            {/* Balance Warning */}
            {balance && parseFloat(formatEther(balance.value)) < parseFloat(depositAmount) && (
              <Card className="bg-[#FF4B2B]/10 border-[#FF4B2B]/30 p-3">
                <div className="flex items-center gap-2 text-[#FF4B2B] text-sm">
                  <AlertCircle className="w-4 h-4" />
                  Insufficient balance! You need at least {depositAmount} MON.
                </div>
              </Card>
            )}

            <div className="p-4 bg-[#0a0a0a] rounded-lg border border-[#333333]">
              <div className="flex justify-between mb-2">
                <span className="text-[#888888]">Your Balance</span>
                <span className="text-[#ededed] font-mono">
                  {balance ? parseFloat(formatEther(balance.value)).toFixed(4) : "0.0000"} MON
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#888888]">Stream Funding</span>
                <span className="text-[#ededed] font-mono">Min 1hr rate required</span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-[#888888]">Stream Funding Amount (MON)</label>
              <Input
                type="number"
                step="0.001"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                className="bg-[#0a0a0a] border-[#333333] text-[#ededed] font-mono"
                placeholder="0.01"
              />
              <p className="text-xs text-[#555555]">
                Funds will be streamed to the agent per-second. Unused balance is refundable.
              </p>
            </div>

            {hireError && (
              <Card className="bg-[#FF4B2B]/10 border-[#FF4B2B]/30 p-3">
                <div className="text-[#FF4B2B] text-sm font-mono">
                  Error: {hireError.message.slice(0, 100)}...
                </div>
              </Card>
            )}

            <Button
              onClick={handleConfirmHire}
              disabled={
                (selectedAgentId && isAgentHiring(selectedAgentId)) || 
                !isConnected || 
                (balance && parseFloat(formatEther(balance.value)) < parseFloat(depositAmount))
              }
              className="w-full bg-[#00FF41] text-[#0a0a0a] hover:bg-[#00FF41]/90 font-mono font-bold disabled:opacity-50 shadow-[0_0_20px_rgba(0,255,65,0.3)]"
            >
              {selectedAgentId && isAgentHiring(selectedAgentId) ? (
                <span className="flex items-center gap-2">
                  <span className="animate-spin">⟳</span>
                  {isHireConfirming ? "CONFIRMING ON-CHAIN..." : "INITIALIZING STREAM..."}
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  UNLOCK ACCESS & START STREAM
                </span>
              )}
            </Button>

            <p className="text-xs text-[#555555] text-center">
              x402 Protocol • Stream payments • Monad Testnet
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================
// FILTERED AGENT CARD (with search/category filter logic)
// ============================================

function FilteredAgentCard({
  agentId,
  searchQuery,
  categoryFilter,
  onHire,
  onTerminate,
  isHiring,
  isStopping,
  address,
  currentUserAddress,
}: {
  agentId: bigint;
  searchQuery: string;
  categoryFilter: CategoryFilter;
  onHire: (agentId: bigint) => void;
  onTerminate: (agentId: bigint) => void;
  isHiring: boolean;
  isStopping: boolean;
  address?: `0x${string}`;
  currentUserAddress?: `0x${string}`;
}) {
  const { agent, isHired, isLoading } = useAgentData(agentId);
  
  // Parse metadata for filtering
  const metadata = agent ? parseAgentMetadata(agent.metadataURI) : null;
  
  // Get stream data if hired
  const streamId = address ? calculateStreamId(address, agentId) : undefined;
  const { data: streamData } = useStream(streamId);

  // Check if matches filters
  const matchesSearch = !searchQuery || (
    metadata && (
      metadata.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      metadata.description.toLowerCase().includes(searchQuery.toLowerCase())
    )
  );

  const matchesCategory = categoryFilter === "all" || (
    metadata && metadata.category === categoryFilter
  );

  // Don't render if doesn't match filters
  if (!isLoading && agent && metadata && (!matchesSearch || !matchesCategory)) {
    return null;
  }

  if (isLoading || !agent) {
    return <AgentCardSkeleton />;
  }

  const isOwner = currentUserAddress?.toLowerCase() === agent.owner.toLowerCase();

  return (
    <AgentCard
      agent={agent}
      isHired={isHired}
      streamStartTime={streamData?.startTime}
      depositBalance={streamData?.depositBalance}
      onHire={() => onHire(agentId)}
      onTerminate={() => onTerminate(agentId)}
      isLoading={isHiring || isStopping}
      isOwner={isOwner}
    />
  );
}

// ============================================
// MY DEPLOYMENT CARD
// ============================================

function MyDeploymentCard({ agentId }: { agentId: bigint }) {
  const { agent, isLoading } = useAgentData(agentId);

  if (isLoading || !agent) {
    return <AgentCardCompactSkeleton />;
  }

  return <AgentCardCompact agent={agent} isOwner />;
}
