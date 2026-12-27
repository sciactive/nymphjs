import express from 'express';
import { SQLite3Driver } from '@nymphjs/driver-sqlite3';
import { Nymph as NymphServer } from '@nymphjs/nymph';
import type { PubSubSubscription, PubSubUpdate } from '@nymphjs/client';
import { Nymph, PubSub } from '@nymphjs/client';
import createAPIServer from '@nymphjs/server';
import {
  EmployeeModel as EmployeeModelClass,
  Employee as EmployeeClass,
  EmployeeData,
  RestrictedModel as RestrictedModelClass,
  Restricted as RestrictedClass,
  PubSubDisabledModel as PubSubDisabledModelClass,
  PubSubDisabled as PubSubDisabledClass,
  PubSubDisabledData,
} from '@nymphjs/server/dist/testArtifacts.js';

import createServer from './index.js';
import PubSubServer from './PubSub.js';

const sqliteConfig = {
  filename: ':memory:',
};

const pubSubConfigEntries = {
  publishKey: 'shhhhhhhhhhhh',
  originIsAllowed: () => true,
  entries: ['ws://localhost:5083/'],
  logger: () => {},
};

const pubSubConfigRedis = {
  publishKey: 'shhhhhhhhhhhh',
  originIsAllowed: () => true,
  redisUrl: 'redis://localhost',
  logger: () => {},
};

for (let { name, pubSubConfig, apiPort, pubSubPort } of [
  {
    name: 'Entries/Relays',
    pubSubConfig: pubSubConfigEntries,
    apiPort: 5082,
    pubSubPort: 5083,
  },
  {
    name: 'Redis',
    pubSubConfig: pubSubConfigRedis,
    apiPort: 5084,
    pubSubPort: 5085,
  },
]) {
  const nymphServer = new NymphServer({}, new SQLite3Driver(sqliteConfig));
  const EmployeeModel = nymphServer.addEntityClass(EmployeeModelClass);
  const RestrictedModel = nymphServer.addEntityClass(RestrictedModelClass);
  const PubSubDisabledModel = nymphServer.addEntityClass(
    PubSubDisabledModelClass,
  );
  const removePublisher = PubSubServer.initPublisher(pubSubConfig, nymphServer);

  const app = express();
  app.use(createAPIServer(nymphServer));
  const server = app.listen(apiPort);

  const pubsubServer = createServer(pubSubPort, pubSubConfig, nymphServer);

  const nymphOptions = {
    apiUrl: `http://localhost:${apiPort}/`,
    pubsubUrl: `ws://localhost:${pubSubPort}/`,
    noConsole: true,
  };
  const nymph = new Nymph(nymphOptions);
  let pubsub = new PubSub(nymphOptions, nymph);
  const Employee = nymph.addEntityClass(EmployeeClass);
  const Restricted = nymph.addEntityClass(RestrictedClass);
  const PubSubDisabled = nymph.addEntityClass(PubSubDisabledClass);

  describe(`PubSub Server and Client - ${name}`, () => {
    async function createJane() {
      const jane = await Employee.factory();
      jane.name = 'Jane Doe';
      jane.current = true;
      jane.salary = 8000000;
      jane.startDate = Date.now();
      jane.subordinates = [];
      jane.title = 'Seniorer Person';
      try {
        await jane.$save();
      } catch (e: any) {
        console.error('Error creating entity: ', e);
        throw e;
      }
      return jane;
    }

    async function createBossJane() {
      const john = await Employee.factory();
      john.name = 'John Der';
      john.current = true;
      john.salary = 8000000;
      john.startDate = Date.now();
      john.subordinates = [];
      john.title = 'Junior Person';
      try {
        await john.$save();
      } catch (e: any) {
        console.error('Error creating entity: ', e);
        throw e;
      }

      const jane = await Employee.factory();
      jane.name = 'Jane Doe';
      jane.current = true;
      jane.salary = 8000000;
      jane.startDate = Date.now();
      jane.subordinates = [john];
      jane.title = 'Seniorer Person';
      try {
        await jane.$save();
      } catch (e: any) {
        console.error('Error creating entity: ', e);
        throw e;
      }
      return [jane, john];
    }

    it('notified of new match', async () => {
      let jane: Promise<EmployeeClass>;

      await new Promise<void>((resolve, reject) => {
        try {
          let updated = false;
          const subscription = pubsub.subscribeEntities(
            { class: Employee },
            {
              type: '&',
              equal: ['name', 'Jane Doe'],
            },
          )(async (update) => {
            try {
              if (updated) {
                expect('added' in update && update.added).toEqual(
                  (await jane).guid,
                );
                expect('data' in update && update.data.guid).toEqual(
                  (await jane).guid,
                );
                subscription.unsubscribe();
                resolve();
              } else {
                expect(update).toEqual([]);
                updated = true;
                jane = createJane();
              }
            } catch (e: any) {
              reject(e);
            }
          });
        } catch (e: any) {
          reject(e);
        }
      });
    });

    it('notified of new match only after transaction committed', async () => {
      let guid: string;
      let committed = false;

      await new Promise<void>((resolve, reject) => {
        try {
          let updated = false;
          const subscription = pubsub.subscribeEntities(
            { class: Employee },
            {
              type: '&',
              equal: ['name', 'Steve Transaction'],
            },
          )(async (update) => {
            try {
              if (updated) {
                if (committed) {
                  expect('added' in update && update.added).toEqual(guid);
                  expect('data' in update && update.data.guid).toEqual(guid);
                } else {
                  throw new Error(
                    'Update arrived before transaction committed.',
                  );
                }
                subscription.unsubscribe();
                resolve();
              } else {
                expect(update).toEqual([]);
                updated = true;
                const tnymph = await nymphServer.startTransaction('steve');
                const Employee = tnymph.getEntityClass(EmployeeModel);
                const steve = await Employee.factory();
                steve.name = 'Steve Transaction';
                steve.current = true;
                steve.salary = 8000000;
                steve.startDate = Date.now();
                steve.subordinates = [];
                steve.title = 'Seniorer Person';
                try {
                  await steve.$save();
                  guid = steve.guid as string;
                  await new Promise<void>((res) => setTimeout(res, 1000));
                  committed = true;
                  await tnymph.commit('steve');
                } catch (e: any) {
                  console.error('Error creating entity: ', e);
                  throw e;
                }
              }
            } catch (e: any) {
              reject(e);
            }
          });
        } catch (e: any) {
          reject(e);
        }
      });
    });

    it('not notified of new match when transaction rolled back', async () => {
      let guid: string;

      await new Promise<void>((resolve, reject) => {
        try {
          let updated = false;
          const subscription = pubsub.subscribeEntities(
            { class: Employee },
            {
              type: '&',
              equal: ['name', 'Steve Rollback'],
            },
          )(async (update) => {
            try {
              if (updated) {
                if ('added' in update && update.added === guid) {
                  throw new Error(
                    'Update arrived after transaction rolled back.',
                  );
                }
                throw new Error('Update arrived unrelated to transaction.');
              } else {
                expect(update).toEqual([]);
                updated = true;
                const tnymph = await nymphServer.startTransaction('steve');
                const Employee = tnymph.getEntityClass(EmployeeModel);
                const steve = await Employee.factory();
                steve.name = 'Steve Rollback';
                steve.current = true;
                steve.salary = 8000000;
                steve.startDate = Date.now();
                steve.subordinates = [];
                steve.title = 'Seniorer Person';
                try {
                  await steve.$save();
                  guid = steve.guid as string;
                  await new Promise<void>((res) => setTimeout(res, 600));
                  await tnymph.rollback('steve');
                  await new Promise<void>((res) => setTimeout(res, 600));
                  subscription.unsubscribe();
                  resolve();
                } catch (e: any) {
                  console.error('Error creating entity: ', e);
                  throw e;
                }
              }
            } catch (e: any) {
              reject(e);
            }
          });
        } catch (e: any) {
          reject(e);
        }
      });
    });

    it('notified of new match after complex transactions committed', async () => {
      let guid: string;
      let committed = false;

      await new Promise<void>((resolve, reject) => {
        try {
          let updated = false;
          const subscription = pubsub.subscribeEntities(
            { class: Employee },
            {
              type: '&',
              equal: ['name', 'Steve Complex'],
            },
          )(async (update) => {
            try {
              if (updated) {
                if (committed) {
                  expect('added' in update && update.added).toEqual(guid);
                  expect('data' in update && update.data.guid).toEqual(guid);
                } else {
                  throw new Error(
                    'Update arrived before transaction committed.',
                  );
                }
                subscription.unsubscribe();
                resolve();
              } else {
                expect(update).toEqual([]);
                updated = true;
                const tnymphTop =
                  await nymphServer.startTransaction('steve-top');

                // Start a transaction that ultimately gets rolled back.
                const tnymphB = await tnymphTop.startTransaction('steve-b');
                const EmployeeB = tnymphB.getEntityClass(EmployeeModel);
                const badSteve = await EmployeeB.factory();
                badSteve.name = 'Steve Complex';
                badSteve.current = true;
                badSteve.salary = 8000000;
                badSteve.startDate = Date.now();
                badSteve.subordinates = [];
                badSteve.title = 'Seniorer Person';
                try {
                  await badSteve.$save();
                  await new Promise<void>((res) => setTimeout(res, 200));
                  await tnymphB.rollback('steve-b');
                  await new Promise<void>((res) => setTimeout(res, 200));
                } catch (e: any) {
                  console.error('Error creating entity: ', e);
                  throw e;
                }

                // Start a transaction that ultimately gets committed.
                const tnymphA = await tnymphTop.startTransaction('steve-a');
                const EmployeeA = tnymphA.getEntityClass(EmployeeModel);
                const goodSteve = await EmployeeA.factory();
                goodSteve.name = 'Steve Complex';
                goodSteve.current = true;
                goodSteve.salary = 8000000;
                goodSteve.startDate = Date.now();
                goodSteve.subordinates = [];
                goodSteve.title = 'Seniorer Person';
                try {
                  await goodSteve.$save();
                  guid = goodSteve.guid as string;
                  await new Promise<void>((res) => setTimeout(res, 200));
                  await tnymphA.commit('steve-a');
                  await new Promise<void>((res) => setTimeout(res, 400));
                  committed = true;
                  await tnymphTop.commit('steve-top');
                } catch (e: any) {
                  console.error('Error creating entity: ', e);
                  throw e;
                }
              }
            } catch (e: any) {
              reject(e);
            }
          });
        } catch (e: any) {
          reject(e);
        }
      });
    });

    it('notified of entity update', async () => {
      let jane = await createJane();
      let entities: (EmployeeClass & EmployeeData)[] = [];

      await new Promise<void>((resolve, reject) => {
        try {
          let mdate = 0;
          if (jane.guid == null) {
            throw new Error('Entity is null.');
          }
          const subscription = pubsub.subscribeEntities(
            { class: Employee },
            {
              type: '&',
              guid: jane.guid,
            },
          )(async (update) => {
            try {
              pubsub.updateArray(entities, update);

              if (mdate > 0 && (entities[0]?.mdate ?? -1) === mdate) {
                subscription.unsubscribe();
                resolve();
              } else if (Array.isArray(update)) {
                expect(update.length).toEqual(1);
                expect(entities[0].salary).toEqual(8000000);
                // Time for a raise!
                jane.salary = (jane.salary ?? 0) + 1000000;
                await jane.$save();
                mdate = jane.mdate ?? 0;
              }
            } catch (e: any) {
              reject(e);
            }
          });
        } catch (e: any) {
          reject(e);
        }
      });

      expect(entities[0].salary).toEqual(9000000);
    });

    it('notified of entity update for qref query', async () => {
      let [jane, john] = await createBossJane();
      let entities: (EmployeeClass & EmployeeData)[] = [];

      await new Promise<void>((resolve, reject) => {
        try {
          let mdate = 0;
          if (jane.guid == null || john.guid == null) {
            throw new Error('Entity is null.');
          }
          const subscription = pubsub.subscribeEntities(
            { class: Employee },
            {
              type: '&',
              qref: [
                'subordinates',
                [{ class: Employee }, { type: '&', guid: john.guid }],
              ],
            },
          )(async (update) => {
            try {
              pubsub.updateArray(entities, update);

              if (mdate > 0 && (entities[0]?.mdate ?? -1) === mdate) {
                subscription.unsubscribe();
                resolve();
              } else if (Array.isArray(update)) {
                expect(update.length).toEqual(1);
                expect(entities[0].salary).toEqual(8000000);
                // Time for a raise!
                jane.salary = (jane.salary ?? 0) + 1000000;
                await jane.$save();
                mdate = jane.mdate ?? 0;
              }
            } catch (e: any) {
              reject(e);
            }
          });
        } catch (e: any) {
          reject(e);
        }
      });

      expect(entities[0].salary).toEqual(9000000);
    });

    it('notified of new match for qref query', async () => {
      let [jane, john] = await createBossJane();
      let entities: (EmployeeClass & EmployeeData)[] = [];

      // Create employees that matches qref to test when multiple things match.
      let oldEmployee = await createJane();
      oldEmployee.current = false;
      await oldEmployee.$save();
      let oldEmployee2 = await createJane();
      oldEmployee2.current = false;
      await oldEmployee2.$save();

      expect(
        await new Promise<boolean>((resolve, reject) => {
          try {
            if (jane.guid == null || john.guid == null) {
              throw new Error('Entity is null.');
            }
            const subscription = pubsub.subscribeEntities(
              { class: Employee },
              {
                type: '&',
                guid: jane.guid,
                qref: [
                  'subordinates',
                  [{ class: Employee }, { type: '&', '!truthy': 'current' }],
                ],
              },
            )(async (update) => {
              try {
                pubsub.updateArray(entities, update);

                if (entities.length) {
                  subscription.unsubscribe();
                  resolve(true);
                } else if (Array.isArray(update)) {
                  expect(update.length).toEqual(0);

                  // John gets fired.
                  john.current = false;
                  await john.$save();
                }
              } catch (e: any) {
                reject(e);
              }
            });
          } catch (e: any) {
            reject(e);
          }
        }),
      ).toEqual(true);

      expect(entities.length).toEqual(1);
    });

    it('notified of new match for qref query in transaction', async () => {
      let entities: (EmployeeClass & EmployeeData)[] = [];

      const john = await EmployeeModel.factory();
      john.name = 'John Der';
      john.current = true;
      john.salary = 8000000;
      john.startDate = Date.now();
      john.subordinates = [];
      john.title = 'Junior Person';
      try {
        await john.$save();
      } catch (e: any) {
        console.error('Error creating entity: ', e);
        throw e;
      }

      const jane = await EmployeeModel.factory();
      jane.name = 'Jane Doe';
      jane.current = true;
      jane.salary = 8000000;
      jane.startDate = Date.now();
      jane.subordinates = [john];
      jane.title = 'Seniorer Person';
      try {
        await jane.$save();
      } catch (e: any) {
        console.error('Error creating entity: ', e);
        throw e;
      }

      async function createNewBoss() {
        // Create employee that matches qref.
        const tnymph = await nymphServer.startTransaction('qref-test');
        const tnymphDeep = await tnymph.startTransaction('qref-deep-test');

        const TEmployeeModel = tnymph.getEntityClass(EmployeeModel);
        const newBoss = await TEmployeeModel.factory();
        newBoss.name = 'Jill Doe';
        newBoss.current = false;
        newBoss.salary = 8000000;
        newBoss.startDate = Date.now();
        newBoss.subordinates = [john];
        newBoss.title = 'Seniorer Person';
        try {
          await newBoss.$save();
        } catch (e: any) {
          console.error('Error creating entity: ', e);
          throw e;
        }

        newBoss.current = true;
        try {
          await newBoss.$save();
        } catch (e: any) {
          console.error('Error creating entity: ', e);
          throw e;
        }

        await tnymphDeep.commit('qref-deep-test');
        await tnymph.commit('qref-test');
      }

      expect(
        await new Promise<boolean>((resolve, reject) => {
          try {
            if (jane.guid == null || john.guid == null) {
              throw new Error('Entity is null.');
            }
            const subscription = pubsub.subscribeEntities(
              { class: Employee },
              {
                type: '&',
                truthy: 'current',
                qref: [
                  'subordinates',
                  [{ class: Employee }, { type: '&', guid: john.guid }],
                ],
              },
            )(async (update) => {
              try {
                pubsub.updateArray(entities, update);

                if (Array.isArray(update)) {
                  expect(entities.length).toEqual(1);
                  await createNewBoss();
                } else {
                  expect(entities.length).toEqual(2);
                  subscription.unsubscribe();
                  resolve(true);
                }
              } catch (e: any) {
                reject(e);
              }
            });
          } catch (e: any) {
            reject(e);
          }
        }),
      ).toEqual(true);

      expect(entities.length).toEqual(2);
    });

    it('notified of removed match for qref query', async () => {
      let [jane, john] = await createBossJane();
      let entities: (EmployeeClass & EmployeeData)[] = [];

      await new Promise<void>((resolve, reject) => {
        try {
          if (jane.guid == null || john.guid == null) {
            throw new Error('Entity is null.');
          }
          const subscription = pubsub.subscribeEntities(
            { class: Employee },
            {
              type: '&',
              guid: jane.guid,
              qref: [
                'subordinates',
                [{ class: Employee }, { type: '&', truthy: 'current' }],
              ],
            },
          )(async (update) => {
            try {
              pubsub.updateArray(entities, update);

              if (!entities.length) {
                subscription.unsubscribe();
                resolve();
              } else if (Array.isArray(update)) {
                expect(update.length).toEqual(1);

                // John gets fired.
                john.current = false;
                await john.$save();
              }
            } catch (e: any) {
              reject(e);
            }
          });
        } catch (e: any) {
          reject(e);
        }
      });

      expect(entities.length).toEqual(0);
    });

    it('receives correct number of updates', async () => {
      let jane = await createJane();
      let entities: (EmployeeClass & EmployeeData)[] = [];

      // Wait for change to propagate. (Only needed since we're not going across network.)
      await new Promise<void>((resolve) => setTimeout(() => resolve(), 10));

      await new Promise<void>((resolve, reject) => {
        try {
          // Should only receive 1 update, since we waited.
          let updated = false;
          if (jane.guid == null) {
            throw new Error('Entity is null.');
          }
          const subscription = pubsub.subscribeEntities(
            { class: Employee },
            {
              type: '&',
              guid: jane.guid,
            },
          )(async (update) => {
            try {
              pubsub.updateArray(entities, update);

              if (updated) {
                subscription.unsubscribe();
                resolve();
              } else if (Array.isArray(update)) {
                expect(update.length).toEqual(1);
                expect(entities[0].salary).toEqual(8000000);
                updated = true;
                // Time for a raise!
                jane.salary = (jane.salary ?? 0) + 1000000;
                await jane.$save();
              }
            } catch (e: any) {
              reject(e);
            }
          });
        } catch (e: any) {
          reject(e);
        }
      });

      expect(entities[0].salary).toEqual(9000000);
    });

    it('notified of entity delete', async () => {
      let jane: EmployeeClass & EmployeeData;
      let entities: (EmployeeClass & EmployeeData)[] = [];

      let removed = false;
      await new Promise<void>((resolve, reject) => {
        try {
          const subscription = pubsub.subscribeEntities(
            { class: Employee },
            {
              type: '&',
              equal: ['name', 'Jane Doe'],
            },
          )(async (update) => {
            try {
              pubsub.updateArray(entities, update);

              if (Array.isArray(update)) {
                jane = await createJane();
                if (jane.guid == null) {
                  throw new Error('Entity is null.');
                }
              } else if ('added' in update) {
                await entities.find((e) => e.guid === update.added)?.$delete();
              } else if ('removed' in update && update.removed === jane.guid) {
                subscription.unsubscribe();
                removed = true;
                resolve();
              }
            } catch (e: any) {
              reject(e);
            }
          });
        } catch (e: any) {
          reject(e);
        }
      });

      expect(removed).toBeTruthy();
    });

    it('entire match is updated', async () => {
      let jane: (EmployeeClass & EmployeeData) | undefined;
      let entities: (EmployeeClass & EmployeeData)[] = [];
      await createJane();

      // Wait for change to propagate. (Only needed since we're not going across network.)
      await new Promise<void>((resolve) => setTimeout(() => resolve(), 10));

      await new Promise<void>((resolve, reject) => {
        try {
          let receivedRemove = false;
          let receivedAdd = false;
          const subscription = pubsub.subscribeEntities(
            { class: Employee, limit: 1, reverse: true },
            {
              type: '&',
              equal: ['name', 'Jane Doe'],
            },
          )(async (update) => {
            try {
              pubsub.updateArray(entities, update);

              if (jane) {
                const updates =
                  'multiple' in update && update.multiple
                    ? update.messages
                    : [update];
                for (let curUpdate of updates) {
                  if ('removed' in curUpdate) {
                    receivedRemove = true;
                  }
                  if ('added' in curUpdate) {
                    receivedAdd = true;
                  }
                  if (receivedAdd && receivedRemove) {
                    subscription.unsubscribe();
                    resolve();
                  }
                }
              } else if (Array.isArray(update)) {
                expect(update.length).toEqual(1);
                jane = await createJane();
              }
            } catch (e: any) {
              reject(e);
            }
          });
        } catch (e: any) {
          reject(e);
        }
      });

      expect(entities.length).toEqual(1);
      expect(entities[0].$is(jane)).toEqual(true);
    });

    it('entity subscription is updated', async () => {
      let jane = await createJane();

      await new Promise<void>(async (resolve, reject) => {
        try {
          let mdate = 0;
          const subscription = pubsub.subscribeWith(jane, async () => {
            try {
              expect(jane.guid).not.toBeNull();
              if (mdate > 0 && (jane.mdate ?? -1) === mdate) {
                subscription.unsubscribe();
                resolve();
              }
            } catch (e: any) {
              reject(e);
            }
          });

          if (jane.guid == null) {
            throw new Error('Entity is null.');
          }

          expect(jane.salary).toEqual(8000000);
          const janeDupe = await Employee.factory(jane.guid);
          expect(janeDupe.salary).toEqual(8000000);
          // Time for a raise!
          janeDupe.salary = (janeDupe.salary ?? 0) + 1000000;
          await janeDupe.$save();
          mdate = janeDupe.mdate ?? 0;
        } catch (e: any) {
          reject(e);
        }
      });

      expect(jane.salary).toEqual(9000000);
    });

    it("doesn't allow subscription of a restricted entity class", async () => {
      let receivedBadUpdate = false;
      let error = null;

      await new Promise<void>((resolve, reject) => {
        try {
          pubsub.subscribeEntities(
            { class: Restricted },
            {
              type: '&',
              equal: ['name', 'Jane Doe'],
            },
          )(
            async () => {
              receivedBadUpdate = true;
              resolve();
            },
            (e: any) => {
              error = e;
              resolve();
            },
          );
        } catch (e: any) {
          reject(e);
        }
      });

      expect(receivedBadUpdate).toEqual(false);
      expect(error).toEqual('Not accessible.');
    });

    it("doesn't notify of new pubsub disabled entity class", async () => {
      let receivedBadUpdate = false;

      await new Promise<void>(async (resolve, reject) => {
        try {
          const subscription = await new Promise<
            PubSubSubscription<
              PubSubUpdate<(PubSubDisabledClass & PubSubDisabledData)[]>
            >
          >(async (resolve) => {
            try {
              let updated = false;
              const subscription = pubsub.subscribeEntities({
                class: PubSubDisabled,
              })(async (update) => {
                try {
                  if (updated) {
                    receivedBadUpdate = true;
                  } else {
                    expect(update).toEqual([]);
                    updated = true;
                    try {
                      const entity = await PubSubDisabled.factory();
                      entity.name = 'Someone';
                      try {
                        await entity.$save();
                      } catch (e: any) {
                        throw new Error("Couldn't save.");
                      }
                      resolve(subscription);
                    } catch (e: any) {
                      console.error('Error creating entity: ', e);
                      throw e;
                    }
                  }
                } catch (e: any) {
                  reject(e);
                }
              });
            } catch (e: any) {
              reject(e);
            }
          });
          await new Promise<void>((resolve) => setTimeout(resolve, 200));
          subscription.unsubscribe();
          resolve();
        } catch (e: any) {
          reject(e);
        }
      });

      expect(receivedBadUpdate).toEqual(false);
    });

    it('new uid', async () => {
      await new Promise<void>(async (resolve, reject) => {
        try {
          const subscription = pubsub.subscribeUID('testNewUID')(
            async (value) => {
              try {
                expect(value).toEqual(directValue);
                subscription.unsubscribe();
                resolve();
              } catch (e: any) {
                reject(e);
              }
            },
            (err) => {
              try {
                expect(err.status).toEqual(404);
              } catch (e: any) {
                reject(e);
              }
            },
          );

          const directValue = await nymph.newUID('testNewUID');
        } catch (e: any) {
          reject(e);
        }
      });
    });

    it('increasing uids', async () => {
      await new Promise<void>(async (finalResolve, reject) => {
        try {
          let receivedFirst = false;
          let lastUpdate: number = 0;

          // Don't go too fast.
          let { promise, resolve } = Promise.withResolvers<void>();

          const subscription = pubsub.subscribeUID('testIncUID')(
            async (value) => {
              try {
                if (!receivedFirst) {
                  receivedFirst = true;
                  expect(value).toBeNull();
                  resolve();
                  return;
                }

                expect(value).toEqual(lastUpdate + 1);
                lastUpdate = value;
                resolve();

                if (value == 100) {
                  subscription.unsubscribe();
                  finalResolve();
                }
              } catch (e: any) {
                reject(e);
              }
            },
            (err) => {
              try {
                expect(err.status).toEqual(404);
              } catch (e: any) {
                reject(e);
              }
            },
          );

          await nymph.deleteUID('testIncUID');

          let directValue: number = -1;
          while (directValue < 100) {
            await promise;
            ({ promise, resolve } = Promise.withResolvers<void>());
            directValue = await nymph.newUID('testIncUID');
          }
        } catch (e: any) {
          reject(e);
        }
      });
    });

    it('set uid', async () => {
      await new Promise<void>(async (resolve, reject) => {
        try {
          const subscription = pubsub.subscribeUID('testSetUID')(
            async (value) => {
              try {
                expect(value).toEqual(123);
                subscription.unsubscribe();
                resolve();
              } catch (e: any) {
                reject(e);
              }
            },
            (err) => {
              try {
                expect(err.status).toEqual(404);
              } catch (e: any) {
                reject(e);
              }
            },
          );

          await nymph.setUID('testSetUID', 123);
        } catch (e: any) {
          reject(e);
        }
      });
    });

    it('rename uid from old name', async () => {
      await new Promise<void>(async (resolve, reject) => {
        try {
          let updated = false;
          const subscription = pubsub.subscribeUID('testRenameUID')(
            async (value, event) => {
              try {
                if (updated) {
                  expect(event).toEqual('renameUID');
                  expect(value).toEqual(null);
                  subscription.unsubscribe();
                  resolve();
                } else if (event === 'setUID') {
                  expect(value).toEqual(456);
                  updated = true;
                }
              } catch (e: any) {
                reject(e);
              }
            },
            (err) => {
              try {
                expect(err.status).toEqual(404);
              } catch (e: any) {
                reject(e);
              }
            },
          );

          await nymph.setUID('testRenameUID', 456);
          await new Promise((resolve) => setTimeout(resolve, 500));
          await nymphServer.renameUID('testRenameUID', 'newRenameUID');
        } catch (e: any) {
          reject(e);
        }
      });
    });

    it('rename uid from new name', async () => {
      await new Promise<void>(async (resolve, reject) => {
        try {
          const subscription = pubsub.subscribeUID('newRename2UID')(
            async (value, event) => {
              try {
                expect(event).toEqual('setUID');
                expect(value).toEqual(456);
                subscription.unsubscribe();
                resolve();
              } catch (e: any) {
                reject(e);
              }
            },
            (err) => {
              try {
                expect(err.status).toEqual(404);
              } catch (e: any) {
                reject(e);
              }
            },
          );

          await nymph.setUID('testRename2UID', 456);
          await new Promise((resolve) => setTimeout(resolve, 500));
          await nymphServer.renameUID('testRename2UID', 'newRename2UID');
        } catch (e: any) {
          reject(e);
        }
      });
    });

    it('delete uid', async () => {
      await nymph.setUID('testDeleteUID', 789);

      await new Promise<void>(async (resolve, reject) => {
        try {
          let updated = false;
          const subscription = pubsub.subscribeUID('testDeleteUID')(
            async (value, event) => {
              try {
                if (updated && event === 'deleteUID') {
                  expect(value).toEqual(null);
                  subscription.unsubscribe();
                  resolve();
                } else {
                  expect(value).toEqual(789);
                  updated = true;
                  await nymph.deleteUID('testDeleteUID');
                }
              } catch (e: any) {
                reject(e);
              }
            },
            (err) => {
              try {
                expect(err.status).toEqual(404);
              } catch (e: any) {
                reject(e);
              }
            },
          );
        } catch (e: any) {
          reject(e);
        }
      });
    });

    beforeEach(async () => {
      pubsub.connect();
      while (!pubsub.isConnectionOpen()) {
        await new Promise<void>((resolve) => setTimeout(resolve, 20));
      }
    });

    afterEach(async () => {
      // Avoid jest open handle errors.
      const closed = new Promise<void>((resolve) => {
        pubsub.on('disconnect', () => {
          resolve();
        });
      });
      pubsub.close(); // close PubSub client.
      await closed;

      // Recreate it, so that any old subscriptions aren't maintained.
      pubsub = new PubSub(nymphOptions, nymph);
    });

    afterAll(async () => {
      // Don't publish anything after the tests.
      removePublisher();

      // Avoid jest open handle errors.
      const closed = pubsub.isConnectionOpen()
        ? new Promise<void>((resolve) => {
            pubsub.on('disconnect', () => {
              resolve();
            });
          })
        : Promise.resolve();
      pubsub.close(); // close PubSub client.
      await closed;
      pubsubServer.close(); // close PubSub server.
      server.close(); // close API server.

      // Wait for the next event loop to prevent websocket importing something
      // after jest teardown.
      await new Promise((resolve) => setImmediate(resolve));
    });
  });
}
