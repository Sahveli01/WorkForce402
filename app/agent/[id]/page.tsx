"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAccount, useBalance, useConnect, useDisconnect } from "wagmi";
import { injected } from "wagmi/connectors";
import { formatEther, parseEther } from "viem";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  ArrowLeft,
  Wallet,
  Zap,
  Bot,
  Activity,
  Clock,
  DollarSign,
  Shield,
  AlertCircle,
  Loader2,
  ExternalLink,
  TrendingUp,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import { ChatInterface } from "@/components/dashboard/ChatInterface";
import { SalaryTicker, SalaryRate } from "@/components/dashboard/SalaryTicker";

import { useAgent } from "@/hooks/useAgentMarket";
import { useHireAgent, useStopStream, useIsAgentHired, useStream, calculateStreamId } from "@/hooks/useStreamControl";
import { parseAgentMetadata, getCategoryInfo } from "@/lib/metadata";
import { MONAD_TESTNET_ADDRESSES } from "@/lib/blockchain/contracts";

// ============================================
// AGENT CONTROL PANEL
// ============================================

interface AgentControlPanelProps {
  agent: {
    id: bigint;
    owner: `0x${string}`;
    salaryPerSecond: bigint;
    metadataURI: string;
    active: boolean;
  };
  isHired: boolean;
  streamStartTime?: bigint;
  depositBalance?: bigint;
  onHire: () => void;
  onTerminate: () => void;
  isHiring: boolean;
  isTerminating: boolean;
  isOwner: boolean;
}

function AgentControlPanel({
  agent,
  isHired,
  streamStartTime,
  depositBalance,
  onHire,
  onTerminate,
  isHiring,
  isTerminating,
  isOwner,
}: AgentControlPanelProps) {
  const metadata = parseAgentMetadata(agent.metadataURI);
  const categoryInfo = getCategoryInfo(metadata.category);

  // Calculate time remaining
  const [timeRemaining, setTimeRemaining] = useState<string>("--:--:--");

  useEffect(() => {
    if (!isHired || !streamStartTime || !depositBalance) {
      setTimeRemaining("--:--:--");
      return;
    }

    const interval = setInterval(() => {
      const now = BigInt(Math.floor(Date.now() / 1000));
      const elapsed = now - streamStartTime;
      const spent = elapsed * agent.salaryPerSecond;
      
      if (spent >= depositBalance) {
        setTimeRemaining("00:00:00");
        return;
      }

      const remaining = depositBalance - spent;
      const secondsLeft = Number(remaining / agent.salaryPerSecond);
      
      const hours = Math.floor(secondsLeft / 3600);
      const minutes = Math.floor((secondsLeft % 3600) / 60);
      const seconds = secondsLeft % 60;
      
      setTimeRemaining(
        `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [isHired, streamStartTime, depositBalance, agent.salaryPerSecond]);

  return (
    <Card className="bg-[#111111] border-[#333333] p-6 h-full">
      {/* Agent Header */}
      <div className="flex items-start gap-4 mb-6">
        <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-[#00FF41]/20 to-[#00FF41]/5 flex items-center justify-center border border-[#00FF41]/20 text-4xl">
          {metadata.avatar && metadata.avatar.length <= 2 ? (
            <span>{metadata.avatar}</span>
          ) : (
            <Bot className="w-10 h-10 text-[#00FF41]" />
          )}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold text-[#ededed]">{metadata.name}</h1>
            {agent.active && (
              <div className="w-3 h-3 bg-[#00FF41] rounded-full animate-pulse" />
            )}
          </div>
          <p className="text-[#888888] text-sm mb-2">{metadata.description}</p>
          <div className="flex items-center gap-2">
            <Badge 
              variant="outline" 
              className={`${categoryInfo.color} ${categoryInfo.bgColor} ${categoryInfo.borderColor}`}
            >
              {categoryInfo.label}
            </Badge>
            {isOwner && (
              <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
                YOUR AGENT
              </Badge>
            )}
          </div>
        </div>
      </div>

      <Separator className="bg-[#333333] mb-6" />

      {/* Stream Status */}
      <div className="mb-6">
        <h3 className="text-sm font-mono text-[#888888] mb-3 flex items-center gap-2">
          <Activity className="w-4 h-4" />
          STREAM STATUS
        </h3>
        <Card className={`p-4 ${isHired ? "bg-[#00FF41]/5 border-[#00FF41]/30" : "bg-[#1a1a1a] border-[#333333]"}`}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-[#888888] text-sm">Status</span>
            {isHired ? (
              <Badge className="bg-[#00FF41]/20 text-[#00FF41] border-[#00FF41]/30 animate-pulse">
                <Zap className="w-3 h-3 mr-1" />
                STREAMING
              </Badge>
            ) : (
              <Badge variant="outline" className="border-[#555555] text-[#555555]">
                INACTIVE
              </Badge>
            )}
          </div>
          
          {isHired && streamStartTime && (
            <>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[#888888] text-sm">Time Remaining</span>
                <span className="font-mono text-[#ededed]">{timeRemaining}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#888888] text-sm">Deposit Balance</span>
                <span className="font-mono text-[#ededed]">
                  {depositBalance ? parseFloat(formatEther(depositBalance)).toFixed(4) : "0.0000"} MON
                </span>
              </div>
            </>
          )}
        </Card>
      </div>

      {/* Live Earnings (if hired) */}
      {isHired && streamStartTime && (
        <div className="mb-6">
          <h3 className="text-sm font-mono text-[#888888] mb-3 flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            LIVE EARNINGS
          </h3>
          <Card className="bg-[#0a0a0a] border-[#333333] p-4">
            <div className="text-center">
              <SalaryTicker
                salaryPerSecond={agent.salaryPerSecond}
                startTime={streamStartTime}
                depositBalance={depositBalance}
                className="text-3xl font-bold"
              />
              <p className="text-[#555555] text-xs mt-2 font-mono">Total Earned This Session</p>
            </div>
          </Card>
        </div>
      )}

      {/* Rate Info */}
      <div className="mb-6">
        <h3 className="text-sm font-mono text-[#888888] mb-3 flex items-center gap-2">
          <DollarSign className="w-4 h-4" />
          RATE INFORMATION
        </h3>
        <Card className="bg-[#0a0a0a] border-[#333333] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[#888888] text-sm">Hourly Rate</span>
            <SalaryRate salaryPerSecond={agent.salaryPerSecond} showPerHour />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#888888] text-sm">Per Second</span>
            <SalaryRate salaryPerSecond={agent.salaryPerSecond} showPerHour={false} />
          </div>
          <Separator className="bg-[#333333]" />
          <div className="flex items-center justify-between">
            <span className="text-[#888888] text-sm">Min. Deposit</span>
            <span className="font-mono text-[#ededed] text-sm">
              {parseFloat(formatEther(agent.salaryPerSecond * BigInt(3600))).toFixed(4)} MON
            </span>
          </div>
        </Card>
      </div>

      {/* Skills */}
      {metadata.skills && metadata.skills.length > 0 && (
        <div className="mb-6">
          <h3 className="text-sm font-mono text-[#888888] mb-3">CAPABILITIES</h3>
          <div className="flex flex-wrap gap-2">
            {metadata.skills.map((skill) => (
              <Badge 
                key={skill} 
                variant="outline" 
                className="border-[#333333] text-[#888888] bg-[#1a1a1a]"
              >
                {skill}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="space-y-3">
        {isHired ? (
          <Button
            onClick={onTerminate}
            disabled={isTerminating}
            className="w-full bg-[#FF4B2B]/10 border border-[#FF4B2B]/30 text-[#FF4B2B] hover:bg-[#FF4B2B]/20 hover:border-[#FF4B2B] font-mono"
          >
            {isTerminating ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Zap className="w-4 h-4 mr-2" />
            )}
            TERMINATE CONTRACT
          </Button>
        ) : (
          <Button
            onClick={onHire}
            disabled={isHiring || !agent.active}
            className="w-full bg-[#00FF41] text-[#0a0a0a] hover:bg-[#00FF41]/90 font-mono font-bold py-6 neon-border"
          >
            {isHiring ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Zap className="w-4 h-4 mr-2" />
            )}
            {agent.active ? "HIRE AGENT" : "UNAVAILABLE"}
          </Button>
        )}

        {/* Contract Link */}
        <a
          href={`https://testnet.monad.xyz/address/${MONAD_TESTNET_ADDRESSES.agentRegistry}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 text-[#555555] hover:text-[#888888] text-xs font-mono"
        >
          View on Monad Explorer
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </Card>
  );
}

// ============================================
// MAIN PAGE COMPONENT
// ============================================

export default function AgentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const agentId = BigInt(params.id as string);

  const { address, isConnected } = useAccount();
  const { connect, isPending: isConnecting } = useConnect();
  const { disconnect } = useDisconnect();
  const { data: balance } = useBalance({ address });

  // Fetch agent data
  const { data: agentData, isLoading: isAgentLoading } = useAgent(agentId);
  const { data: isHired } = useIsAgentHired(agentId);

  // Get stream data
  const streamId = address ? calculateStreamId(address, agentId) : undefined;
  const { data: streamData } = useStream(streamId);

  // Hire dialog state
  const [showHireDialog, setShowHireDialog] = useState(false);
  const [depositAmount, setDepositAmount] = useState("0.01");

  // Contract interactions
  const {
    hireAgent,
    isPending: isHirePending,
    isConfirming: isHireConfirming,
    isSuccess: isHireSuccess,
    error: hireError,
  } = useHireAgent();

  const {
    stopStream,
    isPending: isStopPending,
    isConfirming: isStopConfirming,
  } = useStopStream();

  // Close dialog on success
  useEffect(() => {
    if (isHireSuccess) {
      setShowHireDialog(false);
    }
  }, [isHireSuccess]);

  // Build agent object
  const agent = agentData ? {
    id: agentData.id ?? agentId,
    owner: agentData.owner,
    salaryPerSecond: agentData.salaryPerSecond,
    metadataURI: agentData.metadataURI,
    active: agentData.active,
  } : null;

  const metadata = agent ? parseAgentMetadata(agent.metadataURI) : null;
  const isOwner = agent && address ? address.toLowerCase() === agent.owner.toLowerCase() : false;

  const isHiring = isHirePending || isHireConfirming;
  const isTerminating = isStopPending || isStopConfirming;

  const handleHire = () => {
    setShowHireDialog(true);
  };

  const handleConfirmHire = async () => {
    try {
      await hireAgent(agentId, depositAmount);
    } catch (err) {
      console.error("Hire failed:", err);
    }
  };

  const handleTerminate = async () => {
    try {
      await stopStream(agentId);
    } catch (err) {
      console.error("Stop stream failed:", err);
    }
  };

  const formatAddress = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`;

  // Loading state
  if (isAgentLoading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-[#00FF41] animate-spin mx-auto mb-4" />
          <p className="text-[#888888] font-mono">Loading Agent #{params.id}...</p>
        </div>
      </div>
    );
  }

  // Agent not found
  if (!agent) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <Card className="bg-[#111111] border-[#333333] p-12 text-center max-w-md">
          <AlertCircle className="w-16 h-16 text-[#FF4B2B] mx-auto mb-4" />
          <h2 className="text-xl font-bold text-[#ededed] mb-2">Agent Not Found</h2>
          <p className="text-[#888888] mb-6">Agent #{params.id} does not exist or has been deactivated.</p>
          <Link href="/dashboard">
            <Button variant="outline" className="border-[#00FF41]/30 text-[#00FF41]">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Marketplace
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Header */}
      <header className="border-b border-[#333333] bg-[#0a0a0a]/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {/* Back + Logo */}
            <div className="flex items-center gap-4">
              <Link href="/dashboard">
                <Button variant="outline" size="sm" className="border-[#333333] text-[#888888] hover:text-[#ededed]">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back
                </Button>
              </Link>
              <Separator orientation="vertical" className="h-6 bg-[#333333]" />
              <div className="flex items-center gap-2">
                <Zap className="w-6 h-6 text-[#00FF41]" />
                <span className="text-lg font-bold">
                  <span className="text-[#ededed]">AGENT</span>
                  <span className="text-[#00FF41]">TERMINAL</span>
                </span>
              </div>
              <Badge variant="outline" className="border-[#00FF41]/30 text-[#00FF41] font-mono">
                #{agentId.toString()}
              </Badge>
            </div>

            {/* Wallet */}
            <div className="flex items-center gap-4">
              {isConnected ? (
                <>
                  <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-[#111111] rounded-lg border border-[#333333]">
                    <Wallet className="w-4 h-4 text-[#00FF41]" />
                    <span className="font-mono text-[#ededed]">
                      {balance ? parseFloat(formatEther(balance.value)).toFixed(4) : "0.0000"} MON
                    </span>
                  </div>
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
                  Connect Wallet
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-[calc(100vh-12rem)]">
          {/* Left Panel: Agent Control */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-4"
          >
            <AgentControlPanel
              agent={agent}
              isHired={!!isHired}
              streamStartTime={streamData?.startTime}
              depositBalance={streamData?.depositBalance}
              onHire={handleHire}
              onTerminate={handleTerminate}
              isHiring={isHiring}
              isTerminating={isTerminating}
              isOwner={isOwner}
            />
          </motion.div>

          {/* Right Panel: Chat Interface */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-8"
          >
            {metadata && (
              <ChatInterface
                agentMetadata={metadata}
                agentId={agentId}
                isHired={!!isHired}
                onHire={handleHire}
                salaryPerSecond={agent.salaryPerSecond}
                streamStartTime={streamData?.startTime}
                streamId={streamId}
                employerAddress={address}
              />
            )}
          </motion.div>
        </div>
      </main>

      {/* Hire Dialog */}
      <Dialog open={showHireDialog} onOpenChange={setShowHireDialog}>
        <DialogContent className="bg-[#111111] border-[#333333] text-[#ededed]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-[#00FF41]" />
              Hire {metadata?.name}
            </DialogTitle>
          </DialogHeader>
          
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
              <div className="flex justify-between mb-2">
                <span className="text-[#888888]">Agent Rate</span>
                <span className="text-[#ededed] font-mono">
                  {agent ? parseFloat(formatEther(agent.salaryPerSecond * BigInt(3600))).toFixed(4) : "0"} MON/hr
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#888888]">Min. Deposit (1hr)</span>
                <span className="text-[#ededed] font-mono">
                  {agent ? parseFloat(formatEther(agent.salaryPerSecond * BigInt(3600))).toFixed(4) : "0"} MON
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-[#888888]">Deposit Amount (MON)</label>
              <Input
                type="number"
                step="0.001"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                className="bg-[#0a0a0a] border-[#333333] text-[#ededed] font-mono"
                placeholder="0.01"
              />
              <p className="text-xs text-[#555555]">
                This unlocks the x402 Secure Terminal for real-time communication.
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
              disabled={isHiring || !isConnected || (balance && parseFloat(formatEther(balance.value)) < parseFloat(depositAmount))}
              className="w-full bg-[#00FF41] text-[#0a0a0a] hover:bg-[#00FF41]/90 font-mono font-bold disabled:opacity-50 py-6"
            >
              {isHiring ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {isHireConfirming ? "CONFIRMING ON CHAIN..." : "SENDING TX..."}
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Shield className="w-5 h-5" />
                  UNLOCK x402 TERMINAL
                </span>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
