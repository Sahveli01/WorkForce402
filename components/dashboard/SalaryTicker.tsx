"use client";

import { useRef, useEffect, useCallback } from "react";
import { formatEther } from "viem";

interface SalaryTickerProps {
  salaryPerSecond: bigint;
  startTime: bigint;
  depositBalance?: bigint;
  className?: string;
  showSymbol?: boolean;
}

export const SalaryTicker = ({
  salaryPerSecond,
  startTime,
  depositBalance,
  className = "",
  showSymbol = true,
}: SalaryTickerProps) => {
  const displayRef = useRef<HTMLSpanElement>(null);
  const animationRef = useRef<number | null>(null);

  const calculateEarned = useCallback(() => {
    const now = BigInt(Math.floor(Date.now() / 1000));
    const elapsed = now - startTime;
    let earned = elapsed * salaryPerSecond;
    
    // Cap at deposit balance if provided
    if (depositBalance !== undefined && earned > depositBalance) {
      earned = depositBalance;
    }
    
    return earned;
  }, [salaryPerSecond, startTime, depositBalance]);

  const formatAmount = useCallback((amount: bigint): string => {
    const ethValue = formatEther(amount);
    const num = parseFloat(ethValue);
    
    // Show more decimals for precision feeling
    if (num < 0.000001) {
      return num.toExponential(4);
    } else if (num < 0.001) {
      return num.toFixed(9);
    } else if (num < 1) {
      return num.toFixed(6);
    } else if (num < 1000) {
      return num.toFixed(4);
    } else {
      return num.toLocaleString(undefined, { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
      });
    }
  }, []);

  useEffect(() => {
    let lastTimestamp = 0;
    const targetFPS = 60; // Target 60 FPS for smooth animation
    const frameInterval = 1000 / targetFPS;

    const animate = (timestamp: number) => {
      if (timestamp - lastTimestamp >= frameInterval) {
        lastTimestamp = timestamp;
        
        if (displayRef.current) {
          const earned = calculateEarned();
          displayRef.current.textContent = formatAmount(earned);
        }
      }
      
      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [calculateEarned, formatAmount]);

  return (
    <div className={`font-mono ${className}`}>
      <span 
        ref={displayRef} 
        className="text-[#00FF41] neon-glow-subtle tabular-nums"
      >
        0.000000
      </span>
      {showSymbol && (
        <span className="text-[#888888] ml-1">MON</span>
      )}
    </div>
  );
};

// Compact version for cards
export const SalaryTickerCompact = ({
  salaryPerSecond,
  startTime,
  depositBalance,
}: {
  salaryPerSecond: bigint;
  startTime: bigint;
  depositBalance?: bigint;
}) => {
  return (
    <SalaryTicker
      salaryPerSecond={salaryPerSecond}
      startTime={startTime}
      depositBalance={depositBalance}
      className="text-sm"
      showSymbol={true}
    />
  );
};

// Large display version for dashboard header
export const SalaryTickerLarge = ({
  salaryPerSecond,
  startTime,
  depositBalance,
}: {
  salaryPerSecond: bigint;
  startTime: bigint;
  depositBalance?: bigint;
}) => {
  return (
    <SalaryTicker
      salaryPerSecond={salaryPerSecond}
      startTime={startTime}
      depositBalance={depositBalance}
      className="text-3xl md:text-4xl font-bold"
      showSymbol={true}
    />
  );
};

// Static rate display (not a live ticker)
export const SalaryRate = ({ 
  salaryPerSecond,
  showPerHour = true,
}: { 
  salaryPerSecond: bigint;
  showPerHour?: boolean;
}) => {
  const perSecond = parseFloat(formatEther(salaryPerSecond));
  const perHour = perSecond * 3600;
  
  return (
    <span className="font-mono text-[#00FF41]">
      {showPerHour ? (
        <>
          {perHour.toFixed(4)} <span className="text-[#888888]">MON/hr</span>
        </>
      ) : (
        <>
          {perSecond.toFixed(8)} <span className="text-[#888888]">MON/sec</span>
        </>
      )}
    </span>
  );
};
