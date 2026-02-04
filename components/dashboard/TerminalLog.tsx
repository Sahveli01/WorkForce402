"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Terminal, X, Minus, Square } from "lucide-react";

interface LogEntry {
  id: string;
  timestamp: Date;
  type: "info" | "success" | "error" | "warning" | "system";
  message: string;
}

interface TerminalLogProps {
  logs?: LogEntry[];
  title?: string;
  className?: string;
}

// Mock log generator for demo
const generateMockLogs = (): LogEntry[] => {
  const mockMessages = [
    { type: "system" as const, message: "Initializing WorkForce402 Protocol v0.1.0..." },
    { type: "info" as const, message: "Connecting to Monad Testnet (Chain ID: 10143)" },
    { type: "success" as const, message: "WebSocket connection established" },
    { type: "info" as const, message: "Syncing agent registry..." },
    { type: "success" as const, message: "Loaded 42 active agents from registry" },
    { type: "info" as const, message: "Monitoring salary streams..." },
    { type: "warning" as const, message: "Agent #7 deposit balance low (<2hrs remaining)" },
    { type: "success" as const, message: "Stream #0x3f2a...8b4c settled: 0.042 MON paid" },
    { type: "info" as const, message: "New agent registered: AI-CodeReviewer-v2" },
    { type: "success" as const, message: "Block #1,247,832 finalized (1.02s)" },
  ];

  return mockMessages.map((log, index) => ({
    id: `log-${Date.now()}-${index}`,
    timestamp: new Date(Date.now() - (mockMessages.length - index) * 3000),
    ...log,
  }));
};

export const TerminalLog = ({
  logs: externalLogs,
  title = "SYSTEM TERMINAL",
  className = "",
}: TerminalLogProps) => {
  const [logs, setLogs] = useState<LogEntry[]>(externalLogs || []);
  const [isTyping, setIsTyping] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentTypingLog, setCurrentTypingLog] = useState<LogEntry | null>(null);
  const [displayedText, setDisplayedText] = useState("");

  // Initialize with mock logs if no external logs provided
  useEffect(() => {
    if (!externalLogs) {
      const mockLogs = generateMockLogs();
      // Add logs one by one with typewriter effect
      let index = 0;
      const interval = setInterval(() => {
        if (index < mockLogs.length) {
          addLogWithTypewriter(mockLogs[index]);
          index++;
        } else {
          clearInterval(interval);
        }
      }, 2000);

      return () => clearInterval(interval);
    }
  }, []);

  // Update logs when external logs change
  useEffect(() => {
    if (externalLogs) {
      setLogs(externalLogs);
    }
  }, [externalLogs]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs, displayedText]);

  const addLogWithTypewriter = useCallback((log: LogEntry) => {
    setCurrentTypingLog(log);
    setIsTyping(true);
    setDisplayedText("");

    let charIndex = 0;
    const typeInterval = setInterval(() => {
      if (charIndex < log.message.length) {
        setDisplayedText(log.message.slice(0, charIndex + 1));
        charIndex++;
      } else {
        clearInterval(typeInterval);
        setIsTyping(false);
        setLogs((prev) => [...prev, log]);
        setCurrentTypingLog(null);
        setDisplayedText("");
      }
    }, 20); // 20ms per character for smooth typing

    return () => clearInterval(typeInterval);
  }, []);

  // Public method to add a log
  const addLog = useCallback((type: LogEntry["type"], message: string) => {
    const newLog: LogEntry = {
      id: `log-${Date.now()}`,
      timestamp: new Date(),
      type,
      message,
    };
    addLogWithTypewriter(newLog);
  }, [addLogWithTypewriter]);

  const getTypeColor = (type: LogEntry["type"]) => {
    switch (type) {
      case "success":
        return "text-[#00FF41]";
      case "error":
        return "text-[#FF4B2B]";
      case "warning":
        return "text-yellow-500";
      case "system":
        return "text-cyan-400";
      default:
        return "text-[#888888]";
    }
  };

  const getTypePrefix = (type: LogEntry["type"]) => {
    switch (type) {
      case "success":
        return "[OK]";
      case "error":
        return "[ERR]";
      case "warning":
        return "[WARN]";
      case "system":
        return "[SYS]";
      default:
        return "[INFO]";
    }
  };

  const formatTimestamp = (date: Date) => {
    return date.toLocaleTimeString("en-US", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  return (
    <div className={`flex flex-col bg-[#0a0a0a] border border-[#333333] rounded-lg overflow-hidden ${className}`}>
      {/* Terminal Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#111111] border-b border-[#333333]">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-[#00FF41]" />
          <span className="text-sm font-mono text-[#888888]">{title}</span>
        </div>
        <div className="flex items-center gap-2">
          <button className="w-3 h-3 rounded-full bg-yellow-500/60 hover:bg-yellow-500 transition-colors" />
          <button className="w-3 h-3 rounded-full bg-green-500/60 hover:bg-green-500 transition-colors" />
          <button className="w-3 h-3 rounded-full bg-red-500/60 hover:bg-red-500 transition-colors" />
        </div>
      </div>

      {/* Terminal Content */}
      <div 
        ref={containerRef}
        className="flex-1 p-4 overflow-y-auto font-mono text-sm space-y-1 min-h-[300px] max-h-[500px] scrollbar-thin"
      >
        {/* Welcome message */}
        <div className="text-cyan-400 mb-4">
          <div>╔════════════════════════════════════════════════════╗</div>
          <div>║   WORKFORCE402 PROTOCOL :: MONAD TESTNET v0.1.0   ║</div>
          <div>╚════════════════════════════════════════════════════╝</div>
        </div>

        {/* Log entries */}
        <AnimatePresence mode="popLayout">
          {logs.map((log) => (
            <motion.div
              key={log.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              className="flex gap-2"
            >
              <span className="text-[#555555] shrink-0">
                {formatTimestamp(log.timestamp)}
              </span>
              <span className={`shrink-0 ${getTypeColor(log.type)}`}>
                {getTypePrefix(log.type)}
              </span>
              <span className="text-[#ededed]">{log.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Currently typing log */}
        {currentTypingLog && (
          <div className="flex gap-2">
            <span className="text-[#555555] shrink-0">
              {formatTimestamp(currentTypingLog.timestamp)}
            </span>
            <span className={`shrink-0 ${getTypeColor(currentTypingLog.type)}`}>
              {getTypePrefix(currentTypingLog.type)}
            </span>
            <span className="text-[#ededed]">
              {displayedText}
              <span className="animate-blink text-[#00FF41]">█</span>
            </span>
          </div>
        )}

        {/* Cursor when idle */}
        {!isTyping && (
          <div className="flex items-center gap-2 text-[#00FF41]">
            <span>$</span>
            <span className="animate-blink">█</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default TerminalLog;
