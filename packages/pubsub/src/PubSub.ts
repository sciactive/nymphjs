import type { IncomingMessage } from 'node:http';
import {
  Nymph,
  Entity,
  EntityConstructor,
  EntityInterface,
  Options,
  Selector,
  SerializedEntityData,
  classNamesToEntityConstructors,
  referencesToEntities,
  entityConstructorsToClassNames,
  entitiesToReferences,
  clearSearchRestrictedData,
} from '@nymphjs/nymph';
import jwt from 'jsonwebtoken';
import { WebSocket, type WebSocketServer } from 'ws';
import { createClient, type RedisClientType } from 'redis';
import { difference } from 'lodash-es';

import { Config, ConfigDefaults as defaults } from './conf/index.js';
import type {
  QuerySubscriptionData,
  AuthenticateMessageData,
  QuerySubscribeMessageData,
  UidSubscribeMessageData,
  SubscribeMessageData,
  PublishEntityMessageData,
  PublishUidMessageData,
  PublishMessageData,
  MessageData,
} from './PubSub.types.js';

/**
 * A publish/subscribe server for Nymph.
 *
 * Written by Hunter Perrin for SciActive.
 *
 * @author Hunter Perrin <hperrin@port87.com>
 * @copyright SciActive Inc
 * @see http://nymph.io/
 */
export default class PubSub {
  /**
   * The Nymph instance.
   */
  public nymph: Nymph;

  /**
   * The PubSub config.
   */
  public config: Config;

  /**
   * The WebSocket server.
   */
  public server: WebSocketServer;

  private sessions = new Map<
    WebSocket,
    { authToken: string; switchToken?: string }
  >();
  private remoteAddresses = new Map<WebSocket, string | undefined>();
  private heartbeatAlive = new Map<WebSocket, boolean>();
  protected querySubs: {
    [etype: string]: {
      [query: string]: Map<WebSocket, QuerySubscriptionData>;
    };
  } = {};
  protected uidSubs: {
    [uidName: string]: Map<WebSocket, { count: boolean }>;
  } = {};
  protected outgoingClientMessages = new Map<
    WebSocket,
    { subscription: QuerySubscriptionData; publish: PublishEntityMessageData }[]
  >();
  protected outgoingClientMessagesTimeout: NodeJS.Immediate | null = null;
  protected static transactionPublishes: {
    nymph: Nymph;
    payload: string;
    config: Config;
    channels: string[];
  }[] = [];

  /**
   * An optional Redis connection.
   */
  public redis?: RedisClientType<{}, {}, {}, 3, {}>;

  /**
   * Keeps track of Redis subscriptions.
   */
  private redisSubscriptions: {
    [k: string]: (msg: string, channel: string) => unknown;
  } = {};

  /**
   * Resolved when Redis is ready (or already resolved without Redis).
   */
  private readyForSubscriptions = Promise.resolve();

  public static initPublisher(config: Partial<Config>, nymph: Nymph) {
    const configWithDefaults: Config = { ...defaults, ...config };
    const unsubscribers: (() => boolean)[] = [];

    if (configWithDefaults.publishKey === '') {
      throw new Error('You must provide a publish key.');
    }

    unsubscribers.push(
      nymph.on('beforeSaveEntity', async (enymph, entity) => {
        const guid = entity.guid;
        const EntityClass = entity.constructor as EntityConstructor;
        const etype = EntityClass.ETYPE;

        if (!EntityClass.pubSubEnabled) {
          return;
        }

        const off = enymph.on('afterSaveEntity', async (curNymph, result) => {
          off();
          off2();
          if (!(await result)) {
            return;
          }
          const payload = JSON.stringify({
            action: 'publish',
            event: guid == null ? 'create' : 'update',
            guid: entity.guid,
            entity: entity.toJSON(),
            etype: etype,
          });
          this.transactionPublishes.push({
            nymph: curNymph,
            payload,
            config: configWithDefaults,
            channels: [`entity:${etype}`],
          });
          await this.publishTransactionPublishes(curNymph);
        });
        const off2 = enymph.on('failedSaveEntity', async () => {
          off();
          off2();
        });
      }),
    );

    unsubscribers.push(
      nymph.on('beforeDeleteEntity', async (enymph, entity) => {
        const guid = entity.guid;
        const EntityClass = entity.constructor as EntityConstructor;
        const etype = EntityClass.ETYPE;

        if (!EntityClass.pubSubEnabled) {
          return;
        }

        const off = enymph.on('afterDeleteEntity', async (curNymph, result) => {
          off();
          off2();
          if (!(await result)) {
            return;
          }
          const payload = JSON.stringify({
            action: 'publish',
            event: 'delete',
            guid: guid,
            etype: etype,
          });
          this.transactionPublishes.push({
            nymph: curNymph,
            payload,
            config: configWithDefaults,
            channels: [`entity:${etype}`],
          });
          await this.publishTransactionPublishes(curNymph);
        });
        const off2 = enymph.on('failedDeleteEntity', async () => {
          off();
          off2();
        });
      }),
    );

    unsubscribers.push(
      nymph.on('beforeDeleteEntityByID', async (enymph, guid, className) => {
        try {
          const EntityClass = enymph.getEntityClass(className ?? 'Entity');
          const etype = EntityClass.ETYPE;

          if (!EntityClass.pubSubEnabled) {
            return;
          }

          const off = enymph.on(
            'afterDeleteEntityByID',
            async (curNymph, result) => {
              off();
              off2();
              if (!(await result)) {
                return;
              }
              const payload = JSON.stringify({
                action: 'publish',
                event: 'delete',
                guid: guid,
                etype: etype,
              });
              this.transactionPublishes.push({
                nymph: curNymph,
                payload,
                config: configWithDefaults,
                channels: [`entity:${etype}`],
              });
              await this.publishTransactionPublishes(curNymph);
            },
          );
          const off2 = enymph.on('failedDeleteEntityByID', async () => {
            off();
            off2();
          });
        } catch (e: any) {
          return;
        }
      }),
    );

    unsubscribers.push(
      nymph.on('beforeNewUID', async (enymph, name) => {
        const off = enymph.on('afterNewUID', async (curNymph, result) => {
          off();
          off2();
          const value = await result;
          if (value == null) {
            return;
          }
          const payload = JSON.stringify({
            action: 'publish',
            event: 'newUID',
            name: name,
            value: value,
          });
          this.transactionPublishes.push({
            nymph: curNymph,
            payload,
            config: configWithDefaults,
            channels: [`uid:${name}`],
          });
          await this.publishTransactionPublishes(curNymph);
        });
        const off2 = enymph.on('failedNewUID', async () => {
          off();
          off2();
        });
      }),
    );

    unsubscribers.push(
      nymph.on('beforeSetUID', async (enymph, name, value) => {
        const off = enymph.on('afterSetUID', async (curNymph, result) => {
          off();
          off2();
          if (!(await result)) {
            return;
          }
          const payload = JSON.stringify({
            action: 'publish',
            event: 'setUID',
            name: name,
            value: value,
          });
          this.transactionPublishes.push({
            nymph: curNymph,
            payload,
            config: configWithDefaults,
            channels: [`uid:${name}`],
          });
          await this.publishTransactionPublishes(curNymph);
        });
        const off2 = enymph.on('failedSetUID', async () => {
          off();
          off2();
        });
      }),
    );

    unsubscribers.push(
      nymph.on('beforeRenameUID', async (enymph, oldName, newName) => {
        const off = enymph.on('afterRenameUID', async (curNymph, result) => {
          off();
          off2();
          if (!(await result)) {
            return;
          }
          const payload = JSON.stringify({
            action: 'publish',
            event: 'renameUID',
            oldName: oldName,
            newName: newName,
          });
          this.transactionPublishes.push({
            nymph: curNymph,
            payload,
            config: configWithDefaults,
            channels: [`uid:${oldName}`, `uid:${newName}`],
          });
          await this.publishTransactionPublishes(curNymph);
        });
        const off2 = enymph.on('failedRenameUID', async () => {
          off();
          off2();
        });
      }),
    );

    unsubscribers.push(
      nymph.on('beforeDeleteUID', async (enymph, name) => {
        const off = enymph.on('afterDeleteUID', async (curNymph, result) => {
          off();
          off2();
          if (!(await result)) {
            return;
          }
          const payload = JSON.stringify({
            action: 'publish',
            event: 'deleteUID',
            name: name,
          });
          this.transactionPublishes.push({
            nymph: curNymph,
            payload,
            config: configWithDefaults,
            channels: [`uid:${name}`],
          });
          await this.publishTransactionPublishes(curNymph);
        });
        const off2 = enymph.on('failedDeleteUID', async () => {
          off();
          off2();
        });
      }),
    );

    unsubscribers.push(
      nymph.on('afterCommitTransaction', async (enymph, _name, result) => {
        if (result) {
          await this.publishTransactionPublishes(enymph);
        }
      }),
    );

    unsubscribers.push(
      nymph.on('afterRollbackTransaction', async (enymph) => {
        this.removeTransactionPublishes(enymph);
      }),
    );

    return () => {
      for (let unsubscribe of unsubscribers) {
        unsubscribe();
      }
      this.transactionPublishes = [];
    };
  }

  private static publish(
    publishes: { message: string; channels: string[] }[],
    config: Config,
  ) {
    for (let host of config.entries ?? []) {
      const client = new WebSocket(host, {
        protocol: 'nymph',
      });

      client.on('error', (error) => {
        if (config.logger) {
          config.logger(
            'error',
            new Date().toISOString(),
            `Publish connection failed. (${error.toString()}, ${host})`,
          );
        }
      });

      client.on('open', async () => {
        client.on('error', (error) => {
          if (config.logger) {
            config.logger(
              'error',
              new Date().toISOString(),
              `Publish connect error. (${error.toString()}, ${host})`,
            );
          }
        });

        for (let publish of publishes) {
          await new Promise<void>((resolve, reject) =>
            client.send(publish.message, (err) => {
              if (err) {
                if (config.logger) {
                  config.logger(
                    'error',
                    new Date().toISOString(),
                    `Publish send error. (${err.toString()}, ${host})`,
                  );
                }
                reject(err);
              }

              resolve();
            }),
          );
        }

        client.close();
      });
    }

    if (config.redisUrl) {
      const { redisUrl, redisUsername, redisPassword } = config;
      const client = createClient({
        url: redisUrl,
        username: redisUsername ?? undefined,
        password: redisPassword ?? undefined,
      });
      client.on('error', (err) => {
        if (config.logger) {
          config.logger(
            'error',
            new Date().toISOString(),
            `Redis client error. (${err})`,
          );
        }
      });
      client.connect().then(
        async () => {
          for (let publish of publishes) {
            for (let channel of publish.channels) {
              try {
                await client.publish(channel, publish.message);
              } catch (e: any) {
                if (config.logger) {
                  config.logger(
                    'error',
                    new Date().toISOString(),
                    `Redis publish error. (${e})`,
                  );
                }
              }
            }
          }
          try {
            await client.quit();
          } catch (e: any) {
            if (config.logger) {
              config.logger(
                'error',
                new Date().toISOString(),
                `Redis quit error. (${e})`,
              );
            }
          }
        },
        (err) => {
          if (config.logger) {
            config.logger(
              'error',
              new Date().toISOString(),
              `Redis connection error. (${err})`,
            );
          }
        },
      );
    }
  }

  private static isOrIsDescendant(parent: Nymph, child: Nymph) {
    let check: Nymph | null = child;
    while (check) {
      if (check === parent) {
        return true;
      }
      check = check.parent;
    }
    return false;
  }

  private static async publishTransactionPublishes(nymph: Nymph) {
    if (await nymph.inTransaction()) {
      // This instance is still in a transaction, so nothing gets published yet.
      return;
    }

    let notReadyTransactionPublishes: typeof this.transactionPublishes = [];
    let readyTransactionPublishes: typeof this.transactionPublishes = [];

    for (let publish of this.transactionPublishes) {
      if (
        !this.isOrIsDescendant(nymph, publish.nymph) ||
        (await publish.nymph.inTransaction())
      ) {
        notReadyTransactionPublishes.push(publish);
      } else {
        readyTransactionPublishes.push(publish);
      }
    }

    if (!readyTransactionPublishes.length) {
      return;
    }

    this.transactionPublishes = notReadyTransactionPublishes;

    let configMap = new Map<
      Config,
      { payload: string; channels: string[] }[]
    >();

    for (let publish of readyTransactionPublishes) {
      const arr = configMap.get(publish.config) || [];
      arr.push({ payload: publish.payload, channels: publish.channels });
      configMap.set(publish.config, arr);
    }

    const tokenMap: { [k: string]: string } = {};

    for (let [config, publishes] of configMap.entries()) {
      if (!(config.publishKey in tokenMap)) {
        tokenMap[config.publishKey] = jwt.sign(
          {
            iss: 'nymph',
            sub: 'publish',
            nbf: Math.floor(Date.now() / 1000),
            exp: Math.floor(Date.now() / 1000) + 60 * 30, // Good for 30 minutes.
          },
          config.publishKey,
        );
      }

      if (publishes.length === 1) {
        this.publish(
          [
            {
              message: JSON.stringify({
                ...JSON.parse(publishes[0].payload),
                token: tokenMap[config.publishKey],
              }),
              channels: publishes[0].channels,
            },
          ],
          config,
        );
      } else {
        // TODO: Figure out how to do multiple over Redis.
        // this.publish(
        //   JSON.stringify({
        //     action: 'multiple',
        //     messages: payloads.map((payload) => ({
        //       ...JSON.parse(payload),
        //       token: tokenMap[config.publishKey],
        //     })),
        //   }),
        //   config,
        // );

        this.publish(
          publishes.map((publish) => ({
            message: JSON.stringify({
              ...JSON.parse(publish.payload),
              token: tokenMap[config.publishKey],
            }),
            channels: publish.channels,
          })),
          config,
        );
      }
    }
  }

  private static removeTransactionPublishes(nymph: Nymph) {
    this.transactionPublishes = this.transactionPublishes.filter((publish) => {
      if (this.isOrIsDescendant(nymph, publish.nymph)) {
        return false;
      }
      return true;
    });
  }

  /**
   * Initialize Nymph PubSub.
   *
   * @param config The PubSub configuration.
   */
  public constructor(
    config: Partial<Config>,
    nymph: Nymph,
    server: WebSocketServer,
  ) {
    this.nymph = nymph;
    this.config = { ...defaults, ...config };
    this.server = server;

    if (this.config.publishKey === '') {
      throw new Error('You must provide a publish key.');
    }

    this.server.on('connection', this.handleRequest.bind(this));

    const interval = setInterval(() => {
      [...this.heartbeatAlive.keys()].forEach((ws) => {
        if (this.heartbeatAlive.get(ws) === false) {
          this.onClose(ws, 'Unresponsive client terminated.');
          return ws.terminate();
        }

        this.heartbeatAlive.set(ws, false);
        ws.ping();
      });
    }, this.config.heartbeatInterval);
    this.server.on('close', () => {
      clearInterval(interval);
    });

    this.readyForSubscriptions = new Promise((resolve, reject) => {
      if (!this.config.redisUrl) {
        resolve();
        return;
      }
      const { redisUrl, redisUsername, redisPassword } = this.config;
      this.redis = createClient({
        url: redisUrl,
        username: redisUsername ?? undefined,
        password: redisPassword ?? undefined,
      });
      this.redis.on('error', (err) => {
        if (this.config.logger) {
          this.config.logger(
            'error',
            new Date().toISOString(),
            `Redis client error. (${err})`,
          );
        }
      });
      this.redis.on('ready', async () => {
        if (this.config.logger) {
          this.config.logger(
            'info',
            new Date().toISOString(),
            `Redis client ready.`,
          );
        }
      });
      this.redis.on('reconnecting', async () => {
        if (this.config.logger) {
          this.config.logger(
            'info',
            new Date().toISOString(),
            `Redis client reconnecting...`,
          );
        }
      });
      this.redis.connect().then(
        () => resolve(),
        (err) => {
          if (this.config.logger) {
            this.config.logger(
              'error',
              new Date().toISOString(),
              `Could not connect to Redis server. Shutting down! (${err})`,
            );
          }
          this.close();
          reject();
        },
      );
    });
  }

  public close() {
    this.server.removeAllListeners();
    this.server.close();
    this.redis?.destroy();
  }

  public handleRequest(ws: WebSocket, request: IncomingMessage) {
    if (!this.config.originIsAllowed(request.headers.origin)) {
      // Make sure we only accept requests from an allowed origin
      request.socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      request.socket.destroy();
      this.config.logger(
        'log',
        new Date().toISOString(),
        'Client from origin ' +
          request.headers.origin +
          ' was kicked by the bouncer.',
      );
      return;
    }

    this.config.logger(
      'log',
      new Date().toISOString(),
      `Client joined the party! (${request.socket.remoteAddress}).`,
    );

    this.remoteAddresses.set(ws, request.socket.remoteAddress);

    this.heartbeatAlive.set(ws, true);
    ws.on('pong', () => {
      this.heartbeatAlive.set(ws, true);
    });

    ws.on('error', (err) => {
      this.onError(ws, err);
    });

    ws.on('message', (message, isBinary) => {
      if (isBinary) {
        throw new Error("This server doesn't accept binary messages.");
      }
      this.onMessage(ws, message.toString('utf8'));
    });

    ws.on('close', (_reasonCode, description) => {
      this.onClose(ws, description.toString('utf8'));
    });
  }

  /**
   * Handle a message from a client.
   */
  public async onMessage(ws: WebSocket, msg: string) {
    let data: MessageData;
    try {
      data = JSON.parse(msg);
    } catch (e: any) {
      // Ignore this invalid message.
      return;
    }
    if (
      !data.action ||
      [
        'authenticate',
        'subscribe',
        'unsubscribe',
        'publish',
        'multiple',
      ].indexOf(data.action) === -1
    ) {
      return;
    }
    const handleMessageData = async (data: MessageData, dontRelay = false) => {
      switch (data.action) {
        case 'authenticate':
          this.handleAuthentication(ws, data);
          break;
        case 'subscribe':
        case 'unsubscribe':
          await this.handleSubscription(ws, data);
          break;
        case 'publish':
          await this.handlePublish(data, `${this.remoteAddresses.get(ws)}`);
          if (!dontRelay) {
            // Relay the publish to other servers.
            this.relay(msg);
          }
          break;
        case 'multiple':
          for (let individual of data.messages) {
            await handleMessageData(
              individual,
              // These will be published with the multiple payload.
              individual.action === 'publish',
            );
          }
          if (data.messages.find((msg) => msg.action === 'publish') != null) {
            // Relay the publish to other servers.
            this.relay(msg);
          }
          break;
      }
    };
    try {
      await handleMessageData(data);
    } catch (e: any) {
      this.config.logger(
        'error',
        new Date().toISOString(),
        `Message handling error. (${e?.message})`,
      );
    }
  }

  public async onRedisPublish(msg: string, channel: string) {
    let data: MessageData;
    try {
      data = JSON.parse(msg);
    } catch (e: any) {
      // Ignore this invalid message.
      return;
    }
    if (!data.action || ['publish', 'multiple'].indexOf(data.action) === -1) {
      return;
    }
    const handleMessageData = async (data: MessageData, dontRelay = false) => {
      switch (data.action) {
        case 'publish':
          await this.handlePublish(data, `redis:${channel}`);
          if (!dontRelay) {
            // Relay the publish to other servers.
            this.relay(msg);
          }
          break;
        case 'multiple':
          for (let individual of data.messages) {
            await handleMessageData(
              individual,
              // These will be published with the multiple payload.
              individual.action === 'publish',
            );
          }
          if (data.messages.find((msg) => msg.action === 'publish') != null) {
            // Relay the publish to other servers.
            this.relay(msg);
          }
          break;
      }
    };
    try {
      await handleMessageData(data);
    } catch (e: any) {
      this.config.logger(
        'error',
        new Date().toISOString(),
        `Message handling error. (${e?.message})`,
      );
    }
  }

  /**
   * Clean up after users who leave.
   */
  public async onClose(ws: WebSocket, description: string) {
    this.config.logger(
      'log',
      new Date().toISOString(),
      `Client skedaddled. (${description}, ${this.remoteAddresses.get(ws)})`,
    );

    this.remoteAddresses.delete(ws);
    this.heartbeatAlive.delete(ws);
    this.outgoingClientMessages.delete(ws);

    let mess = 0;
    for (let curEtype in this.querySubs) {
      const curSubscriptions = this.querySubs[curEtype];
      for (let curQuery in curSubscriptions) {
        const curClients = curSubscriptions[curQuery];
        if (curClients.has(ws)) {
          curClients.delete(ws);

          const count = curClients.size;

          if (count === 0) {
            delete curSubscriptions[curQuery];
            if (Object.keys(this.querySubs[curEtype]).length === 0) {
              delete this.querySubs[curEtype];

              // Unsubscribe from the entity channel on Redis.
              const channel = `entity:${curEtype}`;
              if (this.redis && channel in this.redisSubscriptions) {
                delete this.redisSubscriptions[channel];
                try {
                  await this.redis?.unsubscribe(channel);
                } catch (e: any) {
                  this.config.logger(
                    'error',
                    new Date().toISOString(),
                    `Redis unsubscribe error. (${e?.message})`,
                  );
                }
              }
            }
          } else {
            if (this.config.broadcastCounts) {
              // Notify clients of the subscription count.
              for (let key of curClients.keys()) {
                const curData = curClients.get(key);
                if (curData && curData.count) {
                  key.send(
                    JSON.stringify({
                      query: curData.query,
                      count,
                    }),
                  );
                }
              }
            }
          }
          mess++;
        }
      }
    }

    for (let curUID in this.uidSubs) {
      const curClients = this.uidSubs[curUID];
      if (curClients.has(ws)) {
        curClients.delete(ws);

        const count = curClients.size;

        if (count === 0) {
          delete this.uidSubs[curUID];

          // Unsubscribe from the UID channel on Redis.
          const channel = `uid:${curUID}`;
          if (this.redis && channel in this.redisSubscriptions) {
            delete this.redisSubscriptions[channel];
            try {
              await this.redis?.unsubscribe(channel);
            } catch (e: any) {
              this.config.logger(
                'error',
                new Date().toISOString(),
                `Redis unsubscribe error. (${e?.message})`,
              );
            }
          }
        } else {
          if (this.config.broadcastCounts) {
            // Notify clients of the subscription count.
            for (const key of curClients.keys()) {
              const curData = curClients.get(key);
              if (curData && curData.count) {
                key.send(
                  JSON.stringify({
                    uid: curUID,
                    count,
                  }),
                );
              }
            }
          }
        }
        mess++;
      }
    }

    if (this.sessions.has(ws)) {
      this.sessions.delete(ws);
      mess++;
    }

    if (mess) {
      this.config.logger(
        'log',
        new Date().toISOString(),
        `Cleaned up client's mess. (${mess}, ${this.remoteAddresses.get(ws)})`,
      );
    }
  }

  public onError(ws: WebSocket, e: Error) {
    this.config.logger(
      'error',
      new Date().toISOString(),
      `An error occurred. (${e.message}, ${this.remoteAddresses.get(ws)})`,
    );
  }

  /**
   * Handle an authentication from a client.
   */
  private handleAuthentication(ws: WebSocket, data: AuthenticateMessageData) {
    // Save the user's auth token in session storage.
    const authToken = data.authToken || undefined;
    const switchToken = data.switchToken || undefined;
    if (authToken != null) {
      this.sessions.set(ws, { authToken, switchToken });
    } else if (this.sessions.has(ws)) {
      this.sessions.delete(ws);
    }
  }

  /**
   * Handle a subscribe or unsubscribe from a client.
   */
  private async handleSubscription(ws: WebSocket, data: SubscribeMessageData) {
    await this.readyForSubscriptions;

    try {
      if ('query' in data && data.query != null) {
        // Request is for a query.

        await this.handleSubscriptionQuery(ws, data);
      } else if (
        'uid' in data &&
        data.uid != null &&
        typeof data.uid == 'string'
      ) {
        // Request is for a UID.

        await this.handleSubscriptionUid(ws, data);
      }
    } catch (e: any) {
      if ('query' in data && data.query != null) {
        ws.send(JSON.stringify({ query: data.query, error: e.message }));
      } else if ('uid' in data && data.uid != null) {
        ws.send(JSON.stringify({ uid: data.uid, error: e.message }));
      } else {
        ws.send(JSON.stringify({ error: e.message }));
      }
    }
  }

  /**
   * Handle a subscribe or unsubscribe for a query from a client.
   */
  private async handleSubscriptionQuery(
    ws: WebSocket,
    data: QuerySubscribeMessageData,
    qrefParent?: {
      etype: string;
      query: string;
    },
  ) {
    let args: [Options, ...Selector[]] = JSON.parse(data.query);

    const serialArgs = JSON.stringify(args);
    let [clientOptions, ...selectors] = args;
    clientOptions = classNamesToEntityConstructors(
      this.nymph,
      clientOptions,
      true,
    );
    selectors = classNamesToEntityConstructors(
      this.nymph,
      referencesToEntities(selectors, this.nymph, false, true),
      true,
    );
    let EntityClass = clientOptions.class;
    if (EntityClass == null) {
      this.config.logger(
        'error',
        new Date().toISOString(),
        'Entity class not provided.',
      );
      return;
    }
    if (!EntityClass.clientEnabled) {
      this.config.logger(
        'error',
        new Date().toISOString(),
        'Entity class not client enabled.',
      );
      return;
    }
    try {
      ({ options: clientOptions, selectors } = clearSearchRestrictedData({
        options: clientOptions,
        selectors,
      }));
    } catch (e: any) {
      this.config.logger('error', new Date().toISOString(), e?.message);
      return;
    }
    const etype = EntityClass.ETYPE;
    const options: Options & { return: 'entity' } = {
      ...clientOptions,
      class: EntityClass,
      return: 'entity',
      source: 'client',
      skipAc: false,
    };
    // Find qref queries.
    const qrefQueries = this.findQRefQueries(...selectors);

    if (data.action === 'subscribe') {
      // Client is subscribing to a query.

      // First subscribe to qrefQueries, giving this one as a reference.
      for (const qrefQuery of qrefQueries) {
        let [options] = qrefQuery;
        // Check that all of the classes are client enabled.
        if (options.class == null || !options.class.clientEnabled) {
          this.config.logger(
            'error',
            new Date().toISOString(),
            'Qref entity class not provided or not client enabled.',
          );
          return;
        }
      }
      for (const qrefQuery of qrefQueries) {
        let [options, ...selectors] = qrefQuery;
        options = entityConstructorsToClassNames(options);
        selectors = entityConstructorsToClassNames(
          entitiesToReferences(selectors),
        );
        await this.handleSubscriptionQuery(
          ws,
          {
            action: 'subscribe',
            query: JSON.stringify([options, ...selectors]),
          },
          {
            etype,
            query: serialArgs,
          },
        );
      }

      // Now subscribe to this query.
      if (!(etype in this.querySubs)) {
        this.querySubs[etype] = {};
      }
      if (!(serialArgs in this.querySubs[etype])) {
        this.querySubs[etype][serialArgs] = new Map();
      }

      // Subscribe to the entity channel on Redis.
      const channel = `entity:${etype}`;
      if (this.redis && !(channel in this.redisSubscriptions)) {
        this.redisSubscriptions[channel] = this.onRedisPublish.bind(this);
        await this.redis.subscribe(channel, this.redisSubscriptions[channel]);
      }

      let authToken = null;
      let switchToken = null;
      if (this.sessions.has(ws)) {
        const session = this.sessions.get(ws);
        authToken = session?.authToken;
        switchToken = session?.switchToken;
      }
      const nymph = this.nymph.clone();
      if (nymph.tilmeld != null && authToken != null) {
        const { user, extract: authExtract } = await nymph.tilmeld.extractToken(
          authToken,
          true,
        );
        if (user && authExtract != null && !authExtract.switch) {
          if (switchToken != null) {
            const { user: switchUser, extract: switchExtract } =
              await nymph.tilmeld.extractToken(switchToken, false);
            if (
              switchUser &&
              switchExtract != null &&
              switchExtract.switch &&
              switchExtract.sub === user.guid
            ) {
              // Log in the switchUser for access controls.
              await nymph.tilmeld.fillSession(switchUser);
            }
          } else {
            // Log in the user for access controls.
            await nymph.tilmeld.fillSession(user);
          }
        }
      }

      let entities: EntityInterface[] = [];
      let sendEntities = false;
      const existingSub = this.querySubs[etype][serialArgs].get(ws);
      if (existingSub) {
        if (qrefParent) {
          existingSub.qrefParents.push(qrefParent);
        }
        if (!qrefParent && !existingSub.direct) {
          existingSub.direct = true;
        }
        if (data.count && !existingSub.count) {
          existingSub.count = true;
        }
        sendEntities = existingSub.direct;
        if (sendEntities) {
          entities = existingSub.current.length
            ? await nymph.getEntities(
                { class: EntityClass, source: 'client', skipAc: false },
                { type: '|', guid: existingSub.current },
              )
            : [];
        }
      } else {
        entities = await nymph.getEntities(options, ...selectors);
        this.querySubs[etype][serialArgs].set(ws, {
          current: entities.map((e) => e.guid as string),
          query: data.query,
          qrefParents: qrefParent ? [qrefParent] : [],
          direct: !qrefParent,
          count: !!data.count,
        });
        sendEntities = !qrefParent;
      }

      if (sendEntities) {
        // Notify the client of the current value.
        ws.send(
          JSON.stringify({
            query: data.query,
            set: true,
            data: entities,
          }),
        );
      }

      if (nymph.tilmeld != null && authToken != null) {
        // Clear the user that was temporarily logged in.
        nymph.tilmeld.clearSession();
      }
      this.config.logger(
        'log',
        new Date().toISOString(),
        `Client subscribed to a query! (${serialArgs}, ${this.remoteAddresses.get(ws)})`,
      );

      if (this.config.broadcastCounts) {
        // Notify clients of the subscription count.
        const count = this.querySubs[etype][serialArgs].size;
        for (let key of this.querySubs[etype][serialArgs].keys()) {
          const curData = this.querySubs[etype][serialArgs].get(key);
          if (curData && curData.count) {
            key.send(
              JSON.stringify({
                query: curData.query,
                count,
              }),
            );
          }
        }
      }
    }

    if (data.action === 'unsubscribe') {
      // Client is unsubscribing from a query.

      // First unsubscribe from qrefQueries.
      for (const qrefQuery of qrefQueries) {
        let [options, ...selectors] = qrefQuery;
        options = entityConstructorsToClassNames(options);
        selectors = entityConstructorsToClassNames(
          entitiesToReferences(selectors),
        );
        await this.handleSubscriptionQuery(
          ws,
          {
            action: 'unsubscribe',
            query: JSON.stringify([options, ...selectors]),
          },
          {
            etype,
            query: serialArgs,
          },
        );
      }

      // Now unsubscribe from this query.
      if (!(etype in this.querySubs)) {
        return;
      }
      if (!(serialArgs in this.querySubs[etype])) {
        return;
      }
      if (!this.querySubs[etype][serialArgs].has(ws)) {
        return;
      }
      const existingSub = this.querySubs[etype][serialArgs].get(ws);
      if (existingSub) {
        if (qrefParent) {
          existingSub.qrefParents = existingSub.qrefParents.filter(
            (parent) =>
              !(
                qrefParent.etype === parent.etype &&
                qrefParent.query === parent.query
              ),
          );
        }
        if (!qrefParent) {
          existingSub.direct = false;
        }
        if (!existingSub.direct && !existingSub.qrefParents.length) {
          this.querySubs[etype][serialArgs].delete(ws);
        }
      }
      this.config.logger(
        'log',
        new Date().toISOString(),
        `Client unsubscribed from a query! (${serialArgs}, ${this.remoteAddresses.get(ws)})`,
      );

      const count = this.querySubs[etype][serialArgs].size;

      if (count === 0) {
        // No more subscribed clients.
        delete this.querySubs[etype][serialArgs];
        if (Object.keys(this.querySubs[etype]).length === 0) {
          delete this.querySubs[etype];
        }

        // Unsubscribe from the entity channel on Redis.
        const channel = `entity:${etype}`;
        if (this.redis && channel in this.redisSubscriptions) {
          delete this.redisSubscriptions[channel];
          try {
            await this.redis?.unsubscribe(channel);
          } catch (e: any) {
            this.config.logger(
              'error',
              new Date().toISOString(),
              `Redis unsubscribe error. (${e?.message})`,
            );
          }
        }

        return;
      }

      if (this.config.broadcastCounts) {
        // Notify clients of the subscription count.
        for (let key of this.querySubs[etype][serialArgs].keys()) {
          const curData = this.querySubs[etype][serialArgs].get(key);
          if (curData && curData.count) {
            key.send(
              JSON.stringify({
                query: curData.query,
                count,
              }),
            );
          }
        }
      }
    }
  }

  /**
   * Handle a subscribe or unsubscribe for a UID from a client.
   */
  private async handleSubscriptionUid(
    ws: WebSocket,
    data: UidSubscribeMessageData,
  ) {
    if (data.action === 'subscribe') {
      // Client is subscribing to a UID.
      if (!(data.uid in this.uidSubs)) {
        this.uidSubs[data.uid] = new Map();
      }
      this.uidSubs[data['uid']].set(ws, {
        count: !!data.count,
      });

      // Subscribe to the UID channel on Redis.
      const channel = `uid:${data.uid}`;
      if (this.redis && !(channel in this.redisSubscriptions)) {
        this.redisSubscriptions[channel] = this.onRedisPublish.bind(this);
        await this.redis.subscribe(channel, this.redisSubscriptions[channel]);
      }

      let authToken = null;
      let switchToken = null;
      if (this.sessions.has(ws)) {
        const session = this.sessions.get(ws);
        authToken = session?.authToken;
        switchToken = session?.switchToken;
      }
      const nymph = this.nymph.clone();
      if (nymph.tilmeld != null && authToken != null) {
        const { user, extract: authExtract } = await nymph.tilmeld.extractToken(
          authToken,
          true,
        );
        if (user && authExtract != null && !authExtract.switch) {
          if (switchToken != null) {
            const { user: switchUser, extract: switchExtract } =
              await nymph.tilmeld.extractToken(switchToken, false);
            if (
              switchUser &&
              switchExtract != null &&
              switchExtract.switch &&
              switchExtract.sub === user.guid
            ) {
              // Log in the switchUser for access controls.
              await nymph.tilmeld.fillSession(switchUser);
            }
          } else {
            // Log in the user for access controls.
            await nymph.tilmeld.fillSession(user);
          }
        }
      }

      // Notify the client of the current value.
      ws.send(
        JSON.stringify({
          uid: data.uid,
          set: true,
          data: await this.nymph.getUID(data.uid),
        }),
      );

      if (nymph.tilmeld != null && authToken != null) {
        // Clear the user that was temporarily logged in.
        nymph.tilmeld.clearSession();
      }

      this.config.logger(
        'log',
        new Date().toISOString(),
        `Client subscribed to a UID! (${data.uid}, ${this.remoteAddresses.get(ws)})`,
      );

      if (this.config.broadcastCounts) {
        // Notify clients of the subscription count.
        const count = this.uidSubs[data.uid].size;
        for (let key of this.uidSubs[data.uid].keys()) {
          const curData = this.uidSubs[data.uid].get(key);
          if (curData && curData.count) {
            key.send(
              JSON.stringify({
                uid: data.uid,
                count,
              }),
            );
          }
        }
      }
    }

    if (data.action === 'unsubscribe') {
      // Client is unsubscribing from a UID.
      if (!(data.uid in this.uidSubs)) {
        return;
      }
      if (!this.uidSubs[data.uid].has(ws)) {
        return;
      }
      this.uidSubs[data.uid].delete(ws);
      this.config.logger(
        'log',
        new Date().toISOString(),
        `Client unsubscribed from a UID! (${data.uid}, ${this.remoteAddresses.get(ws)})`,
      );

      const count = this.uidSubs[data.uid].size;

      if (count === 0) {
        // No more subscribed clients.
        delete this.uidSubs[data.uid];

        // Unsubscribe from the UID channel on Redis.
        const channel = `uid:${data.uid}`;
        if (this.redis && channel in this.redisSubscriptions) {
          delete this.redisSubscriptions[channel];
          try {
            await this.redis?.unsubscribe(channel);
          } catch (e: any) {
            this.config.logger(
              'error',
              new Date().toISOString(),
              `Redis unsubscribe error. (${e?.message})`,
            );
          }
        }

        return;
      }

      if (this.config.broadcastCounts) {
        // Notify clients of the subscription count.
        for (let key of this.uidSubs[data.uid].keys()) {
          const curData = this.uidSubs[data.uid].get(key);
          if (curData && curData.count) {
            key.send(
              JSON.stringify({
                uid: data.uid,
                count,
              }),
            );
          }
        }
      }
    }
  }

  /**
   * Handle a publish from a client.
   */
  private async handlePublish(data: PublishMessageData, remoteAddress: string) {
    if (!('token' in data) || data.token == null) {
      this.config.logger(
        'info',
        new Date().toISOString(),
        `Received a publish without a token, ignoring! (${remoteAddress})`,
      );
      return;
    }

    const payload = jwt.verify(data.token, this.config.publishKey, {
      issuer: 'nymph',
      subject: 'publish',
      clockTolerance: 60,
    });

    if (typeof payload === 'string') {
      this.config.logger(
        'info',
        new Date().toISOString(),
        `Received a publish with an invalid token, ignoring! (${payload}, ${remoteAddress})`,
      );
      return;
    }

    // Double check everything.
    const { sub, exp, nbf } = payload;
    if (sub !== 'publish' || nbf == null || exp == null) {
      this.config.logger(
        'info',
        new Date().toISOString(),
        `Received a publish with a malformed token, ignoring! (${remoteAddress})`,
      );
      return;
    }
    const issued = new Date(nbf * 1000);
    const expire = new Date(exp * 1000);
    if (
      expire.getTime() <= Date.now() ||
      issued.getTime() > Date.now() + 60000
    ) {
      this.config.logger(
        'info',
        new Date().toISOString(),
        `Received a publish with an untimely token, ignoring! (${remoteAddress})`,
      );
      return;
    }

    if (
      'guid' in data &&
      typeof data.guid === 'string' &&
      data.guid.match(/^[0-9a-f]{24}$/) &&
      (data.event === 'delete' ||
        ((data.event === 'create' || data.event === 'update') &&
          'entity' in data &&
          data.entity != null))
    ) {
      // Publish is an entity.

      await this.handlePublishEntity(data, remoteAddress);
    }

    if (
      (('name' in data && typeof data.name === 'string') ||
        ('oldName' in data &&
          typeof data.oldName === 'string' &&
          'newName' in data &&
          typeof data.newName === 'string')) &&
      ['newUID', 'setUID', 'renameUID', 'deleteUID'].indexOf(data.event) !== -1
    ) {
      // Publish is a UID.

      await this.handlePublishUid(data, remoteAddress);
    }
  }

  /**
   * Handle an entity publish from a client.
   */
  private async handlePublishEntity(
    data: PublishEntityMessageData,
    remoteAddress: string,
  ) {
    this.config.logger(
      'log',
      new Date().toISOString(),
      `Received an entity publish! (${data.guid}, ${data.event}, ${remoteAddress})`,
    );

    const etype = data.etype;

    if (!(etype in this.querySubs)) {
      return;
    }

    for (let curQuery in this.querySubs[etype]) {
      const curClients = this.querySubs[etype][curQuery];
      const updatedClients = new Set<WebSocket>();

      if (data.event === 'delete' || data.event === 'update') {
        // Check if it is in any client's currents.
        try {
          for (const curClient of curClients.keys()) {
            const curData = curClients.get(curClient);
            if (!curData) {
              continue;
            }
            if (curData.current.indexOf(data.guid) !== -1) {
              this.addOutgoingClientMessage(curClient, curData, data);
              updatedClients.add(curClient);
            }
          }
        } catch (e: any) {
          this.config.logger(
            'error',
            new Date().toISOString(),
            `Error checking for client updates! (${e?.message})`,
          );
        }
      }

      if ((data.event === 'create' || data.event === 'update') && data.entity) {
        // Check if it matches the query.
        try {
          let [clientOptions, ...selectors] = JSON.parse(curQuery);
          clientOptions = classNamesToEntityConstructors(
            this.nymph,
            clientOptions,
            true,
          );
          selectors = classNamesToEntityConstructors(
            this.nymph,
            referencesToEntities(selectors, this.nymph, false, true),
            true,
          );
          const EntityClass = clientOptions.class;
          if (EntityClass == null) {
            this.config.logger(
              'error',
              new Date().toISOString(),
              'Entity class not provided.',
            );
            return;
          }
          try {
            ({ options: clientOptions, selectors } = clearSearchRestrictedData({
              options: clientOptions,
              selectors,
            }));
          } catch (e: any) {
            this.config.logger('error', new Date().toISOString(), e?.message);
            return;
          }
          const qrefQueries = this.findQRefQueries(clientOptions, ...selectors);
          const entityJson = classNamesToEntityConstructors(
            this.nymph,
            referencesToEntities(data.entity, this.nymph, false, true),
            true,
          );
          const entityData = entityJson.data;
          entityData.cdate = entityJson.cdate;
          entityData.mdate = entityJson.mdate;
          const entitySData: SerializedEntityData = {};
          if (
            !(entityJson.class.prototype instanceof Entity) ||
            !entityJson.class.clientEnabled
          ) {
            this.config.logger(
              'error',
              new Date().toISOString(),
              `Received entity data class is not valid: ${data.entity.class}`,
            );
            return;
          }
          const DataEntityClass = entityJson.class as EntityConstructor;

          if (
            EntityClass.ETYPE === DataEntityClass.ETYPE &&
            (qrefQueries.length ||
              this.nymph.driver.checkData(
                EntityClass.ETYPE,
                entityData,
                entitySData,
                selectors,
                data.guid,
                entityJson.tags ?? [],
              ))
          ) {
            // It either matches the query, or there are qref queries.
            for (let curClient of curClients.keys()) {
              if (updatedClients.has(curClient)) {
                // The user was already notified. (Of an update.)
                continue;
              }

              const curData = curClients.get(curClient);
              if (!curData) {
                continue;
              }

              // If there are qref queries, we need to dive into the user's
              // current data and translate them before running checkData.
              if (qrefQueries.length) {
                const translatedSelectors = this.translateQRefSelectors(
                  curClient,
                  selectors,
                );
                if (
                  !this.nymph.driver.checkData(
                    EntityClass.ETYPE,
                    entityData,
                    entitySData,
                    translatedSelectors,
                    data.guid,
                    entityJson.tags ?? [],
                  )
                ) {
                  // The query doesn't match when the qref queries are filled.
                  continue;
                }
              }

              this.addOutgoingClientMessage(curClient, curData, data);
            }
          }
        } catch (e: any) {
          this.config.logger(
            'error',
            new Date().toISOString(),
            `Error checking for client updates! (${e?.message})`,
          );
        }
      }
    }
  }

  private addOutgoingClientMessage(
    curClient: WebSocket,
    curData: QuerySubscriptionData,
    data: PublishEntityMessageData,
  ) {
    const arr = this.outgoingClientMessages.get(curClient) || [];
    arr.push({ subscription: curData, publish: data });
    this.outgoingClientMessages.set(curClient, arr);

    if (this.outgoingClientMessagesTimeout) {
      clearImmediate(this.outgoingClientMessagesTimeout);
    }

    this.outgoingClientMessagesTimeout = setImmediate(async () => {
      try {
        await this.updateClients();
      } catch (e: any) {
        this.config.logger(
          'error',
          new Date().toISOString(),
          `Couldn't update clients! (${e?.message})`,
        );
      }
    });
  }

  private async updateClients() {
    const outgoingClientMessages = [...this.outgoingClientMessages.entries()];
    this.outgoingClientMessages.clear();

    for (let [curClient, entries] of outgoingClientMessages) {
      const queryMap: { [k: string]: typeof entries } = {};
      for (let entry of entries) {
        const arr = queryMap[entry.subscription.query] || [];
        arr.push(entry);
        queryMap[entry.subscription.query] = arr;
      }

      for (let [query, queryEntries] of Object.entries(queryMap)) {
        // Update currents list.
        let current: EntityInterface[];
        let authToken: string | undefined;
        let switchToken: string | undefined;
        const nymph = this.nymph.clone();
        try {
          const [clientOptions, ...clientSelectors] = JSON.parse(query);
          let options: Options = {
            ...clientOptions,
            class: classNamesToEntityConstructors(
              nymph,
              clientOptions.class,
              true,
            ),
            return: 'entity',
            source: 'client',
            skipAc: false,
          };
          let selectors = classNamesToEntityConstructors(
            nymph,
            referencesToEntities(clientSelectors, nymph, false, true),
            true,
          );
          const EntityClass = options.class;
          if (EntityClass == null) {
            this.config.logger(
              'error',
              new Date().toISOString(),
              'Entity class not provided.',
            );
            return;
          }
          ({ options, selectors } = clearSearchRestrictedData({
            options,
            selectors,
          }));
          if (this.sessions.has(curClient)) {
            const session = this.sessions.get(curClient);
            authToken = session?.authToken;
            switchToken = session?.switchToken;
          }
          if (nymph.tilmeld != null && authToken != null) {
            const { user, extract: authExtract } =
              await nymph.tilmeld.extractToken(authToken, true);
            if (user && authExtract != null && !authExtract.switch) {
              if (switchToken != null) {
                const { user: switchUser, extract: switchExtract } =
                  await nymph.tilmeld.extractToken(switchToken, false);
                if (
                  switchUser &&
                  switchExtract != null &&
                  switchExtract.switch &&
                  switchExtract.sub === user.guid
                ) {
                  // Log in the switchUser for access controls.
                  await nymph.tilmeld.fillSession(switchUser);
                }
              } else {
                // Log in the user for access controls.
                await nymph.tilmeld.fillSession(user);
              }
            }
          }
          current = await nymph.getEntities(options, ...selectors);
        } catch (e: any) {
          if (nymph.tilmeld != null) {
            nymph.tilmeld.clearSession();
          }
          this.config.logger(
            'error',
            new Date().toISOString(),
            `Error updating client! (${e?.message}, ${this.remoteAddresses.get(curClient)})`,
          );
          continue;
        }

        const entityMap = Object.fromEntries(
          current.map((entity) => [entity.guid, entity]),
        );
        // These are the current GUIDs for this set of subscriptions/publishes.
        const currentGuids = current.map((entity) => entity.guid ?? '');

        const clientUpdates: {
          query: string;
          removed?: string;
          added?: string;
          updated?: string;
          data?: any;
        }[] = [];

        for (let { subscription, publish } of queryEntries) {
          const removed = difference(subscription.current, currentGuids);
          const added = difference(currentGuids, subscription.current);

          if (subscription.direct) {
            for (let guid of removed) {
              // Notify subscriber.
              this.config.logger(
                'log',
                new Date().toISOString(),
                `Notifying client of removal! (${this.remoteAddresses.get(curClient)})`,
              );
              clientUpdates.push({
                query: subscription.query,
                removed: guid,
              });
            }

            for (let guid of added) {
              const entity = entityMap[guid];
              // Notify client.
              this.config.logger(
                'log',
                new Date().toISOString(),
                `Notifying client of new match! (${this.remoteAddresses.get(curClient)})`,
              );
              if (typeof entity.updateDataProtection === 'function') {
                entity.updateDataProtection();
              }
              clientUpdates.push({
                query: subscription.query,
                added: guid,
                data: entity.toJSON(),
              });
            }

            if (publish.event === 'update' && publish.guid in entityMap) {
              const entity = entityMap[publish.guid];
              // Notify subscriber.
              this.config.logger(
                'log',
                new Date().toISOString(),
                `Notifying client of update! (${this.remoteAddresses.get(curClient)})`,
              );
              if (typeof entity.updateDataProtection === 'function') {
                entity.updateDataProtection();
              }
              clientUpdates.push({
                query: subscription.query,
                updated: publish.guid,
                data: entity.toJSON(),
              });
            }
          }

          // Update subscription.
          subscription.current = currentGuids;

          if (nymph.tilmeld != null && authToken != null) {
            // Clear the user that was temporarily logged in.
            nymph.tilmeld.clearSession();
          }

          if (
            (removed.length || added.length) &&
            subscription.qrefParents.length
          ) {
            // All qref parents need to be rerun.
            for (const qrefParent of subscription.qrefParents) {
              const subData =
                this.querySubs[qrefParent.etype][qrefParent.query].get(
                  curClient,
                );
              if (subData) {
                this.addOutgoingClientMessage(curClient, subData, publish);
              }
            }
          }
        }

        try {
          if (clientUpdates.length === 1) {
            curClient.send(JSON.stringify(clientUpdates[0]));
          } else if (clientUpdates.length > 1) {
            curClient.send(
              JSON.stringify({
                query,
                multiple: true,
                messages: clientUpdates,
              }),
            );
          }
        } catch (e: any) {
          this.config.logger(
            'error',
            new Date().toISOString(),
            `Error updating client! (${e?.message}, ${this.remoteAddresses.get(curClient)})`,
          );
          continue;
        }
      }
    }
  }

  /**
   * Handle a UID publish from a client.
   */
  private async handlePublishUid(
    data: PublishUidMessageData,
    remoteAddress: string,
  ) {
    this.config.logger(
      'log',
      new Date().toISOString(),
      `Received a UID publish! (${
        'name' in data ? data.name : `${data.oldName} => ${data.newName}`
      }, ${data.event}, ${remoteAddress})`,
    );

    const names = [data.name, data.oldName].filter(
      (name) => name != null,
    ) as string[];
    let value = data.value;
    if (data.event === 'renameUID' && data.newName) {
      value = (await this.nymph.getUID(data.newName)) ?? undefined;
    }

    for (let name of names) {
      if (!(name in this.uidSubs)) {
        continue;
      }
      for (let curClient of this.uidSubs[name].keys()) {
        this.config.logger(
          'log',
          new Date().toISOString(),
          `Notifying client of ${data.event}! (${name}, ${this.remoteAddresses.get(curClient)})`,
        );
        const payload: {
          uid: string;
          event: string;
          value?: number;
        } = {
          uid: name,
          event: data.event,
        };
        if (data.value != null) {
          payload.value = data.value;
        }
        curClient.send(JSON.stringify(payload));
      }
    }

    if (
      data.event === 'renameUID' &&
      data.newName &&
      data.newName in this.uidSubs
    ) {
      for (let curClient of this.uidSubs[data.newName].keys()) {
        this.config.logger(
          'log',
          new Date().toISOString(),
          `Notifying client of new value after rename! (${data.newName}, ${this.remoteAddresses.get(curClient)})`,
        );
        curClient.send(
          JSON.stringify({
            uid: data.newName,
            event: 'setUID',
            value,
          }),
        );
      }
    }
  }

  /**
   * Relay publish data to other servers.
   */
  private relay(message: string) {
    for (let host of this.config.relays) {
      const client = new WebSocket(host, {
        protocol: 'nymph',
      });

      client.on('error', (error) => {
        this.config.logger(
          'error',
          new Date().toISOString(),
          `Relay connection failed. (${error.toString()}, ${host})`,
        );
      });

      client.on('open', () => {
        client.on('error', (error) => {
          this.config.logger(
            'error',
            new Date().toISOString(),
            `Relay connect error. (${error.toString()}, ${host})`,
          );
        });

        client.send(message, (err) => {
          if (err) {
            this.config.logger(
              'error',
              new Date().toISOString(),
              `Relay send error. (${err.toString()}, ${host})`,
            );
          }

          client.close();
        });
      });
    }
  }

  private findQRefQueries(...selectors: Selector[]) {
    const qrefQueries: [Options, ...Selector[]][] = [];

    for (const curSelector of selectors) {
      for (const k in curSelector) {
        const key = k as keyof Selector;
        const value = curSelector[key];

        if (key === 'type') {
          continue;
        }

        if (value == null) {
          continue;
        }

        if (key === 'qref' || key === '!qref') {
          const tmpArr = (
            Array.isArray(((value as Selector['qref']) ?? [])[0])
              ? value
              : [value]
          ) as [string, [Options, ...Selector[]]][];
          for (let [_name, qRefQuery] of tmpArr) {
            qrefQueries.push(qRefQuery);
          }
        } else if (key === 'selector' || key === '!selector') {
          const tmpArr = (Array.isArray(value) ? value : [value]) as Selector[];
          qrefQueries.push(...this.findQRefQueries(...tmpArr));
        }
      }
    }

    return qrefQueries;
  }

  /**
   * This translates qref selectors into ref selectors using the "current" GUID
   * list in the existing subscriptions.
   */
  private translateQRefSelectors(ws: WebSocket, selectors: Selector[]) {
    const newSelectors: Selector[] = [];

    for (const curSelector of selectors) {
      const newSelector: Selector = { type: curSelector.type };

      for (const k in curSelector) {
        const key = k as keyof Selector;
        const value = curSelector[key];

        if (key === 'type') {
          continue;
        }

        if (value === undefined) {
          continue;
        }

        if (key === 'qref' || key === '!qref') {
          const newKey: 'ref' | '!ref' = key === 'qref' ? 'ref' : '!ref';
          const tmpArr = (
            Array.isArray(((value as Selector['qref']) ?? [])[0])
              ? value
              : [value]
          ) as [string, [Options, ...Selector[]]][];
          for (let i = 0; i < tmpArr.length; i++) {
            const name = tmpArr[i][0];
            const [qrefOptions, ...qrefSelectors] = tmpArr[i][1];
            const query = JSON.stringify([
              entityConstructorsToClassNames(qrefOptions),
              ...entityConstructorsToClassNames(
                entitiesToReferences(qrefSelectors),
              ),
            ]);
            const QrefEntityClass = qrefOptions.class ?? Entity;
            const data = this.querySubs[QrefEntityClass.ETYPE][query].get(ws);
            if (data) {
              const guids = data.current;
              if (newKey === '!ref') {
                // Insert the qref results as a not ref clause.
                let newValue: [string, string | EntityInterface][];
                const oldValue = newSelector[newKey];
                if (
                  oldValue == null ||
                  (Array.isArray(oldValue) && !oldValue.length)
                ) {
                  newValue = [];
                } else if (
                  Array.isArray(oldValue) &&
                  !Array.isArray(oldValue[0])
                ) {
                  newValue = [oldValue] as [string, string | EntityInterface][];
                } else {
                  newValue = oldValue as [string, string | EntityInterface][];
                }
                newValue.push(
                  ...(guids.map((guid) => [name, guid]) as [string, string][]),
                );
                newSelector[newKey] = newValue;
              } else {
                // Insert the qref results as an "or" selector clause with a ref
                // selector.
                let newValue: Selector[];
                const oldValue = newSelector['selector'];
                if (
                  oldValue == null ||
                  (Array.isArray(oldValue) && !oldValue.length)
                ) {
                  newValue = [];
                } else if (!Array.isArray(oldValue)) {
                  newValue = [oldValue] as Selector[];
                } else {
                  newValue = oldValue as Selector[];
                }
                newValue.push({
                  type: '|',
                  ref: guids.map((guid) => [name, guid]) as [string, string][],
                });
                newSelector['selector'] = newValue;
              }
            } else {
              // Can't translate, so put the original back in.
              if (!newSelector[key]) {
                newSelector[key] = [];
              }
              (newSelector[key] as [string, [Options, ...Selector[]]][]).push([
                name,
                [qrefOptions, ...qrefSelectors],
              ]);
            }
          }
        } else if (key === 'selector' || key === '!selector') {
          // This one gets inserted for qref queries, so it might be in there
          // already.
          const tmpArr = (
            Array.isArray(value ?? []) ? value : [value]
          ) as Selector[];

          if (!newSelector[key]) {
            newSelector[key] = [];
          }
          // It also needs to be translated.
          (newSelector[key] as Selector[]).push(
            ...this.translateQRefSelectors(ws, tmpArr),
          );
        } else if (key === '!ref') {
          // This one gets inserted for !qref queries, so it might be in there
          // already.
          const tmpArr = (
            Array.isArray(((value as Selector['ref']) ?? [])[0])
              ? value
              : [value]
          ) as [string, string | EntityInterface][];

          if (!newSelector[key]) {
            newSelector[key] = [];
          }
          (newSelector[key] as [string, string | EntityInterface][]).push(
            ...tmpArr,
          );
        } else {
          // This is a clause we don't need to translate.
          // @ts-ignore: ts doesn't know what value is here.
          newSelector[key] = value;
        }
      }

      newSelectors.push(newSelector);
    }

    return newSelectors;
  }
}
