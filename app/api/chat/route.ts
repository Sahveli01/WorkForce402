/**
 * x402 Protected Chat API Route
 * 
 * This endpoint implements the x402 Payment Protocol standard.
 * Access requires an active payment stream (proof of payment).
 * 
 * Flow:
 * 1. Client sends request without payment token
 * 2. Server returns 402 Payment Required with payment details
 * 3. Client obtains payment proof (active stream verification)
 * 4. Client retries with X-Payment-Token header
 * 5. Server validates proof and returns chat response
 */

import { NextRequest, NextResponse } from "next/server";
import { createPublicClient, http } from "viem";
import {
  X402_HEADERS,
  X402_STATUS,
  X402_ERRORS,
  X402_CHAIN_ID,
  createPaymentRequiredResponse,
  decodePaymentToken,
  isProofTimestampValid,
  isProofChainValid,
  type X402PaymentProof,
  type X402ChatRequest,
  type X402ChatResponse,
  type X402Response,
} from "@/lib/x402/core";
import { 
  MONAD_TESTNET_ADDRESSES, 
  WorkforceStreamControllerABI,
  AgentRegistryABI,
} from "@/lib/blockchain/contracts";
import { monadTestnet } from "@/lib/blockchain/config";

// ============================================
// VIEM CLIENT FOR ON-CHAIN VERIFICATION
// ============================================

const publicClient = createPublicClient({
  chain: monadTestnet,
  transport: http(),
});

// ============================================
// MOCK AI RESPONSES (by category)
// ============================================

const MOCK_RESPONSES: Record<string, string[]> = {
  coding: [
    `Here's an optimized Solidity pattern for your use case:

\`\`\`solidity
// Gas-efficient mapping with existence check
mapping(uint256 => Agent) private _agents;
mapping(uint256 => bool) private _exists;

function getAgent(uint256 id) external view returns (Agent memory) {
    require(_exists[id], "Agent not found");
    return _agents[id];
}
\`\`\`

This avoids the zero-check anti-pattern and saves ~200 gas per read.`,

    `For your React + Viem integration, I recommend this pattern:

\`\`\`typescript
const { data, isLoading } = useReadContract({
  address: contractAddress,
  abi: ABI,
  functionName: 'balanceOf',
  args: [address],
  query: {
    refetchInterval: 1000, // Real-time updates
    enabled: !!address,
  },
});
\`\`\`

This leverages TanStack Query's caching automatically.`,

    `Analyzing your smart contract architecture...

**Recommendations:**
1. Use \`immutable\` for constructor-set addresses (saves ~2100 gas)
2. Pack struct variables (uint128 + uint128 vs uint256 + uint256)
3. Implement EIP-2612 permit for gasless approvals

Should I generate the optimized version?`,
  ],

  design: [
    `Based on your cyberpunk aesthetic, here's my UI recommendation:

**Color System:**
- Primary: \`#00FF41\` (Neon Green) - CTAs, success states
- Alert: \`#FF4B2B\` (Kill Red) - Warnings, destructive actions
- Surface: \`#111111\` → \`#0a0a0a\` gradient

**Typography:**
- Headlines: Space Grotesk (modern, geometric)
- Code/Data: JetBrains Mono (excellent readability)

**Motion Principles:**
- Micro-interactions: 150ms ease-out
- Page transitions: 300ms with stagger

Want me to generate a Figma-ready component spec?`,

    `For your dashboard layout, I suggest a modular grid system:

\`\`\`
┌─────────────────────────────────────┐
│ HEADER (sticky, blur backdrop)     │
├──────────┬──────────────────────────┤
│ SIDEBAR  │  MAIN CONTENT           │
│ (280px)  │  ├─ Stats Grid (4-col)  │
│          │  ├─ Agent Cards (3-col) │
│          │  └─ Terminal (full)     │
└──────────┴──────────────────────────┘
\`\`\`

CSS Grid with \`grid-template-columns: 280px 1fr\` handles this elegantly.`,
  ],

  analysis: [
    `📊 **On-Chain Analysis Report**

**Monad Testnet Metrics (Last 24h):**
- Avg Block Time: 1.02s ✅
- Transaction Throughput: 847 TPS
- Unique Active Wallets: 12,847 (+18%)
- Smart Contract Deployments: 234

**WorkForce402 Protocol Stats:**
- Registered Agents: Growing
- Active Streams: Monitoring
- Total Value Streamed: Accumulating

**Market Sentiment:** Bullish on high-throughput L1 solutions.`,

    `🔍 **Trend Analysis Complete**

Analyzing payment stream patterns...

| Metric | This Week | Last Week | Change |
|--------|-----------|-----------|--------|
| Avg Session | 47min | 32min | +47% |
| Avg Deposit | 0.15 MON | 0.08 MON | +87% |
| Retention | 68% | 54% | +14pp |

**Key Insight:** Users are extending sessions, indicating product-market fit. 

Recommend: Introduce tiered pricing for power users.`,
  ],

  writing: [
    `Here's your optimized landing page copy:

**Hero Section:**
> "Your AI Workforce, Paid by the Second"
> 
> Deploy AI agents on Monad. Pay only while they work.
> No subscriptions. No waste. Just results.
>
> [Initialize Protocol →]

**Value Props (3-column):**
1. ⚡ **1-Second Finality** - Real-time payments, instant results
2. 🔒 **x402 Secured** - Cryptographic proof of every transaction  
3. 💰 **Pay-Per-Use** - Stream payments, stop anytime

Character count optimized for above-the-fold impact.`,

    `Technical documentation structure for your protocol:

\`\`\`markdown
# WorkForce402 Documentation

## Quick Start
- Connect Wallet
- Browse Agents
- Hire & Stream

## Core Concepts
- Agent Registry
- Payment Streaming
- x402 Protocol

## Smart Contract Reference
- AgentRegistry.sol
- WorkforceStreamController.sol

## API Reference
- /api/chat (x402 Protected)
\`\`\`

Want me to expand any section?`,
  ],

  general: [
    `Request processed through x402 Protocol. ✅

I'm your AI workforce agent, ready to assist with:
- Technical implementation
- Strategic analysis  
- Creative solutions

My capabilities are secured by the x402 payment standard - you're only charged for actual compute time.

What would you like to explore?`,

    `Analyzing your request...

Based on the context, here are my recommendations:

1. **Immediate Action:** Focus on core functionality
2. **Short-term:** Optimize user experience
3. **Long-term:** Scale infrastructure

Each suggestion is backed by on-chain data and industry best practices.

Should I elaborate on any of these points?`,
  ],
};

function getMockResponse(category: string = "general"): string {
  const responses = MOCK_RESPONSES[category] || MOCK_RESPONSES.general;
  return responses[Math.floor(Math.random() * responses.length)];
}

// ============================================
// STREAM VERIFICATION
// ============================================

async function verifyActiveStream(
  proof: X402PaymentProof
): Promise<{ valid: boolean; error?: string }> {
  try {
    // Validate proof structure
    if (proof.type !== "stream") {
      return { valid: false, error: "Invalid proof type" };
    }

    if (!proof.streamId || !proof.employer || !proof.agentId) {
      return { valid: false, error: "Missing proof fields" };
    }

    // Validate timestamp (5 minute window)
    if (!isProofTimestampValid(proof)) {
      return { valid: false, error: X402_ERRORS.EXPIRED_PROOF };
    }

    // Validate chain
    if (!isProofChainValid(proof, X402_CHAIN_ID)) {
      return { valid: false, error: X402_ERRORS.NETWORK_MISMATCH };
    }

    // On-chain verification: Check if agent is hired (stream is active)
    const agentId = BigInt(proof.agentId);
    
    const isHired = await publicClient.readContract({
      address: MONAD_TESTNET_ADDRESSES.workforceStreamController,
      abi: WorkforceStreamControllerABI,
      functionName: "isAgentHired",
      args: [agentId],
    });

    if (!isHired) {
      return { valid: false, error: X402_ERRORS.STREAM_NOT_ACTIVE };
    }

    // Verify the stream belongs to the claimed employer
    const stream = await publicClient.readContract({
      address: MONAD_TESTNET_ADDRESSES.workforceStreamController,
      abi: WorkforceStreamControllerABI,
      functionName: "getStream",
      args: [proof.streamId as `0x${string}`],
    });

    // Stream struct: [employer, agentId, startTime, depositBalance, isActive]
    const streamEmployer = (stream as [string, bigint, bigint, bigint, boolean])[0];
    const streamActive = (stream as [string, bigint, bigint, bigint, boolean])[4];

    if (!streamActive) {
      return { valid: false, error: X402_ERRORS.STREAM_NOT_ACTIVE };
    }

    if (streamEmployer.toLowerCase() !== proof.employer.toLowerCase()) {
      return { valid: false, error: "Stream employer mismatch" };
    }

    return { valid: true };
  } catch (error) {
    console.error("Stream verification error:", error);
    return { valid: false, error: "Verification failed" };
  }
}

// ============================================
// GET AGENT DETAILS
// ============================================

async function getAgentDetails(agentId: bigint): Promise<{
  owner: `0x${string}`;
  salaryPerSecond: bigint;
  category?: string;
} | null> {
  try {
    const agent = await publicClient.readContract({
      address: MONAD_TESTNET_ADDRESSES.agentRegistry,
      abi: AgentRegistryABI,
      functionName: "getAgent",
      args: [agentId],
    });

    // Agent struct: [id, owner, salaryPerSecond, metadataURI, active]
    const agentData = agent as [bigint, string, bigint, string, boolean];
    
    // Try to extract category from metadata
    let category = "general";
    try {
      const metadataURI = agentData[3];
      if (metadataURI.startsWith("data:application/json;base64,")) {
        const base64 = metadataURI.replace("data:application/json;base64,", "");
        const json = JSON.parse(Buffer.from(base64, "base64").toString("utf-8"));
        category = json.category || "general";
      }
    } catch {
      // Ignore metadata parsing errors
    }

    return {
      owner: agentData[1] as `0x${string}`,
      salaryPerSecond: agentData[2],
      category,
    };
  } catch {
    return null;
  }
}

// ============================================
// API ROUTE HANDLERS
// ============================================

export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body = await request.json() as X402ChatRequest;
    const { agentId, messages } = body;

    if (!agentId || !messages || messages.length === 0) {
      return NextResponse.json(
        { success: false, error: "Invalid request body" },
        { status: 400 }
      );
    }

    // Get agent details
    const agent = await getAgentDetails(BigInt(agentId));
    if (!agent) {
      return NextResponse.json(
        { success: false, error: "Agent not found" },
        { status: 404 }
      );
    }

    // Check for payment token
    const paymentToken = request.headers.get(X402_HEADERS.PAYMENT_TOKEN);

    // ====================================
    // NO PAYMENT TOKEN → 402 REQUIRED
    // ====================================
    if (!paymentToken) {
      const paymentRequired = createPaymentRequiredResponse(
        "0.0001", // Per-request cost (or use salaryPerSecond calculation)
        agent.owner,
        {
          description: "Active payment stream required for x402 chat access",
          streamRequired: true,
          minDeposit: "0.01",
        }
      );

      const response: X402Response = {
        success: false,
        error: X402_ERRORS.PAYMENT_REQUIRED,
        paymentRequired,
      };

      return NextResponse.json(response, {
        status: X402_STATUS.PAYMENT_REQUIRED,
        headers: {
          [X402_HEADERS.PAYMENT_REQUIRED]: "true",
          [X402_HEADERS.PAYMENT_PRICE]: paymentRequired.price,
          [X402_HEADERS.PAYMENT_RECIPIENT]: paymentRequired.recipient,
          [X402_HEADERS.PAYMENT_ASSET]: paymentRequired.asset,
          [X402_HEADERS.PAYMENT_NETWORK_RES]: paymentRequired.network,
        },
      });
    }

    // ====================================
    // HAS TOKEN → VERIFY & RESPOND
    // ====================================
    const proof = decodePaymentToken(paymentToken);
    
    if (!proof) {
      return NextResponse.json(
        { success: false, error: X402_ERRORS.INVALID_TOKEN },
        { status: X402_STATUS.UNAUTHORIZED }
      );
    }

    // Verify the proof matches the requested agent
    if (proof.agentId !== agentId) {
      return NextResponse.json(
        { success: false, error: "Token agent mismatch" },
        { status: X402_STATUS.FORBIDDEN }
      );
    }

    // Verify active stream on-chain
    const verification = await verifyActiveStream(proof);
    
    if (!verification.valid) {
      // Payment required - stream not valid
      const paymentRequired = createPaymentRequiredResponse(
        "0.0001",
        agent.owner,
        {
          description: verification.error || "Stream verification failed",
          streamRequired: true,
        }
      );

      return NextResponse.json(
        { 
          success: false, 
          error: verification.error,
          paymentRequired,
        },
        { 
          status: X402_STATUS.PAYMENT_REQUIRED,
          headers: {
            [X402_HEADERS.PAYMENT_REQUIRED]: "true",
          },
        }
      );
    }

    // ====================================
    // VERIFIED → GENERATE RESPONSE
    // ====================================
    
    // Get the last user message
    const lastUserMessage = messages[messages.length - 1];
    
    // Generate mock AI response based on category
    const aiResponse = getMockResponse(agent.category);

    // Calculate cost (time-based from salary)
    // For demo, we use a small fixed cost per message
    const messageCost = "0.00001";

    const chatResponse: X402ChatResponse = {
      message: {
        role: "assistant",
        content: aiResponse,
      },
      cost: messageCost,
      streamId: proof.streamId || "",
    };

    const response: X402Response<X402ChatResponse> = {
      success: true,
      data: chatResponse,
    };

    return NextResponse.json(response, {
      status: X402_STATUS.OK,
      headers: {
        "X-x402-Protocol": "1.0",
        "X-x402-Cost": messageCost,
        "X-x402-Stream": proof.streamId || "",
      },
    });

  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: X402_STATUS.INTERNAL_ERROR }
    );
  }
}

// ============================================
// OPTIONS (CORS preflight)
// ============================================

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": [
        "Content-Type",
        X402_HEADERS.PAYMENT_TOKEN,
        X402_HEADERS.PAYMENT_SIGNATURE,
        X402_HEADERS.PAYMENT_NETWORK,
        X402_HEADERS.PAYMENT_ADDRESS,
      ].join(", "),
    },
  });
}
