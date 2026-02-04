/**
 * x402 Protocol Implementation for WorkForce402
 * 
 * Based on the x402 Payment Protocol Standard (Base/Coinbase)
 * RFC-compliant HTTP 402 Payment Required flow
 * 
 * @see https://www.x402.org/
 */

// ============================================
// x402 STANDARD HEADERS
// ============================================

export const X402_HEADERS = {
  // Request headers (Client -> Server)
  PAYMENT_TOKEN: "X-Payment-Token",         // The payment proof/signature
  PAYMENT_SIGNATURE: "X-Payment-Signature", // Optional: Additional signature
  PAYMENT_NETWORK: "X-Payment-Network",     // Network identifier (e.g., "monad-testnet")
  PAYMENT_ADDRESS: "X-Payment-Address",     // Payer's address
  
  // Response headers (Server -> Client on 402)
  PAYMENT_REQUIRED: "X-Payment-Required",   // "true" when payment needed
  PAYMENT_PRICE: "X-Payment-Price",         // Price in native token
  PAYMENT_RECIPIENT: "X-Payment-Recipient", // Address to pay
  PAYMENT_ASSET: "X-Payment-Asset",         // Token/asset type
  PAYMENT_NETWORK_RES: "X-Payment-Network", // Network for payment
  PAYMENT_EXPIRES: "X-Payment-Expires",     // Payment window expiry
} as const;

// ============================================
// x402 STATUS CODES
// ============================================

export const X402_STATUS = {
  PAYMENT_REQUIRED: 402,
  OK: 200,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  INTERNAL_ERROR: 500,
} as const;

// ============================================
// x402 TYPES
// ============================================

/**
 * Payment requirement returned by server on 402
 */
export interface X402PaymentRequired {
  // Required fields
  price: string;              // e.g., "0.0001"
  asset: string;              // e.g., "MON"
  recipient: `0x${string}`;   // Payment destination address
  network: string;            // e.g., "monad-testnet"
  
  // Optional fields
  description?: string;       // Human-readable description
  expires?: number;           // Unix timestamp
  minDeposit?: string;        // Minimum required deposit
  streamRequired?: boolean;   // Whether active stream is required
  
  // x402 Protocol metadata
  protocol: "x402";
  version: "1.0";
}

/**
 * Payment proof sent by client
 */
export interface X402PaymentProof {
  // Proof type
  type: "stream" | "signature" | "receipt";
  
  // For stream-based proof (our primary method)
  streamId?: `0x${string}`;
  employer?: `0x${string}`;
  agentId?: string;
  
  // For signature-based proof
  signature?: `0x${string}`;
  message?: string;
  
  // Network info
  network: string;
  chainId: number;
  timestamp: number;
}

/**
 * x402 Response wrapper
 */
export interface X402Response<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  paymentRequired?: X402PaymentRequired;
}

/**
 * Chat message for API
 */
export interface X402ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

/**
 * Chat request payload
 */
export interface X402ChatRequest {
  agentId: string;
  messages: X402ChatMessage[];
  category?: string;
}

/**
 * Chat response payload
 */
export interface X402ChatResponse {
  message: X402ChatMessage;
  cost: string;
  streamId: string;
}

// ============================================
// x402 HELPER FUNCTIONS
// ============================================

/**
 * Create a 402 Payment Required response
 */
export function createPaymentRequiredResponse(
  price: string,
  recipient: `0x${string}`,
  options?: Partial<X402PaymentRequired>
): X402PaymentRequired {
  return {
    price,
    asset: "MON",
    recipient,
    network: "monad-testnet",
    protocol: "x402",
    version: "1.0",
    ...options,
  };
}

/**
 * Create payment proof from stream data
 */
export function createStreamProof(
  streamId: `0x${string}`,
  employer: `0x${string}`,
  agentId: bigint,
  chainId: number = 10143
): X402PaymentProof {
  return {
    type: "stream",
    streamId,
    employer,
    agentId: agentId.toString(),
    network: "monad-testnet",
    chainId,
    timestamp: Math.floor(Date.now() / 1000),
  };
}

/**
 * Encode payment proof for header
 */
export function encodePaymentToken(proof: X402PaymentProof): string {
  const jsonString = JSON.stringify(proof);
  if (typeof window !== "undefined") {
    return btoa(unescape(encodeURIComponent(jsonString)));
  }
  return Buffer.from(jsonString).toString("base64");
}

/**
 * Decode payment token from header
 */
export function decodePaymentToken(token: string): X402PaymentProof | null {
  try {
    let jsonString: string;
    if (typeof window !== "undefined") {
      jsonString = decodeURIComponent(escape(atob(token)));
    } else {
      jsonString = Buffer.from(token, "base64").toString("utf-8");
    }
    return JSON.parse(jsonString) as X402PaymentProof;
  } catch {
    return null;
  }
}

/**
 * Check if response is 402 Payment Required
 */
export function isPaymentRequired(response: Response): boolean {
  return response.status === X402_STATUS.PAYMENT_REQUIRED;
}

/**
 * Extract payment requirements from 402 response
 */
export async function extractPaymentRequirements(
  response: Response
): Promise<X402PaymentRequired | null> {
  try {
    const body = await response.json();
    if (body.paymentRequired) {
      return body.paymentRequired as X402PaymentRequired;
    }
    return null;
  } catch {
    return null;
  }
}

// ============================================
// x402 CLIENT FETCH WRAPPER
// ============================================

export interface X402FetchOptions extends RequestInit {
  paymentProof?: X402PaymentProof;
  onPaymentRequired?: (requirements: X402PaymentRequired) => Promise<X402PaymentProof | null>;
  maxRetries?: number;
}

/**
 * x402-aware fetch wrapper
 * Automatically handles 402 Payment Required responses
 */
export async function x402Fetch(
  url: string,
  options: X402FetchOptions = {}
): Promise<Response> {
  const {
    paymentProof,
    onPaymentRequired,
    maxRetries = 1,
    ...fetchOptions
  } = options;

  // Build headers
  const headers = new Headers(fetchOptions.headers);
  headers.set("Content-Type", "application/json");
  headers.set(X402_HEADERS.PAYMENT_NETWORK, "monad-testnet");

  // Add payment token if provided
  if (paymentProof) {
    const token = encodePaymentToken(paymentProof);
    headers.set(X402_HEADERS.PAYMENT_TOKEN, token);
    if (paymentProof.employer) {
      headers.set(X402_HEADERS.PAYMENT_ADDRESS, paymentProof.employer);
    }
  }

  // Make request
  let response = await fetch(url, {
    ...fetchOptions,
    headers,
  });

  // Handle 402 Payment Required
  if (isPaymentRequired(response) && onPaymentRequired && maxRetries > 0) {
    const requirements = await extractPaymentRequirements(response);
    
    if (requirements) {
      // Get payment proof from callback
      const newProof = await onPaymentRequired(requirements);
      
      if (newProof) {
        // Retry with payment proof
        return x402Fetch(url, {
          ...options,
          paymentProof: newProof,
          maxRetries: maxRetries - 1,
        });
      }
    }
  }

  return response;
}

// ============================================
// x402 VERIFICATION HELPERS
// ============================================

/**
 * Verify payment proof timestamp is recent (within 5 minutes)
 */
export function isProofTimestampValid(proof: X402PaymentProof, maxAgeSeconds: number = 300): boolean {
  const now = Math.floor(Date.now() / 1000);
  const age = now - proof.timestamp;
  return age >= 0 && age <= maxAgeSeconds;
}

/**
 * Verify proof network matches expected
 */
export function isProofNetworkValid(proof: X402PaymentProof, expectedNetwork: string = "monad-testnet"): boolean {
  return proof.network === expectedNetwork;
}

/**
 * Verify proof chain ID matches expected
 */
export function isProofChainValid(proof: X402PaymentProof, expectedChainId: number = 10143): boolean {
  return proof.chainId === expectedChainId;
}

// ============================================
// CONSTANTS
// ============================================

export const X402_PROTOCOL_VERSION = "1.0";
export const X402_NETWORK = "monad-testnet";
export const X402_CHAIN_ID = 10143;
export const X402_ASSET = "MON";

// Error messages
export const X402_ERRORS = {
  PAYMENT_REQUIRED: "Payment required to access this resource",
  INVALID_TOKEN: "Invalid or expired payment token",
  STREAM_NOT_ACTIVE: "No active payment stream found",
  INSUFFICIENT_BALANCE: "Insufficient stream balance",
  NETWORK_MISMATCH: "Payment network does not match",
  EXPIRED_PROOF: "Payment proof has expired",
} as const;
