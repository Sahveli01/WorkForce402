"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Send, 
  Lock, 
  Zap, 
  Bot, 
  User,
  Shield,
  Terminal,
  Loader2,
  Sparkles,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatEther } from "viem";
import {
  x402Fetch,
  createStreamProof,
  isPaymentRequired,
  extractPaymentRequirements,
  X402_HEADERS,
  type X402PaymentRequired,
  type X402PaymentProof,
  type X402ChatRequest,
  type X402ChatResponse,
  type X402Response,
} from "@/lib/x402/core";
import type { AgentMetadata } from "@/lib/blockchain/contracts";

// ============================================
// TYPES
// ============================================

interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: Date;
  isTyping?: boolean;
  x402Cost?: string;
}

interface ChatInterfaceProps {
  agentMetadata: AgentMetadata;
  agentId: bigint;
  isHired: boolean;
  onHire: () => void;
  salaryPerSecond: bigint;
  streamStartTime?: bigint;
  streamId?: `0x${string}`;
  employerAddress?: `0x${string}`;
}

// ============================================
// TYPEWRITER HOOK
// ============================================

function useTypewriter(text: string, speed: number = 20) {
  const [displayedText, setDisplayedText] = useState("");
  const [isComplete, setIsComplete] = useState(false);

  useEffect(() => {
    setDisplayedText("");
    setIsComplete(false);
    
    let index = 0;
    const interval = setInterval(() => {
      if (index < text.length) {
        setDisplayedText(text.slice(0, index + 1));
        index++;
      } else {
        setIsComplete(true);
        clearInterval(interval);
      }
    }, speed);

    return () => clearInterval(interval);
  }, [text, speed]);

  return { displayedText, isComplete };
}

// ============================================
// MESSAGE COMPONENT
// ============================================

function MessageBubble({ message, agentAvatar }: { message: Message; agentAvatar: string }) {
  const { displayedText, isComplete } = useTypewriter(
    message.content,
    message.role === "assistant" && message.isTyping !== false ? 12 : 0
  );

  const isUser = message.role === "user";
  const isSystem = message.role === "system";

  if (isSystem) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-center my-4"
      >
        <Badge variant="outline" className="border-[#00FF41]/30 text-[#00FF41] bg-[#00FF41]/5">
          <Shield className="w-3 h-3 mr-1" />
          {message.content}
        </Badge>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""}`}
    >
      {/* Avatar */}
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
        isUser 
          ? "bg-purple-500/20 border border-purple-500/30" 
          : "bg-[#00FF41]/20 border border-[#00FF41]/30"
      }`}>
        {isUser ? (
          <User className="w-4 h-4 text-purple-400" />
        ) : (
          <span className="text-sm">{agentAvatar}</span>
        )}
      </div>

      {/* Message */}
      <div className={`max-w-[80%] ${isUser ? "text-right" : ""}`}>
        <div className={`rounded-lg p-3 ${
          isUser 
            ? "bg-purple-500/10 border border-purple-500/20" 
            : "bg-[#1a1a1a] border border-[#333333]"
        }`}>
          <p className={`text-sm whitespace-pre-wrap font-mono ${
            isUser ? "text-purple-100" : "text-[#ededed]"
          }`}>
            {isUser || message.isTyping === false ? message.content : displayedText}
            {!isUser && !isComplete && message.isTyping !== false && (
              <span className="text-[#00FF41] animate-pulse">▊</span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <p className="text-[10px] text-[#555555] font-mono">
            {message.timestamp.toLocaleTimeString()}
          </p>
          {message.x402Cost && (
            <Badge variant="outline" className="text-[8px] border-[#00FF41]/20 text-[#00FF41]/60 py-0">
              x402: {message.x402Cost} MON
            </Badge>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ============================================
// LOCKED OVERLAY
// ============================================

function LockedOverlay({ onHire }: { onHire: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="absolute inset-0 z-20 flex items-center justify-center"
      style={{
        background: "rgba(10, 10, 10, 0.8)",
        backdropFilter: "blur(8px)",
      }}
    >
      <div className="text-center space-y-6">
        {/* Lock Icon */}
        <motion.div
          animate={{ 
            scale: [1, 1.1, 1],
            rotate: [0, -5, 5, 0],
          }}
          transition={{ 
            duration: 2,
            repeat: Infinity,
            repeatType: "reverse",
          }}
          className="w-24 h-24 mx-auto rounded-full bg-[#FF4B2B]/10 border-2 border-[#FF4B2B]/30 flex items-center justify-center"
        >
          <Lock className="w-12 h-12 text-[#FF4B2B]" />
        </motion.div>

        {/* Title */}
        <div>
          <h3 className="text-xl font-bold text-[#ededed] mb-2">
            HTTP 402 - PAYMENT REQUIRED
          </h3>
          <p className="text-[#FF4B2B] font-mono text-sm">
            x402 PROTOCOL STANDARD
          </p>
        </div>

        {/* Description */}
        <p className="text-[#888888] max-w-xs mx-auto text-sm">
          This resource requires an active payment stream per the x402 protocol specification.
        </p>

        {/* CTA */}
        <Button
          onClick={onHire}
          className="bg-[#00FF41] text-[#0a0a0a] hover:bg-[#00FF41]/90 font-mono font-bold px-8 py-6 text-lg shadow-[0_0_30px_rgba(0,255,65,0.3)] hover:shadow-[0_0_50px_rgba(0,255,65,0.5)]"
        >
          <Zap className="w-5 h-5 mr-2" />
          INITIATE PAYMENT STREAM
        </Button>

        {/* Protocol badge */}
        <div className="flex items-center justify-center gap-2">
          <Badge variant="outline" className="border-cyan-500/20 text-cyan-400/60">
            <CheckCircle className="w-3 h-3 mr-1" />
            RFC Compliant
          </Badge>
          <Badge variant="outline" className="border-[#00FF41]/20 text-[#00FF41]/60">
            <Shield className="w-3 h-3 mr-1" />
            x402 v1.0
          </Badge>
        </div>
      </div>
    </motion.div>
  );
}

// ============================================
// LIVE COST COUNTER
// ============================================

function LiveCostCounter({ 
  salaryPerSecond, 
  messageCount,
  streamStartTime,
  totalApiCost,
}: { 
  salaryPerSecond: bigint;
  messageCount: number;
  streamStartTime?: bigint;
  totalApiCost: string;
}) {
  const [streamCost, setStreamCost] = useState("0.000000");

  useEffect(() => {
    if (!streamStartTime) return;

    const interval = setInterval(() => {
      const now = BigInt(Math.floor(Date.now() / 1000));
      const elapsed = now - streamStartTime;
      const totalCost = elapsed * salaryPerSecond;
      setStreamCost(parseFloat(formatEther(totalCost)).toFixed(6));
    }, 100);

    return () => clearInterval(interval);
  }, [salaryPerSecond, streamStartTime]);

  return (
    <div className="flex items-center gap-3 text-xs font-mono">
      <div className="flex items-center gap-1">
        <div className="w-2 h-2 bg-[#00FF41] rounded-full animate-pulse" />
        <span className="text-[#888888]">STREAM:</span>
        <span className="text-[#00FF41]">{streamCost}</span>
      </div>
      <div className="text-[#333333]">|</div>
      <div className="flex items-center gap-1">
        <span className="text-[#888888]">x402:</span>
        <span className="text-cyan-400">{totalApiCost}</span>
      </div>
      <div className="text-[#333333]">|</div>
      <div className="flex items-center gap-1">
        <Sparkles className="w-3 h-3 text-purple-400" />
        <span className="text-purple-400">{messageCount}</span>
      </div>
    </div>
  );
}

// ============================================
// x402 STATUS INDICATOR
// ============================================

function X402StatusIndicator({ 
  status 
}: { 
  status: "idle" | "requesting" | "402" | "verifying" | "success" | "error" 
}) {
  const statusConfig = {
    idle: { color: "text-[#555555]", text: "IDLE", icon: null },
    requesting: { color: "text-yellow-400", text: "REQUESTING...", icon: <Loader2 className="w-3 h-3 animate-spin" /> },
    "402": { color: "text-[#FF4B2B]", text: "402 RECEIVED", icon: <AlertTriangle className="w-3 h-3" /> },
    verifying: { color: "text-cyan-400", text: "VERIFYING PAYMENT", icon: <Loader2 className="w-3 h-3 animate-spin" /> },
    success: { color: "text-[#00FF41]", text: "200 OK", icon: <CheckCircle className="w-3 h-3" /> },
    error: { color: "text-[#FF4B2B]", text: "ERROR", icon: <AlertTriangle className="w-3 h-3" /> },
  };

  const config = statusConfig[status];

  return (
    <div className={`flex items-center gap-1 text-[10px] font-mono ${config.color}`}>
      {config.icon}
      <span>x402: {config.text}</span>
    </div>
  );
}

// ============================================
// MAIN CHAT INTERFACE
// ============================================

export const ChatInterface = ({
  agentMetadata,
  agentId,
  isHired,
  onHire,
  salaryPerSecond,
  streamStartTime,
  streamId,
  employerAddress,
}: ChatInterfaceProps) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [x402Status, setX402Status] = useState<"idle" | "requesting" | "402" | "verifying" | "success" | "error">("idle");
  const [totalApiCost, setTotalApiCost] = useState("0.000000");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Add welcome message when hired
  useEffect(() => {
    if (isHired && messages.length === 0) {
      const welcomeMessage: Message = {
        id: "system-1",
        role: "system",
        content: "x402 PAYMENT STREAM ACTIVE",
        timestamp: new Date(),
      };
      const introMessage: Message = {
        id: "assistant-intro",
        role: "assistant",
        content: `Connection established via x402 Protocol.\n\nI'm ${agentMetadata.name}, your ${agentMetadata.category} specialist. Your payment stream is now active and I'm ready to assist.\n\nAll requests are authenticated via your active stream - you only pay for actual compute time.`,
        timestamp: new Date(),
        isTyping: false,
      };
      setMessages([welcomeMessage, introMessage]);
    }
  }, [isHired, agentMetadata, messages.length]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Focus input when unlocked
  useEffect(() => {
    if (isHired) {
      inputRef.current?.focus();
    }
  }, [isHired]);

  // Create payment proof for x402 requests
  const createPaymentProof = useCallback((): X402PaymentProof | null => {
    if (!streamId || !employerAddress) return null;
    
    return createStreamProof(
      streamId,
      employerAddress,
      agentId,
      10143 // Monad testnet chain ID
    );
  }, [streamId, employerAddress, agentId]);

  // Handle send message with x402 flow
  const handleSend = useCallback(async () => {
    if (!inputValue.trim() || isThinking || !isHired) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: inputValue.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue("");
    setIsThinking(true);
    setX402Status("requesting");

    try {
      // Build request payload
      const chatRequest: X402ChatRequest = {
        agentId: agentId.toString(),
        messages: [...messages, userMessage].map(m => ({
          role: m.role,
          content: m.content,
        })),
        category: agentMetadata.category,
      };

      // Get payment proof
      const proof = createPaymentProof();

      // Make x402 request
      const response = await x402Fetch("/api/chat", {
        method: "POST",
        body: JSON.stringify(chatRequest),
        paymentProof: proof || undefined,
        onPaymentRequired: async (requirements: X402PaymentRequired) => {
          // This fires if we get a 402
          setX402Status("402");
          console.log("x402: Payment required", requirements);
          
          // Wait a moment to show the 402 status
          await new Promise(resolve => setTimeout(resolve, 500));
          
          setX402Status("verifying");
          
          // Return the proof for retry
          return createPaymentProof();
        },
      });

      if (response.ok) {
        setX402Status("success");
        
        const data = await response.json() as X402Response<X402ChatResponse>;
        
        if (data.success && data.data) {
          // Update total API cost
          const newCost = parseFloat(totalApiCost) + parseFloat(data.data.cost);
          setTotalApiCost(newCost.toFixed(6));

          // Add AI response
          const aiResponse: Message = {
            id: `assistant-${Date.now()}`,
            role: "assistant",
            content: data.data.message.content,
            timestamp: new Date(),
            x402Cost: data.data.cost,
          };
          
          setMessages(prev => [...prev, aiResponse]);
        }
      } else {
        setX402Status("error");
        
        // Handle error
        const errorData = await response.json();
        console.error("x402 request failed:", errorData);
        
        // Add error message
        const errorMessage: Message = {
          id: `system-error-${Date.now()}`,
          role: "system",
          content: `x402 Error: ${errorData.error || "Request failed"}`,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMessage]);
      }
    } catch (error) {
      setX402Status("error");
      console.error("Chat error:", error);
      
      const errorMessage: Message = {
        id: `system-error-${Date.now()}`,
        role: "system",
        content: "Connection error. Please try again.",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsThinking(false);
      // Reset status after a moment
      setTimeout(() => setX402Status("idle"), 2000);
    }
  }, [inputValue, isThinking, isHired, agentId, agentMetadata.category, messages, createPaymentProof, totalApiCost]);

  // Handle Enter key
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Card className="relative flex flex-col h-full bg-[#0a0a0a] border-[#333333] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#111111] border-b border-[#333333]">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-[#00FF41]" />
          <span className="text-sm font-mono text-[#888888]">x402 SECURE TERMINAL</span>
          {isHired && (
            <Badge className="bg-[#00FF41]/20 text-[#00FF41] border-[#00FF41]/30 text-[10px]">
              STREAM ACTIVE
            </Badge>
          )}
        </div>
        
        {/* x402 Status */}
        <X402StatusIndicator status={x402Status} />
      </div>

      {/* Live Cost Counter */}
      {isHired && (
        <div className="px-4 py-2 bg-[#0a0a0a] border-b border-[#1a1a1a]">
          <LiveCostCounter 
            salaryPerSecond={salaryPerSecond}
            messageCount={messages.filter(m => m.role === "user").length}
            streamStartTime={streamStartTime}
            totalApiCost={totalApiCost}
          />
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[400px]">
        {/* Protocol Banner */}
        <div className="text-center py-4 border-b border-[#1a1a1a] mb-4">
          <div className="text-cyan-400 font-mono text-xs mb-2">
            ╔════════════════════════════════════════════════╗
          </div>
          <div className="text-cyan-400 font-mono text-xs">
            x402 PROTOCOL v1.0 :: AGENT {agentId.toString()} TERMINAL
          </div>
          <div className="text-cyan-400 font-mono text-xs">
            HTTP 402 Payment Required Standard
          </div>
          <div className="text-cyan-400 font-mono text-xs mt-2">
            ╚════════════════════════════════════════════════╝
          </div>
        </div>

        {/* Messages */}
        <AnimatePresence mode="popLayout">
          {messages.map((message) => (
            <MessageBubble 
              key={message.id} 
              message={message} 
              agentAvatar={agentMetadata.avatar}
            />
          ))}
        </AnimatePresence>

        {/* Thinking indicator */}
        {isThinking && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex gap-3"
          >
            <div className="w-8 h-8 rounded-lg bg-[#00FF41]/20 border border-[#00FF41]/30 flex items-center justify-center">
              <span className="text-sm">{agentMetadata.avatar}</span>
            </div>
            <div className="bg-[#1a1a1a] border border-[#333333] rounded-lg p-3">
              <div className="flex items-center gap-2 text-[#888888] text-sm">
                <Loader2 className="w-4 h-4 animate-spin text-[#00FF41]" />
                <span className="font-mono">
                  {x402Status === "402" && "Received 402 Payment Required..."}
                  {x402Status === "verifying" && "Verifying payment stream..."}
                  {x402Status === "requesting" && "Sending x402 request..."}
                  {x402Status === "success" && "Processing response..."}
                  {(x402Status === "idle" || x402Status === "error") && "Processing..."}
                </span>
              </div>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-[#333333] bg-[#111111]">
        <div className="flex gap-2">
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={!isHired || isThinking}
            placeholder={isHired ? "Type your message..." : "Payment stream required"}
            className="flex-1 bg-[#0a0a0a] border border-[#333333] rounded-lg px-4 py-3 text-[#ededed] font-mono text-sm placeholder:text-[#555555] focus:outline-none focus:border-[#00FF41]/50 disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <Button
            onClick={handleSend}
            disabled={!isHired || !inputValue.trim() || isThinking}
            className="bg-[#00FF41] text-[#0a0a0a] hover:bg-[#00FF41]/90 px-4 disabled:opacity-50"
          >
            {isThinking ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </Button>
        </div>
        <p className="text-[10px] text-[#555555] mt-2 font-mono text-center">
          x402 Protocol Standard • HTTP 402 Payment Required • RFC Compliant
        </p>
      </div>

      {/* Locked Overlay */}
      {!isHired && <LockedOverlay onHire={onHire} />}
    </Card>
  );
};

export default ChatInterface;
