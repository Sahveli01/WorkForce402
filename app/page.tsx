"use client";

import { useAccount, useConnect, useDisconnect } from "wagmi";
import { injected } from "wagmi/connectors";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { Cpu, Wallet, Zap, Activity, ArrowRight, Rocket, Sparkles, Plus } from "lucide-react";

export default function Home() {
  const { address, isConnected } = useAccount();
  const { connect, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const router = useRouter();

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const handleEnterDashboard = () => {
    router.push("/dashboard");
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Scanline overlay */}
      <div className="scanline fixed inset-0 z-50 pointer-events-none" />

      {/* Background grid pattern */}
      <div 
        className="fixed inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `
            linear-gradient(rgba(0, 255, 65, 0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0, 255, 65, 0.1) 1px, transparent 1px)
          `,
          backgroundSize: '50px 50px'
        }}
      />

      {/* Main content */}
      <main className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4">
        {/* Status bar */}
        <motion.div 
          className="absolute top-6 right-6 flex items-center gap-3"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Badge variant="outline" className="border-[#00FF41]/30 text-[#00FF41] font-mono text-xs">
            <Activity className="w-3 h-3 mr-1 animate-pulse" />
            MONAD TESTNET
          </Badge>
        </motion.div>

        {/* Hero Section */}
        <div className="flex flex-col items-center gap-8 text-center max-w-3xl">
          {/* Logo/Icon */}
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 20 }}
          >
            <div className="relative">
              <div className="absolute inset-0 bg-[#00FF41] blur-3xl opacity-20 rounded-full" />
              <Cpu className="w-20 h-20 text-[#00FF41] relative z-10" strokeWidth={1} />
            </div>
          </motion.div>

          {/* Main Title */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="space-y-2"
          >
            <h1 className="text-5xl md:text-6xl font-bold tracking-tight">
              <span className="text-[#ededed]">WORK</span>
              <span className="text-[#00FF41] neon-glow">FORCE</span>
              <span className="text-[#ededed]">402</span>
            </h1>
            <p className="text-[#888888] text-lg">
              Decentralized AI Workforce Protocol
            </p>
          </motion.div>

          {/* System Status */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            <Card className="bg-[#111111]/80 border-[#00FF41]/20 backdrop-blur-sm px-8 py-4">
              <div className="flex items-center gap-3">
                <Zap className="w-5 h-5 text-[#00FF41] animate-pulse" />
                <span className="text-[#00FF41] font-mono text-lg tracking-widest animate-pulse-neon">
                  SYSTEM ONLINE :: MONAD UPLINK ESTABLISHED
                </span>
                <span className="text-[#00FF41] animate-blink">█</span>
              </div>
            </Card>
          </motion.div>

          {/* Wallet Connection Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="mt-8"
          >
            <Card className="bg-[#0a0a0a] border-[#333333] p-6 min-w-[320px]">
              <div className="flex flex-col items-center gap-4">
                <div className="flex items-center gap-2 text-[#888888]">
                  <Wallet className="w-4 h-4" />
                  <span className="font-mono text-sm uppercase tracking-wider">
                    Operator Terminal
                  </span>
                </div>

                {isConnected ? (
                  <div className="flex flex-col items-center gap-6">
                    {/* Connected Status */}
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-[#00FF41] rounded-full animate-pulse" />
                      <code className="text-[#00FF41] font-mono text-lg">
                        {formatAddress(address!)}
                      </code>
                    </div>

                    {/* INITIALIZE PROTOCOL - Main CTA Button */}
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                    >
                      <Button
                        onClick={handleEnterDashboard}
                        className="relative bg-gradient-to-r from-[#00FF41] via-[#00FF41] to-[#00CC33] text-[#0a0a0a] hover:from-[#00FF41] hover:to-[#00FF41] font-mono font-black px-10 py-8 text-xl rounded-lg shadow-[0_0_30px_rgba(0,255,65,0.5)] hover:shadow-[0_0_50px_rgba(0,255,65,0.8)] transition-all duration-300 animate-pulse"
                      >
                        <span className="flex items-center gap-3">
                          <Rocket className="w-6 h-6" />
                          INITIALIZE PROTOCOL
                          <ArrowRight className="w-6 h-6" />
                        </span>
                      </Button>
                    </motion.div>

                    {/* Subtext */}
                    <p className="text-[#888888] text-sm font-mono">
                      Access the AI Workforce Dashboard
                    </p>

                    {/* Create Agent Link */}
                    <Link href="/create">
                      <Button
                        variant="outline"
                        className="border-[#00FF41]/30 text-[#00FF41] hover:bg-[#00FF41]/10 hover:border-[#00FF41] font-mono"
                      >
                        <Sparkles className="w-4 h-4 mr-2" />
                        CREATE YOUR OWN AGENT
                      </Button>
                    </Link>

                    {/* Disconnect Button (smaller) */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => disconnect()}
                      className="border-[#FF4B2B]/30 text-[#FF4B2B]/70 hover:bg-[#FF4B2B]/10 hover:border-[#FF4B2B] hover:text-[#FF4B2B] font-mono text-xs"
                    >
                      DISCONNECT WALLET
                    </Button>
                  </div>
                ) : (
                  <Button
                    onClick={() => connect({ connector: injected() })}
                    disabled={isPending}
                    className="bg-[#00FF41] text-[#0a0a0a] hover:bg-[#00FF41]/90 font-mono font-bold px-8 py-6 text-lg neon-border"
                  >
                    {isPending ? (
                      <span className="flex items-center gap-2">
                        <span className="animate-spin">⟳</span>
                        CONNECTING...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Wallet className="w-5 h-5" />
                        CONNECT WALLET
                      </span>
                    )}
                  </Button>
                )}
              </div>
            </Card>
          </motion.div>

          {/* Bottom Stats */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="flex gap-8 mt-8 text-center"
          >
            {[
              { label: "Block Time", value: "1s" },
              { label: "Protocol", value: "v0.1" },
              { label: "Network", value: "10143" },
            ].map((stat) => (
              <div key={stat.label} className="flex flex-col">
                <span className="text-[#00FF41] font-mono text-xl font-bold">
                  {stat.value}
                </span>
                <span className="text-[#888888] text-xs uppercase tracking-wider">
                  {stat.label}
                </span>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Footer */}
        <motion.footer
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="absolute bottom-6 text-center"
        >
          <p className="text-[#888888] text-xs font-mono">
            [ POWERED BY MONAD • 1s FINALITY • PARALLEL EXECUTION ]
          </p>
        </motion.footer>
      </main>
    </div>
  );
}
