// ============================================
// METADATA UTILITIES
// Handles parsing and decoding of agent metadata
// ============================================

import type { AgentMetadata } from "@/lib/blockchain/contracts";

// Default metadata fallback
const DEFAULT_METADATA: AgentMetadata = {
  name: "Unknown Agent",
  description: "No description available",
  avatar: "🤖",
  skills: [],
  category: "general",
};

// Robot emoji fallbacks for avatars
const ROBOT_AVATARS = ["🤖", "🦾", "🦿", "⚡", "🔮", "💎", "🎯", "🚀", "🛸", "👾"];

/**
 * Parse agent metadata from various URI formats
 * Supports:
 * - Base64 encoded JSON (data:application/json;base64,...)
 * - IPFS links (ipfs://... or https://ipfs.io/ipfs/...)
 * - Plain JSON strings
 * - Legacy plain text descriptions
 */
export function parseAgentMetadata(metadataURI: string | undefined): AgentMetadata {
  if (!metadataURI || metadataURI.trim() === "") {
    return DEFAULT_METADATA;
  }

  try {
    // Case 1: Base64 encoded JSON (our primary format)
    if (metadataURI.startsWith("data:application/json;base64,")) {
      const base64Data = metadataURI.replace("data:application/json;base64,", "");
      const jsonString = decodeBase64(base64Data);
      const parsed = JSON.parse(jsonString);
      return validateAndNormalizeMetadata(parsed);
    }

    // Case 2: Direct JSON string (legacy or testing)
    if (metadataURI.startsWith("{")) {
      const parsed = JSON.parse(metadataURI);
      return validateAndNormalizeMetadata(parsed);
    }

    // Case 3: IPFS link - return placeholder (async fetch would be needed)
    if (metadataURI.startsWith("ipfs://") || metadataURI.includes("ipfs.io")) {
      // For hackathon, we return a placeholder with the IPFS hash as identifier
      const hash = extractIPFSHash(metadataURI);
      return {
        ...DEFAULT_METADATA,
        name: `IPFS Agent (${hash.slice(0, 8)}...)`,
        description: `Metadata stored on IPFS: ${hash}`,
      };
    }

    // Case 4: Plain text (legacy format - treat as description)
    return {
      ...DEFAULT_METADATA,
      name: `Agent`,
      description: metadataURI.slice(0, 200),
    };

  } catch (error) {
    console.warn("Failed to parse metadata URI:", metadataURI, error);
    return DEFAULT_METADATA;
  }
}

/**
 * Decode Base64 string to UTF-8 text
 * Handles both browser and Node.js environments
 */
function decodeBase64(base64: string): string {
  if (typeof window !== "undefined") {
    // Browser environment
    return decodeURIComponent(escape(atob(base64)));
  } else {
    // Node.js environment
    return Buffer.from(base64, "base64").toString("utf-8");
  }
}

/**
 * Extract IPFS hash from various IPFS URL formats
 */
function extractIPFSHash(url: string): string {
  // ipfs://QmHash
  if (url.startsWith("ipfs://")) {
    return url.replace("ipfs://", "");
  }
  // https://ipfs.io/ipfs/QmHash
  const match = url.match(/ipfs\/([a-zA-Z0-9]+)/);
  return match ? match[1] : "unknown";
}

/**
 * Validate and normalize parsed metadata to ensure all required fields exist
 */
function validateAndNormalizeMetadata(data: Partial<AgentMetadata>): AgentMetadata {
  return {
    name: typeof data.name === "string" && data.name.trim() 
      ? data.name.trim() 
      : DEFAULT_METADATA.name,
    description: typeof data.description === "string" && data.description.trim()
      ? data.description.trim()
      : DEFAULT_METADATA.description,
    avatar: typeof data.avatar === "string" && data.avatar.trim()
      ? data.avatar.trim()
      : getRandomAvatar(data.name || ""),
    skills: Array.isArray(data.skills)
      ? data.skills.filter((s): s is string => typeof s === "string")
      : DEFAULT_METADATA.skills,
    category: isValidCategory(data.category)
      ? data.category
      : DEFAULT_METADATA.category,
    // PHASE 2: Agent Brain - System Instructions
    instructions: typeof data.instructions === "string" && data.instructions.trim()
      ? data.instructions.trim()
      : undefined,
  };
}

/**
 * Check if category is valid
 */
function isValidCategory(category: unknown): category is AgentMetadata["category"] {
  return (
    typeof category === "string" &&
    ["coding", "design", "analysis", "writing", "general"].includes(category)
  );
}

/**
 * Generate a deterministic avatar based on name hash
 */
function getRandomAvatar(seed: string): string {
  if (!seed) return ROBOT_AVATARS[0];
  
  // Simple hash function for deterministic avatar
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash) + seed.charCodeAt(i);
    hash = hash & hash;
  }
  
  return ROBOT_AVATARS[Math.abs(hash) % ROBOT_AVATARS.length];
}

/**
 * Get category display info (color, icon name)
 */
export function getCategoryInfo(category: AgentMetadata["category"]): {
  color: string;
  bgColor: string;
  borderColor: string;
  label: string;
} {
  const categories = {
    coding: {
      color: "text-blue-400",
      bgColor: "bg-blue-500/10",
      borderColor: "border-blue-500/30",
      label: "CODING",
    },
    design: {
      color: "text-purple-400",
      bgColor: "bg-purple-500/10",
      borderColor: "border-purple-500/30",
      label: "DESIGN",
    },
    writing: {
      color: "text-pink-400",
      bgColor: "bg-pink-500/10",
      borderColor: "border-pink-500/30",
      label: "WRITING",
    },
    analysis: {
      color: "text-yellow-400",
      bgColor: "bg-yellow-500/10",
      borderColor: "border-yellow-500/30",
      label: "ANALYSIS",
    },
    general: {
      color: "text-gray-400",
      bgColor: "bg-gray-500/10",
      borderColor: "border-gray-500/30",
      label: "GENERAL",
    },
  };

  return categories[category] || categories.general;
}

/**
 * Format agent display name with fallback
 */
export function formatAgentName(metadata: AgentMetadata, agentId: bigint): string {
  if (metadata.name && metadata.name !== "Unknown Agent") {
    return metadata.name;
  }
  return `Agent #${agentId.toString()}`;
}
