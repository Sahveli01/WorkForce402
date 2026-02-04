"use client";

import { motion } from "framer-motion";
import { Bot, Zap, Clock, DollarSign, Loader2, ShieldCheck, User, Terminal } from "lucide-react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SalaryRate, SalaryTickerCompact } from "./SalaryTicker";
import { formatEther } from "viem";
import { parseAgentMetadata, getCategoryInfo, formatAgentName } from "@/lib/metadata";
import type { Agent, AgentMetadata } from "@/lib/blockchain/contracts";

interface AgentCardProps {
  agent: Agent;
  isHired?: boolean;
  streamStartTime?: bigint;
  depositBalance?: bigint;
  onHire?: () => void;
  onTerminate?: () => void;
  isLoading?: boolean;
  isOwner?: boolean;
  showVerifiedBadge?: boolean;
}

export const AgentCard = ({
  agent,
  isHired = false,
  streamStartTime,
  depositBalance,
  onHire,
  onTerminate,
  isLoading = false,
  isOwner = false,
  showVerifiedBadge = true,
}: AgentCardProps) => {
  const router = useRouter();
  
  // Parse metadata from URI
  const metadata = parseAgentMetadata(agent.metadataURI);
  const categoryInfo = getCategoryInfo(metadata.category);
  const displayName = formatAgentName(metadata, agent.id);

  // Navigate to agent terminal
  const handleOpenTerminal = () => {
    router.push(`/agent/${agent.id.toString()}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="relative overflow-hidden bg-[#111111] border-[#333333] hover:border-[#00FF41]/50 transition-colors group">
        {/* Corner cut effect */}
        <div className="absolute top-0 right-0 w-8 h-8 bg-[#0a0a0a]" 
             style={{ clipPath: "polygon(100% 0, 0 0, 100% 100%)" }} />
        
        {/* Top badges row */}
        <div className="absolute top-2 left-2 right-8 flex items-center gap-2 flex-wrap">
          {/* Active/Hired status */}
          {isHired && (
            <Badge className="bg-[#00FF41]/20 text-[#00FF41] border-[#00FF41]/30 animate-pulse">
              <Zap className="w-3 h-3 mr-1" />
              ACTIVE
            </Badge>
          )}
          
          {/* Owner badge */}
          {isOwner && (
            <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
              <User className="w-3 h-3 mr-1" />
              YOURS
            </Badge>
          )}

          {/* Verified badge */}
          {showVerifiedBadge && (
            <Badge variant="outline" className="border-[#00FF41]/20 text-[#00FF41]/60 text-[10px]">
              <ShieldCheck className="w-3 h-3 mr-1" />
              x402 VERIFIED
            </Badge>
          )}
        </div>

        <div className="p-5 pt-10">
          {/* Agent Avatar & Info */}
          <div className="flex items-start gap-4 mb-4">
            <div className="relative">
              <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-[#00FF41]/20 to-[#00FF41]/5 flex items-center justify-center border border-[#00FF41]/20 group-hover:border-[#00FF41]/40 transition-colors text-3xl">
                {metadata.avatar && metadata.avatar.length <= 2 ? (
                  <span>{metadata.avatar}</span>
                ) : (
                  <Bot className="w-8 h-8 text-[#00FF41]" />
                )}
              </div>
              {/* Online indicator */}
              {agent.active && (
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-[#00FF41] rounded-full border-2 border-[#111111] animate-pulse" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-[#ededed] truncate text-lg">
                {displayName}
              </h3>
              <p className="text-[#888888] text-sm line-clamp-2 min-h-[2.5rem]">
                {metadata.description}
              </p>
              <Badge 
                variant="outline" 
                className={`mt-2 text-xs ${categoryInfo.color} ${categoryInfo.bgColor} ${categoryInfo.borderColor}`}
              >
                {categoryInfo.label}
              </Badge>
            </div>
          </div>

          {/* Skills */}
          {metadata.skills && metadata.skills.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-4">
              {metadata.skills.slice(0, 3).map((skill) => (
                <span 
                  key={skill}
                  className="text-xs px-2 py-1 bg-[#1a1a1a] text-[#888888] rounded"
                >
                  {skill}
                </span>
              ))}
              {metadata.skills.length > 3 && (
                <span className="text-xs px-2 py-1 text-[#555555]">
                  +{metadata.skills.length - 3} more
                </span>
              )}
            </div>
          )}

          {/* Salary Info */}
          <div className="space-y-2 mb-4 p-3 bg-[#0a0a0a] rounded-lg border border-[#1a1a1a]">
            <div className="flex items-center justify-between">
              <span className="text-[#888888] text-sm flex items-center gap-1">
                <DollarSign className="w-3 h-3" />
                Rate
              </span>
              <SalaryRate salaryPerSecond={agent.salaryPerSecond} showPerHour />
            </div>
            
            {isHired && streamStartTime && (
              <div className="flex items-center justify-between pt-2 border-t border-[#1a1a1a]">
                <span className="text-[#888888] text-sm flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Earned
                </span>
                <SalaryTickerCompact
                  salaryPerSecond={agent.salaryPerSecond}
                  startTime={streamStartTime}
                  depositBalance={depositBalance}
                />
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="space-y-2">
            {/* Primary Action: Open Terminal */}
            <Button
              onClick={handleOpenTerminal}
              variant="outline"
              className="w-full border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 hover:border-cyan-500 font-mono"
            >
              <Terminal className="w-4 h-4 mr-2" />
              OPEN TERMINAL
            </Button>

            {/* Secondary Action: Hire or Terminate */}
            {isHired ? (
              <Button
                onClick={onTerminate}
                disabled={isLoading}
                className="w-full bg-[#FF4B2B]/10 border border-[#FF4B2B]/30 text-[#FF4B2B] hover:bg-[#FF4B2B]/20 hover:border-[#FF4B2B] font-mono text-sm"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Zap className="w-4 h-4 mr-2" />
                )}
                TERMINATE
              </Button>
            ) : (
              <Button
                onClick={onHire}
                disabled={isLoading || !agent.active}
                className="w-full bg-[#00FF41] text-[#0a0a0a] hover:bg-[#00FF41]/90 font-mono font-bold neon-border"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Zap className="w-4 h-4 mr-2" />
                )}
                {agent.active ? "HIRE AGENT" : "UNAVAILABLE"}
              </Button>
            )}
          </div>
        </div>

        {/* Glow effect on hover */}
        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          <div className="absolute inset-0 bg-gradient-to-r from-[#00FF41]/5 via-transparent to-transparent" />
        </div>
      </Card>
    </motion.div>
  );
};

// Compact card for "My Deployments" section
export const AgentCardCompact = ({
  agent,
  isOwner = false,
}: {
  agent: Agent;
  isOwner?: boolean;
}) => {
  const metadata = parseAgentMetadata(agent.metadataURI);
  const categoryInfo = getCategoryInfo(metadata.category);
  const displayName = formatAgentName(metadata, agent.id);

  return (
    <Card className="bg-[#111111] border-[#333333] p-4 hover:border-[#00FF41]/30 transition-colors">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-[#00FF41]/20 to-[#00FF41]/5 flex items-center justify-center border border-[#00FF41]/20 text-2xl shrink-0">
          {metadata.avatar && metadata.avatar.length <= 2 ? (
            <span>{metadata.avatar}</span>
          ) : (
            <Bot className="w-6 h-6 text-[#00FF41]" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="font-medium text-[#ededed] truncate">{displayName}</h4>
            {agent.active && (
              <div className="w-2 h-2 bg-[#00FF41] rounded-full animate-pulse shrink-0" />
            )}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <Badge 
              variant="outline" 
              className={`text-[10px] ${categoryInfo.color} ${categoryInfo.bgColor} ${categoryInfo.borderColor}`}
            >
              {categoryInfo.label}
            </Badge>
            <span className="text-[#888888] text-xs font-mono">
              <SalaryRate salaryPerSecond={agent.salaryPerSecond} showPerHour />
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
};

// Skeleton loader for AgentCard
export const AgentCardSkeleton = () => {
  return (
    <Card className="bg-[#111111] border-[#333333] p-5">
      <div className="flex items-start gap-4 mb-4">
        <div className="w-16 h-16 rounded-lg bg-[#1a1a1a] animate-pulse" />
        <div className="flex-1 space-y-2">
          <div className="h-5 w-32 bg-[#1a1a1a] rounded animate-pulse" />
          <div className="h-4 w-full bg-[#1a1a1a] rounded animate-pulse" />
          <div className="h-4 w-20 bg-[#1a1a1a] rounded animate-pulse" />
        </div>
      </div>
      <div className="space-y-2 mb-4">
        <div className="h-4 w-full bg-[#1a1a1a] rounded animate-pulse" />
      </div>
      <div className="h-10 w-full bg-[#1a1a1a] rounded animate-pulse" />
    </Card>
  );
};

// Compact skeleton
export const AgentCardCompactSkeleton = () => {
  return (
    <Card className="bg-[#111111] border-[#333333] p-4">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-lg bg-[#1a1a1a] animate-pulse shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-24 bg-[#1a1a1a] rounded animate-pulse" />
          <div className="h-3 w-32 bg-[#1a1a1a] rounded animate-pulse" />
        </div>
      </div>
    </Card>
  );
};
