import type { Room } from './room.js';
import type { AILimiter } from './limiter.js';
import type { CreationLimiter } from './creation-limiter.js';
import type { CreationLimitConfig } from '../../src/server/creation-limits.js';

export interface Env extends CreationLimitConfig {
  ROOMS: DurableObjectNamespace<Room>;
  AI_LIMITER: DurableObjectNamespace<AILimiter>;
  CREATION_LIMITER: DurableObjectNamespace<CreationLimiter>;
  OPENROUTER_API_KEY?: string;
  OPENROUTER_MODEL?: string;
  AI_ENABLED?: string;
  AI_ROOM_REQUESTS_PER_HOUR?: string;
  AI_REQUESTS_PER_HOUR?: string;
}
