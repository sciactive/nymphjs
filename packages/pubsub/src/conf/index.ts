/**
 * Nymph PubSub Config
 */
export interface Config {
  /**
   * A secret key used to verify authenticity of publish messages.
   *
   * It should be long, cryptographically secure, and only known to you. You
   * should probably also rotate it often.
   */
  publishKey: string;
  /**
   * Determine whether a client's origin is allowed to connect.
   */
  originIsAllowed: (origin: string | undefined) => boolean;
  /**
   * The URLs of the PubSub servers to directly publish to. These servers are
   * how this host will enter the PubSub network. If you only have one PubSub
   * server, it should be listed here (unless you use Redis).
   */
  entries: string[];
  /**
   * The URLs of additional PubSub servers to relay publishes to. If this host
   * is a PubSub server, these servers are how it will continue into your PubSub
   * network.
   */
  relays: string[];
  /**
   * An optional Redis server to synchronize using Redis.
   *
   * If you use this option, you should leave both `entries` and `relays` empty.
   * PubSub publishers instead will use your Redis server to deliver any
   * messages to the appropriate PubSub servers.
   *
   * This has four huge advantages over an entries/relays network:
   *
   * - You can cluster a PubSub server that uses Redis (like with PM2).
   * - You can scale this much larger than an entries/relays network.
   * - PubSub servers can be added and removed without affecting the network.
   * - PubSub servers only listen for entities and UIDs they have subscribed.
   *
   * An entries/relays setup can probably only scale to a few dozen hosts before
   * your network traffic will start to get congested. A Redis backed network
   * should be able to scale to hundreds of PubSub servers.
   *
   * You can also add additional Redis backed PubSub servers without needing to
   * tell any other PubSub servers about it.
   *
   * **Important:** DO NOT open your Redis server to the internet. If something
   * has access to your Redis server, it can see all entity publishes, including
   * user accounts. Keep your Redis server accessible only to your private
   * network.
   */
  redisUrl: string | null;
  /**
   * The username for your Redis server.
   */
  redisUsername: string | null;
  /**
   * The password for your Redis server.
   */
  redisPassword: string | null;
  /**
   * Allow clients to request to be notified when other clients subscribe to the
   * same queries.
   */
  broadcastCounts: boolean;
  /**
   * How often the server sends a ping to all connected clients.
   *
   * This also controls how long they have to send back a pong before they are
   * considered unresponsive.
   */
  heartbeatInterval: number;
  /**
   * Function to log PubSub info/error messages.
   */
  logger: (...args: any[]) => void;
}

import defaults from './defaults.js';
export { defaults as ConfigDefaults };
