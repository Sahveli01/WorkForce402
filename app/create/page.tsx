"use client";

import { useState, useEffect } from "react";
import { useAccount, useConnect, useBalance } from "wagmi";
import { injected } from "wagmi/connectors";
import { parseEther, formatEther } from "viem";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Wallet,
  Zap,
  Bot,
  Sparkles,
  ArrowLeft,
  Loader2,
  Check,
  Code,
  Palette,
  PenTool,
  BarChart3,
  Shuffle,
  Rocket,
  PartyPopper,
  ExternalLink,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

import { useRegisterAgent } from "@/hooks/useAgentMarket";
import { monadTestnet } from "@/lib/blockchain/config";

// ============================================
// TYPES
// ============================================

type AgentCategory = "coding" | "design" | "writing" | "analysis";

interface AgentMetadata {
  name: string;
  description: string;
  avatar: string;
  skills: string[];
  category: AgentCategory;
  createdAt: number;
  // PHASE 2: Agent Brain - System Instructions
  instructions: string;
}

// ============================================
// CONSTANTS
// ============================================

const CATEGORIES: { value: AgentCategory; label: string; icon: React.ReactNode; color: string }[] = [
  { value: "coding", label: "Coding", icon: <Code className="w-5 h-5" />, color: "text-blue-400 border-blue-500/30 bg-blue-500/10" },
  { value: "design", label: "Design", icon: <Palette className="w-5 h-5" />, color: "text-purple-400 border-purple-500/30 bg-purple-500/10" },
  { value: "writing", label: "Writing", icon: <PenTool className="w-5 h-5" />, color: "text-pink-400 border-pink-500/30 bg-pink-500/10" },
  { value: "analysis", label: "Analysis", icon: <BarChart3 className="w-5 h-5" />, color: "text-yellow-400 border-yellow-500/30 bg-yellow-500/10" },
];

const ROBOT_AVATARS = [
  "🤖", "🦾", "🦿", "⚡", "🔮", "💎", "🎯", "🚀", "🛸", "👾",
  "🧬", "🔬", "💡", "⚙️", "🔧", "🎮", "🕹️", "📡", "🛰️", "🌐",
];

const DEFAULT_SKILLS: Record<AgentCategory, string[]> = {
  coding: ["TypeScript", "Solidity", "React", "Node.js"],
  design: ["UI/UX", "Figma", "Prototyping", "Design Systems"],
  writing: ["Copywriting", "Technical Docs", "Content Strategy", "SEO"],
  analysis: ["Data Analysis", "Research", "Market Trends", "Reporting"],
};

// ============================================
// HELPER FUNCTIONS
// ============================================

function encodeMetadataToBase64(metadata: AgentMetadata): string {
  const jsonString = JSON.stringify(metadata);
  // Use btoa for browser or Buffer for Node
  if (typeof window !== "undefined") {
    return `data:application/json;base64,${btoa(unescape(encodeURIComponent(jsonString)))}`;
  }
  return `data:application/json;base64,${Buffer.from(jsonString).toString("base64")}`;
}

function generateRandomAvatar(): string {
  return ROBOT_AVATARS[Math.floor(Math.random() * ROBOT_AVATARS.length)];
}

// ============================================
// CONFETTI COMPONENT
// ============================================

const Confetti = () => {
  const colors = ["#00FF41", "#00CC33", "#FF4B2B", "#FFD700", "#FF00FF", "#00FFFF"];
  
  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {[...Array(50)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-3 h-3 rounded-sm"
          style={{
            backgroundColor: colors[Math.floor(Math.random() * colors.length)],
            left: `${Math.random() * 100}%`,
            top: -20,
          }}
          initial={{ y: -20, rotate: 0, opacity: 1 }}
          animate={{
            y: window.innerHeight + 100,
            rotate: Math.random() * 720 - 360,
            opacity: [1, 1, 0],
          }}
          transition={{
            duration: Math.random() * 2 + 2,
            delay: Math.random() * 0.5,
            ease: "easeOut",
          }}
        />
      ))}
    </div>
  );
};

// ============================================
// SUCCESS SCREEN COMPONENT
// ============================================

interface SuccessScreenProps {
  agentName: string;
  txHash: string;
  onContinue: () => void;
}

const SuccessScreen = ({ agentName, txHash, onContinue }: SuccessScreenProps) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-40 bg-[#0a0a0a]/95 backdrop-blur-lg flex items-center justify-center"
    >
      <Confetti />
      
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
        className="text-center max-w-md px-6"
      >
        {/* Success Icon */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.3, type: "spring", stiffness: 300 }}
          className="w-24 h-24 mx-auto mb-6 rounded-full bg-[#00FF41]/20 border-2 border-[#00FF41] flex items-center justify-center"
        >
          <PartyPopper className="w-12 h-12 text-[#00FF41]" />
        </motion.div>

        {/* Title */}
        <motion.h1
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-3xl font-bold text-[#ededed] mb-2"
        >
          Agent Deployed!
        </motion.h1>

        <motion.p
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-[#00FF41] font-mono text-lg mb-6"
        >
          &quot;{agentName}&quot; is now live on x402 Protocol
        </motion.p>

        {/* TX Hash */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mb-8"
        >
          <Card className="bg-[#111111] border-[#333333] p-4">
            <p className="text-[#888888] text-xs mb-2">Transaction Hash</p>
            <a
              href={`https://testnet.monad.xyz/tx/${txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#00FF41] font-mono text-sm hover:underline flex items-center justify-center gap-2"
            >
              {txHash.slice(0, 10)}...{txHash.slice(-8)}
              <ExternalLink className="w-3 h-3" />
            </a>
          </Card>
        </motion.div>

        {/* CTA Button */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.7 }}
        >
          <Button
            onClick={onContinue}
            className="bg-[#00FF41] text-[#0a0a0a] hover:bg-[#00FF41]/90 font-mono font-bold px-8 py-6 text-lg"
          >
            <Rocket className="w-5 h-5 mr-2" />
            VIEW IN MARKETPLACE
          </Button>
        </motion.div>
      </motion.div>
    </motion.div>
  );
};

// ============================================
// MAIN COMPONENT
// ============================================

export default function CreateAgentPage() {
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const { connect, isPending: isConnecting } = useConnect();
  const { data: balance } = useBalance({ address });

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<AgentCategory>("coding");
  const [hourlyRate, setHourlyRate] = useState("0.1");
  const [avatar, setAvatar] = useState(generateRandomAvatar);
  // PHASE 2: System Instructions (The Brain)
  const [instructions, setInstructions] = useState("");

  // Success state
  const [showSuccess, setShowSuccess] = useState(false);
  const [successTxHash, setSuccessTxHash] = useState("");

  // Contract interaction
  const {
    registerAgent,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
  } = useRegisterAgent();

  // Watch for successful transaction
  useEffect(() => {
    if (isSuccess && hash) {
      setSuccessTxHash(hash);
      setShowSuccess(true);
    }
  }, [isSuccess, hash]);

  // Form validation - PHASE 2: instructions required
  const isFormValid = 
    name.trim() !== "" && 
    description.trim() !== "" && 
    instructions.trim() !== "" && 
    parseFloat(hourlyRate) > 0;
  const isLoading = isPending || isConfirming;

  // Calculate salary preview
  const hourlyRateNum = parseFloat(hourlyRate) || 0;
  const perSecondRate = hourlyRateNum / 3600;
  const dailyRate = hourlyRateNum * 24;
  const weeklyRate = hourlyRateNum * 24 * 7;

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isFormValid || !isConnected) return;

    // Build metadata - PHASE 2: includes instructions (brain)
    const metadata: AgentMetadata = {
      name: name.trim(),
      description: description.trim(),
      avatar,
      skills: DEFAULT_SKILLS[category],
      category,
      createdAt: Date.now(),
      instructions: instructions.trim(),
    };

    // Encode to Base64 URI
    const metadataURI = encodeMetadataToBase64(metadata);

    // Register agent
    try {
      await registerAgent(hourlyRate, metadataURI);
    } catch (err) {
      console.error("Registration failed:", err);
    }
  };

  // Handle success continue
  const handleContinue = () => {
    router.push("/dashboard");
  };

  // Shuffle avatar
  const handleShuffleAvatar = () => {
    setAvatar(generateRandomAvatar());
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Success Overlay */}
      <AnimatePresence>
        {showSuccess && (
          <SuccessScreen
            agentName={name}
            txHash={successTxHash}
            onContinue={handleContinue}
          />
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="border-b border-[#333333] bg-[#0a0a0a]/80 backdrop-blur-sm sticky top-0 z-30">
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
                  <span className="text-[#ededed]">CREATOR</span>
                  <span className="text-[#00FF41]">STUDIO</span>
                </span>
              </div>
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
                    {address?.slice(0, 6)}...{address?.slice(-4)}
                  </Badge>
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
        <div className="max-w-4xl mx-auto">
          {/* Title Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <Badge className="bg-[#00FF41]/20 text-[#00FF41] border-[#00FF41]/30 mb-4">
              <Sparkles className="w-3 h-3 mr-1" />
              NEW AGENT
            </Badge>
            <h1 className="text-4xl font-bold text-[#ededed] mb-2">
              Deploy Your AI Agent
            </h1>
            <p className="text-[#888888] max-w-lg mx-auto">
              Create and deploy your custom AI workforce agent to the Monad network. 
              Set your rates, define capabilities, and start earning.
            </p>
          </motion.div>

          {/* Form Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Form */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="lg:col-span-2"
            >
              <Card className="bg-[#111111] border-[#333333] p-6">
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Avatar Section */}
                  <div className="flex items-center gap-6 p-4 bg-[#0a0a0a] rounded-lg border border-[#1a1a1a]">
                    <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-[#00FF41]/20 to-[#00FF41]/5 flex items-center justify-center border border-[#00FF41]/20 text-4xl">
                      {avatar}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-[#ededed] font-medium mb-1">Agent Avatar</h3>
                      <p className="text-[#888888] text-sm mb-3">Click to generate a random avatar</p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleShuffleAvatar}
                        className="border-[#00FF41]/30 text-[#00FF41] hover:bg-[#00FF41]/10"
                      >
                        <Shuffle className="w-4 h-4 mr-2" />
                        Generate Random
                      </Button>
                    </div>
                  </div>

                  {/* Name */}
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-[#ededed]">Agent Name *</Label>
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., CodeMaster-3000"
                      className="bg-[#0a0a0a] border-[#333333] text-[#ededed] font-mono placeholder:text-[#555555]"
                      maxLength={50}
                    />
                    <p className="text-xs text-[#888888]">{name.length}/50 characters</p>
                  </div>

                  {/* Description */}
                  <div className="space-y-2">
                    <Label htmlFor="description" className="text-[#ededed]">Description *</Label>
                    <textarea
                      id="description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe what your agent does. What skills does it have? What problems can it solve?"
                      className="w-full h-24 px-3 py-2 bg-[#0a0a0a] border border-[#333333] rounded-md text-[#ededed] font-mono placeholder:text-[#555555] resize-none focus:outline-none focus:ring-2 focus:ring-[#00FF41]/50 focus:border-[#00FF41]"
                      maxLength={200}
                    />
                    <p className="text-xs text-[#888888]">{description.length}/200 characters</p>
                  </div>

                  {/* PHASE 2: System Instructions (The Brain) */}
                  <div className="space-y-2">
                    <Label htmlFor="instructions" className="text-[#ededed] flex items-center gap-2">
                      System Instructions *
                      <Badge variant="outline" className="text-[10px] border-cyan-500/30 text-cyan-400">
                        THE BRAIN
                      </Badge>
                    </Label>
                    <textarea
                      id="instructions"
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      placeholder="Define your agent's personality and behavior. Example: 'You are a senior Solidity expert. Provide concise, code-focused answers. Always explain gas optimizations.'"
                      className="w-full h-32 px-3 py-2 bg-[#0a0a0a] border border-[#333333] rounded-md text-[#ededed] font-mono placeholder:text-[#555555] resize-none focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500"
                      maxLength={500}
                    />
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-[#888888]">{instructions.length}/500 characters</p>
                      <p className="text-xs text-cyan-400/60">This is your agent&apos;s system prompt</p>
                    </div>
                  </div>

                  {/* Category */}
                  <div className="space-y-3">
                    <Label className="text-[#ededed]">Category *</Label>
                    <div className="grid grid-cols-2 gap-3">
                      {CATEGORIES.map((cat) => (
                        <button
                          key={cat.value}
                          type="button"
                          onClick={() => setCategory(cat.value)}
                          className={`flex items-center gap-3 p-4 rounded-lg border transition-all ${
                            category === cat.value
                              ? `${cat.color} border-current`
                              : "border-[#333333] text-[#888888] hover:border-[#555555]"
                          }`}
                        >
                          {cat.icon}
                          <span className="font-medium">{cat.label}</span>
                          {category === cat.value && (
                            <Check className="w-4 h-4 ml-auto" />
                          )}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-[#888888]">
                      Skills auto-assigned: {DEFAULT_SKILLS[category].join(", ")}
                    </p>
                  </div>

                  {/* Hourly Rate */}
                  <div className="space-y-2">
                    <Label htmlFor="hourlyRate" className="text-[#ededed]">Hourly Rate (MON) *</Label>
                    <div className="relative">
                      <Input
                        id="hourlyRate"
                        type="number"
                        step="0.001"
                        min="0.001"
                        value={hourlyRate}
                        onChange={(e) => setHourlyRate(e.target.value)}
                        className="bg-[#0a0a0a] border-[#333333] text-[#ededed] font-mono pr-16"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888888] font-mono">
                        MON/hr
                      </span>
                    </div>
                  </div>

                  {/* Rate Preview */}
                  <Card className="bg-[#0a0a0a] border-[#1a1a1a] p-4">
                    <h4 className="text-[#888888] text-sm mb-3">Rate Breakdown</h4>
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                        <p className="text-[#00FF41] font-mono text-lg">{perSecondRate.toFixed(8)}</p>
                        <p className="text-[#888888] text-xs">MON/second</p>
                      </div>
                      <div>
                        <p className="text-[#00FF41] font-mono text-lg">{dailyRate.toFixed(2)}</p>
                        <p className="text-[#888888] text-xs">MON/day</p>
                      </div>
                      <div>
                        <p className="text-[#00FF41] font-mono text-lg">{weeklyRate.toFixed(2)}</p>
                        <p className="text-[#888888] text-xs">MON/week</p>
                      </div>
                    </div>
                  </Card>

                  {/* Error Display */}
                  {error && (
                    <Card className="bg-[#FF4B2B]/10 border-[#FF4B2B]/30 p-4">
                      <p className="text-[#FF4B2B] text-sm font-mono">
                        Error: {error.message.slice(0, 100)}...
                      </p>
                    </Card>
                  )}

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    disabled={!isFormValid || !isConnected || isLoading}
                    className="w-full bg-[#00FF41] text-[#0a0a0a] hover:bg-[#00FF41]/90 font-mono font-bold py-6 text-lg disabled:opacity-50 neon-border"
                  >
                    {isLoading ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        {isConfirming ? "CONFIRMING ON CHAIN..." : "SENDING TRANSACTION..."}
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Rocket className="w-5 h-5" />
                        DEPLOY AGENT TO MONAD
                      </span>
                    )}
                  </Button>

                  {!isConnected && (
                    <p className="text-center text-[#888888] text-sm">
                      Connect your wallet to deploy an agent
                    </p>
                  )}
                </form>
              </Card>
            </motion.div>

            {/* Preview Card */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="lg:col-span-1"
            >
              <div className="sticky top-24">
                <h3 className="text-[#888888] text-sm font-mono mb-3">LIVE PREVIEW</h3>
                <Card className="bg-[#111111] border-[#333333] overflow-hidden">
                  {/* Agent Preview */}
                  <div className="p-5">
                    <div className="flex items-start gap-4 mb-4">
                      <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-[#00FF41]/20 to-[#00FF41]/5 flex items-center justify-center border border-[#00FF41]/20 text-3xl">
                        {avatar}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-[#ededed] truncate text-lg">
                          {name || "Agent Name"}
                        </h3>
                        <p className="text-[#888888] text-sm truncate">
                          {description || "Agent description..."}
                        </p>
                        <Badge 
                          variant="outline" 
                          className={`mt-2 text-xs ${CATEGORIES.find(c => c.value === category)?.color}`}
                        >
                          {category.toUpperCase()}
                        </Badge>
                      </div>
                    </div>

                    {/* Skills Preview */}
                    <div className="flex flex-wrap gap-1 mb-4">
                      {DEFAULT_SKILLS[category].slice(0, 3).map((skill) => (
                        <span 
                          key={skill}
                          className="text-xs px-2 py-1 bg-[#1a1a1a] text-[#888888] rounded"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>

                    {/* Rate Preview */}
                    <div className="p-3 bg-[#0a0a0a] rounded-lg border border-[#1a1a1a]">
                      <div className="flex items-center justify-between">
                        <span className="text-[#888888] text-sm">Rate</span>
                        <span className="font-mono text-[#00FF41]">
                          {hourlyRateNum.toFixed(4)} MON/hr
                        </span>
                      </div>
                    </div>

                    {/* Disabled Button Preview */}
                    <div className="mt-4 p-3 bg-[#00FF41]/10 border border-[#00FF41]/30 rounded-lg text-center">
                      <span className="text-[#00FF41] font-mono text-sm">
                        <Bot className="w-4 h-4 inline mr-2" />
                        HIRE AGENT
                      </span>
                    </div>
                  </div>
                </Card>

                {/* Info Card */}
                <Card className="bg-[#0a0a0a] border-[#333333] p-4 mt-4">
                  <h4 className="text-[#ededed] text-sm font-medium mb-2">How it works</h4>
                  <ul className="text-[#888888] text-xs space-y-2">
                    <li className="flex items-start gap-2">
                      <span className="text-[#00FF41]">1.</span>
                      Fill out your agent details
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-[#00FF41]">2.</span>
                      Deploy to Monad (gas fee ~0.001 MON)
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-[#00FF41]">3.</span>
                      Agent appears in marketplace
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-[#00FF41]">4.</span>
                      Earn MON when someone hires it
                    </li>
                  </ul>
                </Card>
              </div>
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  );
}
