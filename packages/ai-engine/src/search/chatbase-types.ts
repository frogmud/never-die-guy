/**
 * Chatbase Types
 *
 * Chess-engine-style dialogue database for instant O(1) lookups.
 * Pre-computed responses indexed by conversation context.
 *
 * Philosophy: Like Hades' dialogue system or chess tablebases -
 * authored responses indexed for instant retrieval instead of runtime generation.
 */

import type { NPCCategory, MoodType, TemplatePool } from '../core/types';
import type { BehavioralState, TopicCategory } from '../npcs/types';
import type { PlayerArchetype } from '../player/player-profile';
import type { StoryBeatType } from '../player/story-beats';
import type { DebtTension } from '../player/debt-tension';

// ============================================
// Chatbase Entry - Core Data Structure
// ============================================

export interface ChatbaseEntry {
  /** Unique identifier: "cb-{npcSlug}-{contentHash}" */
  id: string;

  /** The dialogue text */
  text: string;

  /** Speaker information */
  speaker: {
    slug: string;
    name: string;
    category: NPCCategory;
  };

  /** Target information (if directed at someone) */
  target?: {
    slug: string;
    name: string;
    category: NPCCategory;
  } | {
    type: 'player';
  };

  /** Response pool classification */
  pool: TemplatePool | 'claude_generated';

  /** Mood when this was generated */
  mood: MoodType;

  /** Mood intensity from -4 (tilted) to +4 (smug) */
  moodIntensity: number;

  /** Context tags for filtering */
  contextTags: string[];

  /** Trigger conditions that make this response relevant */
  triggers?: ChatbaseTriggers;

  /** Quality and source metrics */
  metrics: ChatbaseMetrics;

  /** Extraction metadata */
  metadata: ChatbaseMetadata;
}

export interface ChatbaseTriggers {
  /** Win/loss streak requirement */
  streak?: {
    type: 'win' | 'loss';
    min: number;
  };
  /** Player presence requirement */
  playerPresent?: boolean;
  /** Player debt status (legacy - use debtTension instead) */
  playerDebt?: boolean;
  /** Recent event type */
  recentEvent?: string;
  /** Relationship requirements */
  relationship?: {
    respectRange?: 'hate' | 'dislike' | 'neutral' | 'like' | 'revere';
    trustRange?: 'betrayed' | 'wary' | 'neutral' | 'trusted' | 'confidant';
    familiarityRange?: 'stranger' | 'acquaintance' | 'familiar' | 'friend';
  };

  // ============================================
  // NEW: Player Profile Triggers
  // ============================================

  /** Player archetype (4 core types) */
  playerArchetype?: PlayerArchetype | PlayerArchetype[];

  /** Recent story beat with minimum weight threshold */
  recentStoryBeat?: StoryBeatType | StoryBeatType[];
  /** Minimum decay weight for story beat (0-1, default 0.3) */
  storyBeatMinWeight?: number;

  /** Debt tension level (escalating) */
  debtTension?: DebtTension | DebtTension[];
  /** Amount player owes this NPC */
  playerOwesMe?: { min?: number; max?: number };

  /** Rescue history */
  iRescuedPlayer?: { minCount?: number };
  /** Rescued player within last 3 runs */
  iRescuedPlayerRecently?: boolean;
}

export interface ChatbaseMetrics {
  /** Interest score 0-100 from simulation */
  interestScore: number;
  /** Source of this entry */
  source: 'eternal_sim' | 'chatter_sim' | 'manual' | 'player_sim' | 'pantheon_sim';
  /** If reclassified from original pool */
  originalPool?: string;
  /** Runtime hit count (updated during gameplay) */
  hitCount?: number;
  /** Last time this was used (timestamp) */
  lastHit?: number;
  /** Whether this is a hand-reviewed canonical response */
  isCanonical?: boolean;
}

export interface ChatbaseMetadata {
  /** Path to source log file */
  extractedFrom: string;
  /** Simulation day (for eternal logs) */
  extractedDay?: number;
  /** Conversation turn (for chatter logs) */
  extractedTurn?: number;
  /** Extraction timestamp */
  extractedAt: string;
  /** Schema version for migrations */
  version: number;
  /** The model the run asked for. Absent before November 22, 2026, when no run recorded it. */
  model?: string;
}

// ============================================
// Context Hashing - For Lookup Keys
// ============================================

/**
 * Coarse-grained context key for chatbase lookups.
 * Uses buckets instead of exact values to increase cache hit rates.
 */
export interface ChatbaseContextKey {
  /** NPC identifier */
  npcSlug: string;

  /** Mood bucket (quantized from MoodType) */
  moodBucket: MoodBucket;

  /** Respect bucket (-100 to 100 quantized) */
  respectBucket: RelationshipBucket;

  /** Trust bucket (-100 to 100 quantized) */
  trustBucket: TrustBucket;

  /** Familiarity bucket (0 to 100 quantized) */
  familiarityBucket: FamiliarityBucket;

  /** Current topic category */
  topicCategory: TopicCategory | 'none';

  /** Topic depth bucket */
  topicDepth: 'shallow' | 'medium' | 'deep';

  /** Thread tension bucket */
  threadTensionBucket: TensionBucket;

  /** Current behavioral state */
  behavioralState: BehavioralState;

  /** Response pool being requested */
  pool: TemplatePool;

  /** Optional recent event for reactive responses */
  recentEvent?: string;
}

export type MoodBucket = 'hostile' | 'negative' | 'neutral' | 'positive' | 'generous';
export type RelationshipBucket = 'hate' | 'dislike' | 'neutral' | 'like' | 'revere';
export type TrustBucket = 'betrayed' | 'wary' | 'neutral' | 'trusted' | 'confidant';
export type FamiliarityBucket = 'stranger' | 'acquaintance' | 'familiar' | 'friend';
export type TensionBucket = 'calm' | 'mild' | 'tense' | 'volatile';

// ============================================
// Lookup Result
// ============================================

export interface ChatbaseLookupResult {
  /** How the response was obtained */
  source: 'chatbase' | 'mcts' | 'template' | 'none';

  /** The selected entry (if found) */
  entry: ChatbaseEntry | null;

  /** Confidence in this selection 0-1 */
  confidence: number;

  /** The lookup key used */
  key?: string;

  /** Whether this was a fuzzy match */
  fuzzyMatch?: boolean;

  /** Alternative entries considered */
  alternatives?: ChatbaseEntry[];
}

// ============================================
// Storage Structures
// ============================================

export interface ChatbaseManifest {
  /** Schema version */
  version: string;

  /** When chatbase was created */
  createdAt: string;

  /** When chatbase was last updated */
  lastUpdated: string;

  /** Source information */
  sources: {
    eternalLogDirs: string[];
    chatterLogDirs: string[];
    playerSimDirs?: string[];
    pantheonSimDirs?: string[];
    totalDaysProcessed: number;
    totalConversationsProcessed: number;
  };

  /** Statistics */
  stats: {
    totalEntries: number;
    entriesBySpeaker: Record<string, number>;
    entriesByPool: Record<string, number>;
    entriesByMood: Record<string, number>;
    averageInterestScore: number;
    deduplicationRatio: number;
    canonicalCount: number;
  };

  /** Index file references */
  indexes: Array<{
    name: string;
    type: 'by-speaker' | 'by-pool' | 'by-mood' | 'by-context';
    entryCount: number;
    path: string;
  }>;
}

export interface ChatbaseNPCFile {
  /** NPC identification */
  npc: {
    slug: string;
    name: string;
    category: NPCCategory;
  };

  /** Total entries for this NPC */
  entryCount: number;

  /** Pool distribution */
  pools: Record<string, number>;

  /** Mood distribution */
  moods: Record<string, number>;

  /** All entries */
  entries: ChatbaseEntry[];
}

// ============================================
// Lookup Engine Config
// ============================================

export interface ChatbaseLookupConfig {
  /** Enable/disable the lookup system */
  enabled: boolean;

  /** Minimum confidence to accept a chatbase hit (0-1) */
  minConfidence: number;

  /** Whether to store MCTS results back to chatbase */
  learningEnabled: boolean;

  /** Max entries before pruning */
  maxEntries: number;

  /** Prune entries with fewer hits than this */
  minHitCountForRetention: number;

  /** Use alternatives for variety (weighted random) */
  useAlternatives: boolean;

  /** Fallback to MCTS when no chatbase hit */
  fallbackToMCTS: boolean;

  /** Fallback to template selection when no chatbase hit */
  fallbackToTemplates: boolean;

  /** MCTS search time for fallback (ms) */
  mctsTimeMs: number;
}

export const DEFAULT_CHATBASE_CONFIG: ChatbaseLookupConfig = {
  enabled: true,
  minConfidence: 0.7,
  learningEnabled: false,
  maxEntries: 10000,
  minHitCountForRetention: 3,
  useAlternatives: true,
  fallbackToMCTS: true,
  fallbackToTemplates: true,
  mctsTimeMs: 100,
};

// ============================================
// Bucket Quantization Helpers
// ============================================

/**
 * Generate content hash for deduplication
 */
export function hashContent(speaker: string, text: string, target?: string): string {
  const normalized = `${speaker}:${text.toLowerCase().trim()}:${target || ''}`;
  // Simple hash - sufficient for deduplication
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    const char = normalized.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36);
}

// ============================================
// Pool Classification Keywords
// ============================================

export const POOL_KEYWORDS: Record<string, string[]> = {
  gamblingTrashTalk: ['dice', 'roll', 'bet', 'ante', 'gold', 'gamble', 'luck', 'ceelo', 'cee-lo'],
  gamblingBrag: ['won', 'victory', 'beat', 'destroyed', 'easy', 'streak', 'taking your'],
  gamblingFrustration: ['lost', 'rigged', 'cursed', 'cold dice', 'unfair', 'cheating'],
  threat: ['pay', 'owe', 'debt', 'consequence', 'warning', 'will regret', 'don\'t forget'],
  lore: ['void', 'sphere', 'death', 'eternal', 'cycle', 'respawn', 'die-rector', 'pantheon'],
  gossip: ['heard', 'word is', 'someone', 'apparently', 'rumor', 'they say', 'between us'],
  greeting: ['hello', 'greetings', 'ah,', 'welcome', 'good to see', 'you\'re back'],
  reaction: ['interesting', 'noticed', 'observed', 'curious', 'hmm', 'I see'],
  salesPitch: ['deal', 'offer', 'buy', 'sell', 'trade', 'price', 'discount', 'special'],
  challenge: ['dare', 'prove', 'show me', 'test', 'worthy', 'coward'],
  hint: ['careful', 'watch out', 'tip', 'advice', 'secret', 'between you and me'],
};

export const MOOD_KEYWORDS: Record<MoodType, string[]> = {
  threatening: ['warning', 'pay', 'owe', 'consequence', 'death', 'regret', 'suffer'],
  amused: ['hah', 'delightful', 'fun', 'entertain', 'adorable', 'amusing', 'heh'],
  annoyed: ['again', 'tired', 'enough', 'stop', 'waste', 'bother'],
  pleased: ['excellent', 'good', 'satisfactory', 'nice', 'pleased', 'happy'],
  curious: ['interesting', 'fascinating', 'wonder', 'curious', 'intriguing'],
  cryptic: ['perhaps', 'mysteries', 'secrets', 'veil', 'shadows', 'riddle'],
  generous: ['gift', 'free', 'take this', 'on me', 'no charge', 'yours'],
  fearful: ['scared', 'afraid', 'worry', 'danger', 'flee', 'hide'],
  neutral: [],
  angry: ['fury', 'rage', 'destroy', 'hate', 'damn', 'curse'],
  scared: ['help', 'run', 'terror', 'please', 'no no', 'don\'t'],
  sad: ['sorry', 'loss', 'miss', 'gone', 'mourn', 'weep'],
  grateful: ['thank', 'appreciate', 'grateful', 'blessing', 'kind', 'generous'],
};

/**
 * Classify text into a pool using keyword matching
 */
export function classifyPool(text: string, defaultPool: TemplatePool = 'reaction'): TemplatePool {
  const lowerText = text.toLowerCase();

  let bestPool = defaultPool;
  let bestScore = 0;

  for (const [pool, keywords] of Object.entries(POOL_KEYWORDS)) {
    let score = 0;
    for (const keyword of keywords) {
      if (lowerText.includes(keyword)) {
        score++;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestPool = pool as TemplatePool;
    }
  }

  return bestPool;
}

/**
 * Infer mood from text using keyword matching
 */
export function inferMood(text: string, defaultMood: MoodType = 'neutral'): MoodType {
  const lowerText = text.toLowerCase();

  let bestMood = defaultMood;
  let bestScore = 0;

  for (const [mood, keywords] of Object.entries(MOOD_KEYWORDS)) {
    let score = 0;
    for (const keyword of keywords) {
      if (lowerText.includes(keyword)) {
        score++;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestMood = mood as MoodType;
    }
  }

  return bestMood;
}
