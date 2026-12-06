/**
 * NPC Types
 *
 * Enhanced NPC configuration types that extend the base personality system
 * with behavioral archetypes, goals, and game-specific attributes.
 */

import type { NPCIdentity, NPCCategory, MoodType, TemplatePool, ResponseTemplate } from '../core/types';

// The personality vocabulary the definitions and the chatbase use. The
// behavior engine that ran on it (state machines, quirk application, affinity
// math) had no caller and was deleted on September 30, 2026; git history has
// src/personality/.

export type BehavioralState =
  | 'idle'           // Default, nothing happening
  | 'alert'          // Something got attention
  | 'engaged'        // In active conversation
  | 'trading'        // Actively trading
  | 'threatened'     // Perceives danger
  | 'aggressive'     // Ready to attack
  | 'fleeing'        // Trying to escape
  | 'guarded'        // Defensive posture
  | 'friendly'       // Open and helpful
  | 'scheming'       // Planning something
  | 'distressed'     // Emotional state
  | 'celebrating'    // Happy event
  | 'mourning'       // Sad event
  | 'suspicious'     // Doesn't trust situation
  | 'cautious';      // Being careful

export type BehavioralArchetype =
  | 'predator'       // Hunts and threatens
  | 'prey'           // Avoids and flees
  | 'merchant'       // Trade-focused
  | 'guardian'       // Protective
  | 'trickster'      // Unpredictable
  | 'sage'           // Knowledge-keeper
  | 'warrior'        // Combat-ready
  | 'diplomat'       // Peaceful resolver
  | 'opportunist'    // Self-serving
  | 'loyalist';      // Group-focused

export type QuirkType =
  | 'verbal_tic'        // Repeats certain words/phrases
  | 'physical_habit'    // Does specific actions
  | 'obsession'         // Fixated on a topic
  | 'phobia'            // Avoids certain things
  | 'ritual'            // Performs specific routines
  | 'collection'        // Collects/mentions specific items
  | 'catchphrase'       // Has signature lines
  | 'reference'         // Always references something
  | 'contradiction'     // Says one thing, does another
  | 'speech_pattern';   // Distinctive way of speaking

export interface Quirk {
  type: QuirkType;
  id?: string;
  description: string;
  frequency?: number; // 0-1, how often it manifests
  textInserts?: string[]; // Text to randomly insert
  moodEffect?: Partial<Record<MoodType, number>>; // How it affects mood display
  modifier?: {
    poolBonus?: Partial<Record<string, number>>;
    moodShift?: MoodType;
  };
}

export type TriggerType =
  | 'topic'           // Specific subject matter
  | 'topic_mention'   // When topic is mentioned
  | 'npc_mention'     // When specific NPC is mentioned
  | 'category'        // When interacting with NPC category
  | 'keyword'         // Specific words in conversation
  | 'event'           // Game events
  | 'memory'          // Past interactions referenced
  | 'compliment'      // Being praised
  | 'insult'          // Being criticized
  | 'question'        // Being asked about something
  | 'player_action'   // Player does something
  | 'stat_threshold'  // Player stat crosses threshold
  | 'challenge';      // Player challenges NPC

export interface EmotionalTrigger {
  type: TriggerType;
  id?: string;
  description?: string;
  trigger?: string | string[];
  keywords?: string[];
  response?: string;
  intensity?: number; // 1-10, can be at top level or in reaction
  threshold?: {
    stat: string;
    value: number;
    comparison?: 'gt' | 'lt' | 'eq';
  };
  reaction?: {
    moodShift?: MoodType;
    intensity?: number; // 1-10
    responsePool?: string; // Force specific template pool
    statEffects?: Array<{ stat: string; change: number }>;
  };
  cooldown?: number; // Turns before can trigger again
}

// Folded from social/conversation-threading.ts when the conversation engine was
// deleted (2026-09-19). Only the definitions and the chatbase types use them.
export type TopicCategory =
  | 'greeting'       // Initial pleasantries
  | 'business'       // Trade, deals, transactions
  | 'personal'       // About self or others
  | 'lore'           // World history, backstory
  | 'threat'         // Hostile exchanges
  | 'alliance'       // Cooperation discussions
  | 'gossip'         // Third-party information
  | 'philosophy'     // Abstract concepts
  | 'practical'      // Survival, tactics
  | 'humor'          // Jokes, banter
  | 'emotional'      // Feelings, trauma
  | 'game_meta'      // About the game itself
  | 'challenge'      // Challenging player
  | 'chaos'          // Chaotic topics
  | 'boring'         // Mundane topics
  // Extended NPC-specific topics
  | 'stealth' | 'combat' | 'loud' | 'investigation' | 'infernus'
  | 'deception' | 'time' | 'speed' | 'slowness' | 'void'
  | 'normality' | 'ignorance' | 'gambling' | 'royalty' | 'disrespect';

export interface TopicAffinity {
  preferred: TopicCategory[];
  avoided: TopicCategory[];
  expertise: TopicCategory[];
  triggers: TopicCategory[];  // Topics that provoke strong reactions
}

// Stub type for removed search modules (MVP cleanup)
export interface NPCGoal {
  type: string;
  priority: number;
  target?: string;
  description?: string;
  targetMood?: string;
  conditions?: Array<{ type: string; comparison: string; value: number }>;
}

// ============================================
// Enhanced NPC Configuration
// ============================================

export interface EnhancedNPCConfig {
  // Identity
  identity: NPCIdentity;

  // Behavioral archetype
  archetype: BehavioralArchetype;

  // Base personality traits
  sociability: number;  // 0-1, tendency to initiate conversation
  defaultMood: MoodType;

  // Response weights by pool type
  basePoolWeights: Partial<Record<TemplatePool, number>>;

  // Templates for this NPC
  templates: ResponseTemplate[];

  // Enhanced features
  quirks: Quirk[];
  triggers: EmotionalTrigger[];
  topicAffinity: TopicAffinity;

  // Goals and objectives
  primaryGoals: NPCGoal[];
  secondaryGoals: NPCGoal[];

  // Game-specific attributes
  gameAttributes: NPCGameAttributes;
}

export interface NPCGameAttributes {
  // Shop/trade related
  isShopkeeper: boolean;
  tradeItems?: string[];
  priceModifier?: number;

  // Location info
  preferredLocations?: string[];
  homeLocation?: string;

  // Combat/encounter related
  threatLevel?: number;  // 0-10
  canBeFought?: boolean;

  // Lore/story flags
  isMainCharacter?: boolean;
  questGiver?: boolean;
  knowledgeDomains?: string[];

  // Sprite/visual info
  spriteKey?: string;
  portraitKey?: string;
}

// ============================================
// NPC Category Defaults
// ============================================

export const CATEGORY_DEFAULTS: Record<NPCCategory, Partial<EnhancedNPCConfig>> = {
  pantheon: {
    archetype: 'predator',
    sociability: 0.3,
    defaultMood: 'neutral',
    topicAffinity: {
      preferred: ['lore', 'threat', 'game_meta', 'philosophy'],
      avoided: ['alliance', 'personal'],
      expertise: ['lore', 'game_meta'],
      triggers: ['alliance', 'emotional'],
    },
    gameAttributes: {
      isShopkeeper: false,
      threatLevel: 8,
      canBeFought: true,
      isMainCharacter: true,
    },
  },
  wanderers: {
    archetype: 'merchant',
    sociability: 0.7,
    defaultMood: 'pleased',
    topicAffinity: {
      preferred: ['business', 'gossip', 'practical', 'humor'],
      avoided: ['threat', 'emotional'],
      expertise: ['business', 'practical'],
      triggers: ['threat', 'lore'],
    },
    gameAttributes: {
      isShopkeeper: true,
      threatLevel: 2,
      canBeFought: false,
    },
  },
  travelers: {
    archetype: 'diplomat',
    sociability: 0.6,
    defaultMood: 'curious',
    topicAffinity: {
      preferred: ['alliance', 'practical', 'personal', 'gossip'],
      avoided: ['lore', 'philosophy'],
      expertise: ['practical', 'alliance'],
      triggers: ['threat', 'philosophy'],
    },
    gameAttributes: {
      isShopkeeper: false,
      threatLevel: 4,
      canBeFought: true,
    },
  },
  shop: {
    archetype: 'merchant',
    sociability: 0.8,
    defaultMood: 'pleased',
    topicAffinity: {
      preferred: ['business', 'gossip'],
      avoided: ['threat', 'philosophy'],
      expertise: ['business'],
      triggers: ['threat'],
    },
    gameAttributes: {
      isShopkeeper: true,
      threatLevel: 1,
      canBeFought: false,
    },
  },
};

// ============================================
// NPC Registry Entry
// ============================================

export interface NPCRegistryEntry {
  config: EnhancedNPCConfig;
  active: boolean;
  lastSeen?: number;  // Turn number when last seen
  currentLocation?: string;
}

// ============================================
// Factory Functions
// ============================================
