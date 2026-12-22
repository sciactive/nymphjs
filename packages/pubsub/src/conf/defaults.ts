import type { Config } from './index.js';

export default {
  publishKey: '',
  originIsAllowed: () => {
    throw new Error(
      'You must provide a "originIsAllowed" function to PubSub config to determine if client origin is allowed.',
    );
  },
  entries: [],
  relays: [],
  redisUrl: null,
  redisUsername: null,
  redisPassword: null,
  broadcastCounts: false,
  heartbeatInterval: 30000,
  logger: (type: 'info' | 'log' | 'error', ...args: any[]) =>
    console[type](...args),
} as Config;
