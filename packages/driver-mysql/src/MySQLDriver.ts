import { Pool, PoolOptions, PoolConnection } from 'mysql2';
import mysql from 'mysql2';
import SqlString from 'sqlstring';
import type {
  SearchTerm,
  SearchOrTerm,
  SearchNotTerm,
  SearchSeriesTerm,
} from '@sciactive/tokenizer';
import {
  NymphDriver,
  type EntityConstructor,
  type EntityData,
  type EntityObjectType,
  type EntityInterface,
  type EntityInstanceType,
  type SerializedEntityData,
  type FormattedSelector,
  type Options,
  type Selector,
  EntityConflictError,
  EntityInvalidDataError,
  EntityUniqueConstraintError,
  InvalidParametersError,
  NotConfiguredError,
  QueryFailedError,
  UnableToConnectError,
  xor,
} from '@nymphjs/nymph';
import { makeTableSuffix } from '@nymphjs/guid';

import {
  MySQLDriverConfig,
  MySQLDriverConfigDefaults as defaults,
} from './conf/index.js';

/**
 * Internal connection state store.
 */
type InternalStore = {
  connection: PoolConnection | null;
  latestPromise: Promise<any>;
  transactions: string[];
};

/**
 * The MySQL Nymph database driver.
 */
export default class MySQLDriver extends NymphDriver {
  public config: MySQLDriverConfig;
  private mysqlConfig: PoolOptions;
  protected prefix: string;
  protected connected: boolean = false;
  // @ts-ignore: this is assigned in connect(), which is called by the constructor.
  protected link: Pool;
  protected store: InternalStore | null = null;

  static escape(input: string) {
    return SqlString.escapeId(input, true);
  }

  static escapeValue(input: string) {
    return mysql.escape(input);
  }

  static escapeTags(tags: string[]) {
    return tags.map(MySQLDriver.escapeTag);
  }

  static escapeTag(tag: string) {
    return tag
      .replace(/\\/g, () => '\\\\')
      .replace(/_/g, () => '\\_')
      .replace(/ /g, () => '_');
  }

  static unescapeTags(tags: string[]) {
    return tags.map(MySQLDriver.unescapeTag);
  }

  static unescapeTag(tag: string) {
    return tag.replace(/\\([\\_])|_/g, (_, char) =>
      char != null ? char : ' ',
    );
  }

  constructor(
    config: Partial<MySQLDriverConfig>,
    link?: Pool,
    store?: InternalStore,
  ) {
    super();
    this.config = { ...defaults, ...config };
    const { host, user, password, database, port, customPoolConfig } =
      this.config;
    this.mysqlConfig = {
      host,
      user,
      password,
      database,
      port,
      ...(customPoolConfig ?? {}),
    };
    this.prefix = this.config.prefix;
    if (link != null) {
      this.link = link;
      this.connected = true;
    }
    if (store != null) {
      this.store = store;
    }
    if (link == null) {
      this.connect();
    }
  }

  /**
   * This is used internally by Nymph. Don't call it yourself.
   *
   * @returns A clone of this instance.
   */
  public clone() {
    return new MySQLDriver(this.config, this.link, this.store ?? undefined);
  }

  private getConnection(): Promise<PoolConnection> {
    if (this.store != null && this.store.connection != null) {
      return Promise.resolve(this.store.connection);
    }
    return new Promise((resolve, reject) =>
      this.link.getConnection((err, con) => (err ? reject(err) : resolve(con))),
    );
  }

  /**
   * Connect to the MySQL database.
   *
   * @returns Whether this instance is connected to a MySQL database.
   */
  public async connect() {
    // If we think we're connected, try pinging the server.
    try {
      if (this.connected) {
        const connection: PoolConnection = await new Promise(
          (resolve, reject) =>
            this.link.getConnection((err, con) =>
              err ? reject(err) : resolve(con),
            ),
        );
        connection.release();
      }
    } catch (e: any) {
      this.connected = false;
    }

    // Connecting, selecting database
    if (!this.connected) {
      try {
        this.link = mysql.createPool({
          ...this.mysqlConfig,
          charset: 'utf8mb4_bin',
        });
        this.connected = true;
      } catch (e: any) {
        if (
          this.mysqlConfig.host === 'localhost' &&
          this.mysqlConfig.user === 'nymph' &&
          this.mysqlConfig.password === 'password' &&
          this.mysqlConfig.database === 'nymph'
        ) {
          throw new NotConfiguredError(
            "It seems the config hasn't been set up correctly.",
          );
        } else {
          throw new UnableToConnectError('Could not connect: ' + e?.message);
        }
      }
    }
    return this.connected;
  }

  /**
   * Disconnect from the MySQL database.
   *
   * @returns Whether this instance is connected to a MySQL database.
   */
  public async disconnect() {
    if (this.connected) {
      await new Promise((resolve) => this.link.end(() => resolve(0)));
      this.connected = false;
    }
    return this.connected;
  }

  public async inTransaction() {
    if (this.store && this.store.transactions.length === 0) {
      this.store = null;
    }
    return !!this.store;
  }

  /**
   * Check connection status.
   *
   * @returns Whether this instance is connected to a MySQL database.
   */
  public isConnected() {
    return this.connected;
  }

  private async createEntitiesTable(etype: string) {
    // Create the entity table.
    await this.queryRun(
      `CREATE TABLE IF NOT EXISTS ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )} (
          \`guid\` BINARY(12) NOT NULL,
          \`tags\` LONGTEXT,
          \`cdate\` DOUBLE PRECISION NOT NULL,
          \`mdate\` DOUBLE PRECISION NOT NULL,
          \`user\` BINARY(12),
          \`group\` BINARY(12),
          \`acUser\` TINYINT UNSIGNED,
          \`acGroup\` TINYINT UNSIGNED,
          \`acOther\` TINYINT UNSIGNED,
          \`acRead\` LONGTEXT,
          \`acWrite\` LONGTEXT,
          \`acFull\` LONGTEXT,
          PRIMARY KEY (\`guid\`),
          INDEX \`id_guid\` USING HASH (\`guid\`),
          INDEX \`id_cdate\` USING BTREE (\`cdate\`),
          INDEX \`id_mdate\` USING BTREE (\`mdate\`),
          FULLTEXT \`id_tags\` (\`tags\`),
          INDEX \`id_user_acUser\` USING BTREE (\`user\`, \`acUser\`),
          INDEX \`id_group_acGroup\` USING BTREE (\`group\`, \`acGroup\`),
          INDEX \`id_acUser\` USING BTREE (\`acUser\`),
          INDEX \`id_acGroup\` USING BTREE (\`acGroup\`),
          INDEX \`id_acOther\` USING BTREE (\`acOther\`),
          FULLTEXT \`id_acRead\` (\`acRead\`),
          FULLTEXT \`id_acWrite\` (\`acWrite\`),
          FULLTEXT \`id_acFull\` (\`acFull\`)
        ) ENGINE ${this.config.engine}
        CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;`,
    );
  }

  private async addTilmeldColumnsAndIndexes(etype: string) {
    await this.queryRun(
      `ALTER TABLE ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )} ADD COLUMN \`user\` BINARY(12);`,
    );
    await this.queryRun(
      `ALTER TABLE ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )} ADD COLUMN \`group\` BINARY(12);`,
    );
    await this.queryRun(
      `ALTER TABLE ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )} ADD COLUMN \`acUser\` TINYINT UNSIGNED;`,
    );
    await this.queryRun(
      `ALTER TABLE ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )} ADD COLUMN \`acGroup\` TINYINT UNSIGNED;`,
    );
    await this.queryRun(
      `ALTER TABLE ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )} ADD COLUMN \`acOther\` TINYINT UNSIGNED;`,
    );
    await this.queryRun(
      `ALTER TABLE ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )} ADD COLUMN \`acRead\` LONGTEXT;`,
    );
    await this.queryRun(
      `ALTER TABLE ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )} ADD COLUMN \`acWrite\` LONGTEXT;`,
    );
    await this.queryRun(
      `ALTER TABLE ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )} ADD COLUMN \`acFull\` LONGTEXT;`,
    );
    await this.createEntitiesTilmeldIndexes(etype);
  }

  private async createEntitiesTilmeldIndexes(etype: string) {
    await this.queryRun(
      `CREATE INDEX \`id_user_acUser\` ON ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )} (\`user\`, \`acUser\`) USING BTREE;`,
    );
    await this.queryRun(
      `CREATE INDEX \`id_group_acGroup\` ON ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )} (\`group\`, \`acGroup\`) USING BTREE;`,
    );
    await this.queryRun(
      `CREATE INDEX \`id_acUser\` ON ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )} (\`acUser\`) USING BTREE;`,
    );
    await this.queryRun(
      `CREATE INDEX \`id_acGroup\` ON ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )} (\`acGroup\`) USING BTREE;`,
    );
    await this.queryRun(
      `CREATE INDEX \`id_acOther\` ON ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )} (\`acOther\`) USING BTREE;`,
    );
    await this.queryRun(
      `CREATE FULLTEXT INDEX \`id_acRead\` ON ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )} (\`acRead\`);`,
    );
    await this.queryRun(
      `CREATE FULLTEXT INDEX \`id_acWrite\` ON ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )} (\`acWrite\`);`,
    );
    await this.queryRun(
      `CREATE FULLTEXT INDEX \`id_acFull\` ON ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )} (\`acFull\`);`,
    );
  }

  private async createDataTable(etype: string) {
    let foreignKey = '';
    if (this.config.foreignKeys) {
      foreignKey = ` REFERENCES ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )}(\`guid\`) ON DELETE CASCADE`;
    }
    // Create the data table.
    await this.queryRun(
      `CREATE TABLE IF NOT EXISTS ${MySQLDriver.escape(
        `${this.prefix}data_${etype}`,
      )} (
          \`guid\` BINARY(12) NOT NULL${foreignKey},
          \`name\` TEXT NOT NULL,
          \`value\` CHAR(1) NOT NULL,
          \`json\` JSON,
          \`string\` LONGTEXT,
          \`number\` DOUBLE,
          \`truthy\` BOOLEAN,
          PRIMARY KEY (\`guid\`, \`name\`(255)),
          INDEX \`id_name_guid\` USING BTREE (\`name\`(255), \`guid\`),
          INDEX \`id_name_string_guid\` USING BTREE (\`name\`(255), \`string\`(500), \`guid\`),
          INDEX \`id_name_number_guid\` USING BTREE (\`name\`(255), \`number\`, \`guid\`),
          INDEX \`id_name_truthy_guid\` USING BTREE (\`name\`(255), \`truthy\`, \`guid\`),
          INDEX \`id_name_json_guid\` USING BTREE (\`name\`(255), (CAST(\`json\` AS CHAR(500)) COLLATE utf8mb4_bin), \`guid\`)
        ) ENGINE ${this.config.engine}
        CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;`,
    );
  }

  private async createReferencesTable(etype: string) {
    let foreignKey = '';
    if (this.config.foreignKeys) {
      foreignKey = ` REFERENCES ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )}(\`guid\`) ON DELETE CASCADE`;
    }
    // Create the references table.
    await this.queryRun(
      `CREATE TABLE IF NOT EXISTS ${MySQLDriver.escape(
        `${this.prefix}references_${etype}`,
      )} (
          \`guid\` BINARY(12) NOT NULL${foreignKey},
          \`name\` TEXT NOT NULL,
          \`reference\` BINARY(12) NOT NULL,
          PRIMARY KEY (\`guid\`, \`name\`(255), \`reference\`),
          INDEX \`id_name_reference_guid\` USING HASH (\`name\`(255), \`reference\`, \`guid\`)
        ) ENGINE ${this.config.engine}
        CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;`,
    );
  }

  private async createTokensTable(etype: string) {
    let foreignKey = '';
    if (this.config.foreignKeys) {
      foreignKey = ` REFERENCES ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )}(\`guid\`) ON DELETE CASCADE`;
    }
    // Create the tokens table.
    await this.queryRun(
      `CREATE TABLE IF NOT EXISTS ${MySQLDriver.escape(
        `${this.prefix}tokens_${etype}`,
      )} (
          \`guid\` BINARY(12) NOT NULL${foreignKey},
          \`name\` TEXT NOT NULL,
          \`token\` INT NOT NULL,
          \`position\` INT UNSIGNED NOT NULL,
          \`stem\` BOOLEAN NOT NULL,
          PRIMARY KEY (\`guid\`, \`name\`(255), \`token\`, \`position\`),
          INDEX \`id_name_token_guid\` USING btree (\`name\`(255), \`token\`, \`guid\`)
        ) ENGINE ${this.config.engine}
        CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;`,
    );
  }

  private async createUniquesTable(etype: string) {
    let foreignKey = '';
    if (this.config.foreignKeys) {
      foreignKey = ` REFERENCES ${MySQLDriver.escape(
        `${this.prefix}entities_${etype}`,
      )}(\`guid\`) ON DELETE CASCADE`;
    }
    // Create the unique strings table.
    // 255 key is max length for charset UTF8.
    await this.queryRun(
      `CREATE TABLE IF NOT EXISTS ${MySQLDriver.escape(
        `${this.prefix}uniques_${etype}`,
      )} (
          \`guid\` BINARY(12) NOT NULL${foreignKey},
          \`unique\` TEXT NOT NULL,
          PRIMARY KEY (\`guid\`, \`unique\`(255)),
          INDEX \`id_guid\` USING HASH (\`guid\`),
          CONSTRAINT \`uc_unique\` UNIQUE (\`unique\`(255))
        ) ENGINE ${this.config.engine}
        CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;`,
    );
  }

  /**
   * Create entity tables in the database.
   *
   * @param etype The entity type to create a table for. If this is blank, the default tables are created.
   * @returns True on success, false on failure.
   */
  private async createTables(etype: string | null = null) {
    // TODO: perform this outside of the active connection
    await this.queryRun('SET SQL_MODE="NO_AUTO_VALUE_ON_ZERO";');
    if (etype != null) {
      await this.createEntitiesTable(etype);
      await this.createDataTable(etype);
      await this.createReferencesTable(etype);
      await this.createTokensTable(etype);
      await this.createUniquesTable(etype);
    } else {
      // Create the UID table.
      await this.queryRun(
        `CREATE TABLE IF NOT EXISTS ${MySQLDriver.escape(
          `${this.prefix}uids`,
        )} (
          \`name\` TEXT NOT NULL,
          \`cur_uid\` BIGINT(20) UNSIGNED NOT NULL,
          PRIMARY KEY (\`name\`(128))
        ) ENGINE ${this.config.engine}
        CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;`,
      );
    }
    if (
      this.store &&
      this.store.transactions.length > 0 &&
      this.config.transactions
    ) {
      this.store.transactions = [];
      this.store.connection?.release();
      this.store.connection = null;
      this.store = null;
    }
    return true;
  }

  private translateQuery(
    origQuery: string,
    origParams: { [k: string]: any },
  ): { query: string; params: any[] } {
    const params: any[] = [];
    let query = origQuery;

    let paramRegex = /@[a-zA-Z0-9]+/;
    let match;
    while ((match = query.match(paramRegex))) {
      const param = match[0].substr(1);
      params.push(origParams[param]);
      query = query.replace(paramRegex, () => '?');
    }

    return { query, params };
  }

  private async query<T extends () => any>(
    runQuery: T,
    query: string,
    etypes: string[] = [],
    // @ts-ignore: The return type of T is a promise.
  ): ReturnType<T> {
    try {
      this.nymph.config.debugInfo('mysql:query', query);
      return await runQuery();
    } catch (e: any) {
      const errorCode = e?.errno;
      if (errorCode === 1146 && (await this.createTables())) {
        // If the tables don't exist yet, create them.
        for (let etype of etypes) {
          await this.createTables(etype);
        }
        try {
          return await runQuery();
        } catch (e2: any) {
          throw new QueryFailedError(
            'Query failed: ' + e2?.errno + ' - ' + e2?.message,
            query,
            e2?.errno,
          );
        }
      } else if (errorCode === 1062) {
        throw new EntityUniqueConstraintError(`Unique constraint violation.`);
      } else if (errorCode === 2006) {
        // If the MySQL server disconnected, reconnect to it.
        if (!(await this.connect())) {
          throw new QueryFailedError(
            'Query failed: ' + e?.errno + ' - ' + e?.message,
            query,
            e?.errno,
          );
        }
        try {
          return await runQuery();
        } catch (e2: any) {
          throw new QueryFailedError(
            'Query failed: ' + e2?.errno + ' - ' + e2?.message,
            query,
            e2?.errno,
          );
        }
      } else {
        throw new QueryFailedError(
          'Query failed: ' + e?.errno + ' - ' + e?.message,
          query,
          e?.errno,
        );
      }
    }
  }

  private queryArray(
    query: string,
    {
      etypes = [],
      params = {},
    }: {
      etypes?: string[];
      params?: { [k: string]: any };
    } = {},
  ) {
    const { query: newQuery, params: newParams } = this.translateQuery(
      query,
      params,
    );
    return this.query(
      async () => {
        const results: any = await new Promise(async (resolve, reject) => {
          // Only do one query at a time in transations.
          let myResolve: (value: void | PromiseLike<void>) => void = () => {};
          const myPromise = new Promise<void>((resolve) => {
            myResolve = resolve;
          });
          if (this.store) {
            const latestPromise = this.store.latestPromise;
            this.store.latestPromise = myPromise;
            await latestPromise;
          }
          (this.store?.connection ?? this.link).query(
            newQuery,
            newParams,
            (error, results) => {
              if (error) {
                reject(error);
              } else {
                resolve(results);
              }
              myResolve();
            },
          );
        });
        return results;
      },
      `${query} -- ${JSON.stringify(params)}`,
      etypes,
    );
  }

  private queryGet(
    query: string,
    {
      etypes = [],
      params = {},
    }: {
      etypes?: string[];
      params?: { [k: string]: any };
    } = {},
  ) {
    const { query: newQuery, params: newParams } = this.translateQuery(
      query,
      params,
    );
    return this.query(
      async () => {
        const results: any = await new Promise(async (resolve, reject) => {
          // Only do one query at a time in transations.
          let myResolve: (value: void | PromiseLike<void>) => void = () => {};
          const myPromise = new Promise<void>((resolve) => {
            myResolve = resolve;
          });
          if (this.store) {
            const latestPromise = this.store.latestPromise;
            this.store.latestPromise = myPromise;
            await latestPromise;
          }
          (this.store?.connection ?? this.link).query(
            newQuery,
            newParams,
            (error, results) => {
              if (error) {
                reject(error);
              } else {
                resolve(results);
              }
              myResolve();
            },
          );
        });
        return results[0];
      },
      `${query} -- ${JSON.stringify(params)}`,
      etypes,
    );
  }

  private queryRun(
    query: string,
    {
      etypes = [],
      params = {},
      store,
    }: {
      etypes?: string[];
      params?: { [k: string]: any };
      store?: InternalStore;
    } = {},
  ) {
    const { query: newQuery, params: newParams } = this.translateQuery(
      query,
      params,
    );
    return this.query(
      async () => {
        const results: any = await new Promise(async (resolve, reject) => {
          // Only do one query at a time in transations.
          let myResolve: (value: void | PromiseLike<void>) => void = () => {};
          const myPromise = new Promise<void>((resolve) => {
            myResolve = resolve;
          });
          const myStore = store ?? this.store;
          if (myStore) {
            const latestPromise = myStore.latestPromise;
            myStore.latestPromise = myPromise;
            await latestPromise;
          }
          (myStore?.connection ?? this.link).query(
            newQuery,
            newParams,
            (error, results) => {
              if (error) {
                reject(error);
              } else {
                resolve(results);
              }
              myResolve();
            },
          );
        });
        return { changes: results.changedRows ?? 0 };
      },
      `${query} -- ${JSON.stringify(params)}`,
      etypes,
    );
  }

  public async commit(name: string) {
    if (name == null || typeof name !== 'string' || name.length === 0) {
      throw new InvalidParametersError(
        'Transaction commit attempted without a name.',
      );
    }
    if (!this.store || this.store.transactions.length === 0) {
      this.store = null;
      return true;
    }
    const lastTransaction = this.store.transactions.pop();
    if (lastTransaction !== name) {
      throw new Error(`Transaction committed out of order: ${name}`);
    }
    if (this.config.transactions) {
      await this.queryRun(`RELEASE SAVEPOINT ${MySQLDriver.escape(name)};`);
      if (this.store.transactions.length === 0) {
        await this.queryRun('COMMIT;');
        this.store.connection?.release();
        this.store.connection = null;
        this.store = null;
      }
    }
    return true;
  }

  public async deleteEntityByID(
    guid: string,
    className?: EntityConstructor | string | null,
  ) {
    let EntityClass: EntityConstructor;
    if (typeof className === 'string' || className == null) {
      const GetEntityClass = this.nymph.getEntityClass(className ?? 'Entity');
      EntityClass = GetEntityClass;
    } else {
      EntityClass = className;
    }
    const etype = EntityClass.ETYPE;
    await this.internalTransaction('nymph-delete');
    try {
      await this.queryRun(
        `DELETE FROM ${MySQLDriver.escape(
          `${this.prefix}entities_${etype}`,
        )} WHERE \`guid\`=UNHEX(@guid);`,
        {
          etypes: [etype],
          params: {
            guid,
          },
        },
      );
      await this.queryRun(
        `DELETE FROM ${MySQLDriver.escape(
          `${this.prefix}data_${etype}`,
        )} WHERE \`guid\`=UNHEX(@guid);`,
        {
          etypes: [etype],
          params: {
            guid,
          },
        },
      );
      await this.queryRun(
        `DELETE FROM ${MySQLDriver.escape(
          `${this.prefix}references_${etype}`,
        )} WHERE \`guid\`=UNHEX(@guid);`,
        {
          etypes: [etype],
          params: {
            guid,
          },
        },
      );
      await this.queryRun(
        `DELETE FROM ${MySQLDriver.escape(
          `${this.prefix}tokens_${etype}`,
        )} WHERE \`guid\`=UNHEX(@guid);`,
        {
          etypes: [etype],
          params: {
            guid,
          },
        },
      );
      await this.queryRun(
        `DELETE FROM ${MySQLDriver.escape(
          `${this.prefix}uniques_${etype}`,
        )} WHERE \`guid\`=UNHEX(@guid);`,
        {
          etypes: [etype],
          params: {
            guid,
          },
        },
      );
    } catch (e: any) {
      this.nymph.config.debugError('mysql', `Delete entity error: "${e}"`);
      await this.rollback('nymph-delete');
      throw e;
    }

    await this.commit('nymph-delete');
    return true;
  }

  public async deleteUID(name: string) {
    if (!name) {
      throw new InvalidParametersError('Name not given for UID');
    }
    if (name.length > 128) {
      throw new InvalidParametersError('UID name too long. 128 chars max.');
    }
    await this.queryRun(
      `DELETE FROM ${MySQLDriver.escape(
        `${this.prefix}uids`,
      )} WHERE \`name\`=@name;`,
      {
        params: {
          name,
        },
      },
    );
    return true;
  }

  public async getIndexes(etype: string) {
    const indexes: {
      scope: 'data' | 'references' | 'tokens';
      name: string;
      property: string;
    }[] = [];

    for (let [scope, suffix] of [
      ['data', '_string_guid'],
      ['references', '_reference_guid'],
      ['tokens', '_token_guid'],
    ] as (
      | ['data', '_string_guid']
      | ['references', '_reference_guid']
      | ['tokens', '_token_guid']
    )[]) {
      const indexDefinitions = await this.queryArray(
        `SHOW INDEXES FROM ${MySQLDriver.escape(
          `${this.prefix}${scope}_${etype}`,
        )} WHERE \`Key_name\` LIKE @pattern AND \`Seq_in_index\`=1;`,
        {
          params: {
            pattern: `${this.prefix}${scope}_${etype}_id_custom_%${suffix}`,
          },
        },
      );
      for (const indexDefinition of indexDefinitions) {
        indexes.push({
          scope,
          name: (indexDefinition.Key_name as string).substring(
            `${this.prefix}${scope}_${etype}_id_custom_`.length,
            indexDefinition.Key_name.length - suffix.length,
          ),
          property:
            ((indexDefinition.Expression as string).match(
              /\s*\(?\s*`?name`?\s*=\s*(?:\w*)\\*'(.*?)\\*'/,
            ) ?? [])[1] ?? '',
        });
      }
    }

    return indexes;
  }

  public async addIndex(
    etype: string,
    definition: {
      scope: 'data' | 'references' | 'tokens';
      name: string;
      property: string;
    },
  ) {
    this.checkIndexName(definition.name);
    await this.deleteIndex(etype, definition.scope, definition.name);
    if (definition.scope === 'data') {
      await this.queryRun(
        `CREATE INDEX ${MySQLDriver.escape(
          `${this.prefix}data_${etype}_id_custom_${definition.name}_string_guid`,
        )} USING btree ON ${MySQLDriver.escape(
          `${this.prefix}data_${etype}`,
        )} (((\`name\` = ${MySQLDriver.escapeValue(definition.property)})), \`string\`(500), \`guid\`);`,
      );
      await this.queryRun(
        `CREATE INDEX ${MySQLDriver.escape(
          `${this.prefix}data_${etype}_id_custom_${definition.name}_number_guid`,
        )} USING btree ON ${MySQLDriver.escape(
          `${this.prefix}data_${etype}`,
        )} (((\`name\` = ${MySQLDriver.escapeValue(definition.property)})), \`number\`, \`guid\`);`,
      );
      await this.queryRun(
        `CREATE INDEX ${MySQLDriver.escape(
          `${this.prefix}data_${etype}_id_custom_${definition.name}_truthy_guid`,
        )} USING btree ON ${MySQLDriver.escape(
          `${this.prefix}data_${etype}`,
        )} (((\`name\` = ${MySQLDriver.escapeValue(definition.property)})), \`truthy\`, \`guid\`);`,
      );
      await this.queryRun(
        `CREATE INDEX ${MySQLDriver.escape(
          `${this.prefix}data_${etype}_id_custom_${definition.name}_json_guid`,
        )} USING btree ON ${MySQLDriver.escape(
          `${this.prefix}data_${etype}`,
        )} (((\`name\` = ${MySQLDriver.escapeValue(definition.property)})), (CAST(\`json\` AS CHAR(500)) COLLATE utf8mb4_bin), \`guid\`);`,
      );
    } else if (definition.scope === 'references') {
      await this.queryRun(
        `CREATE INDEX ${MySQLDriver.escape(
          `${this.prefix}references_${etype}_id_custom_${definition.name}_reference_guid`,
        )} USING btree ON ${MySQLDriver.escape(
          `${this.prefix}references_${etype}`,
        )} (((\`name\` = ${MySQLDriver.escapeValue(definition.property)})), \`reference\`, \`guid\`);`,
      );
    } else if (definition.scope === 'tokens') {
      await this.queryRun(
        `CREATE INDEX ${MySQLDriver.escape(
          `${this.prefix}tokens_${etype}_id_custom_${definition.name}_token_guid`,
        )} USING btree ON ${MySQLDriver.escape(
          `${this.prefix}tokens_${etype}`,
        )} (((\`name\` = ${MySQLDriver.escapeValue(definition.property)})), \`token\`, \`guid\`);`,
      );
    }
    return true;
  }

  public async deleteIndex(
    etype: string,
    scope: 'data' | 'references' | 'tokens',
    name: string,
  ) {
    this.checkIndexName(name);
    try {
      if (scope === 'data') {
        await this.queryRun(
          `DROP INDEX ${MySQLDriver.escape(
            `${this.prefix}data_${etype}_id_custom_${name}_string_guid`,
          )} ON ${MySQLDriver.escape(`${this.prefix}data_${etype}`)};`,
        );
        await this.queryRun(
          `DROP INDEX ${MySQLDriver.escape(
            `${this.prefix}data_${etype}_id_custom_${name}_number_guid`,
          )} ON ${MySQLDriver.escape(`${this.prefix}data_${etype}`)};`,
        );
        await this.queryRun(
          `DROP INDEX ${MySQLDriver.escape(
            `${this.prefix}data_${etype}_id_custom_${name}_truthy_guid`,
          )} ON ${MySQLDriver.escape(`${this.prefix}data_${etype}`)};`,
        );
        await this.queryRun(
          `DROP INDEX ${MySQLDriver.escape(
            `${this.prefix}data_${etype}_id_custom_${name}_json_guid`,
          )} ON ${MySQLDriver.escape(`${this.prefix}data_${etype}`)};`,
        );
      } else if (scope === 'references') {
        await this.queryRun(
          `DROP INDEX ${MySQLDriver.escape(
            `${this.prefix}references_${etype}_id_custom_${name}_reference_guid`,
          )} ON ${MySQLDriver.escape(`${this.prefix}references_${etype}`)};`,
        );
      } else if (scope === 'tokens') {
        await this.queryRun(
          `DROP INDEX ${MySQLDriver.escape(
            `${this.prefix}tokens_${etype}_id_custom_${name}_token_guid`,
          )} ON ${MySQLDriver.escape(`${this.prefix}tokens_${etype}`)};`,
        );
      }
    } catch (e: any) {
      if (e?.errorCode !== 1091) {
        throw e;
      }
    }
    return true;
  }

  public async getEtypes() {
    const tables = await this.queryArray(
      'SELECT `table_name` AS `table_name` FROM `information_schema`.`tables` WHERE `table_schema`=@db AND `table_name` LIKE @prefix;',
      {
        params: {
          db: this.config.database,
          prefix: this.prefix + 'entities_' + '%',
        },
      },
    );
    const etypes: string[] = [];
    for (const table of tables) {
      etypes.push(table.table_name.substr((this.prefix + 'entities_').length));
    }

    return etypes;
  }

  public async *exportDataIterator(): AsyncGenerator<
    { type: 'comment' | 'uid' | 'entity'; content: string },
    void,
    false | undefined
  > {
    if (
      yield {
        type: 'comment',
        content: `#nex2
# Nymph Entity Exchange v2
# http://nymph.io
#
# Generation Time: ${new Date().toLocaleString()}
`,
      }
    ) {
      return;
    }

    if (
      yield {
        type: 'comment',
        content: `

#
# UIDs
#

`,
      }
    ) {
      return;
    }

    // Export UIDs.
    let uids = await this.queryArray(
      `SELECT * FROM ${MySQLDriver.escape(
        `${this.prefix}uids`,
      )} ORDER BY \`name\`;`,
    );
    for (const uid of uids) {
      if (yield { type: 'uid', content: `<${uid.name}>[${uid.cur_uid}]\n` }) {
        return;
      }
    }

    if (
      yield {
        type: 'comment',
        content: `

#
# Entities
#

`,
      }
    ) {
      return;
    }

    // Get the etypes.
    const etypes = await this.getEtypes();

    for (const etype of etypes) {
      // Export entities.
      const entityIterator = this.exportEntityInternal(etype);
      for await (let content of entityIterator) {
        yield { type: 'entity', content };
      }
    }
  }

  public async exportEntity(etype: string, guid: string): Promise<string> {
    const entityIterator = this.exportEntityInternal(etype, guid);
    let exportContent = '';
    for await (let content of entityIterator) {
      exportContent += content;
    }

    return exportContent;
  }

  private async *exportEntityInternal(
    etype: string,
    guid?: string,
  ): AsyncGenerator<string, void, false | undefined> {
    // Export entities.
    const dataIterator = (
      await this.queryArray(
        `SELECT LOWER(HEX(e.\`guid\`)) AS \`guid\`, e.\`tags\`, e.\`cdate\`, e.\`mdate\`, LOWER(HEX(e.\`user\`)) AS \`user\`, LOWER(HEX(e.\`group\`)) AS \`group\`, e.\`acUser\`, e.\`acGroup\`, e.\`acOther\`, e.\`acRead\`, e.\`acWrite\`, e.\`acFull\`, d.\`name\`, d.\`value\`, d.\`json\`, d.\`string\`, d.\`number\`
          FROM ${MySQLDriver.escape(`${this.prefix}entities_${etype}`)} e
          LEFT JOIN ${MySQLDriver.escape(
            `${this.prefix}data_${etype}`,
          )} d ON e.\`guid\`=d.\`guid\`${guid == null ? '' : ` WHERE e.\`guid\`=UNHEX(@guid)`}
          ORDER BY e.\`guid\`, d.\`name\`;`,
        guid == null ? undefined : { params: { guid } },
      )
    )[Symbol.iterator]();
    let datum = dataIterator.next();
    while (!datum.done) {
      const guid = datum.value.guid;
      const tags = MySQLDriver.unescapeTags(
        datum.value.tags
          .slice(1, -1)
          .split(' ')
          .filter((tag: string) => tag),
      ).join(',');
      const cdate = datum.value.cdate;
      const mdate = datum.value.mdate;
      const user = datum.value.user;
      const group = datum.value.group;
      const acUser = datum.value.acUser;
      const acGroup = datum.value.acGroup;
      const acOther = datum.value.acOther;
      const acRead = datum.value.acRead?.slice(1, -1).split(' ');
      const acWrite = datum.value.acWrite?.slice(1, -1).split(' ');
      const acFull = datum.value.acFull?.slice(1, -1).split(' ');
      let currentEntityExport: string[] = [];
      currentEntityExport.push(
        `{${guid}}<${etype}>[${tags.replace(/\n/g, () => '\\n')}]`,
      );
      currentEntityExport.push(`\tcdate=${JSON.stringify(cdate)}`);
      currentEntityExport.push(`\tmdate=${JSON.stringify(mdate)}`);
      if (this.nymph.tilmeld != null) {
        if (user != null) {
          currentEntityExport.push(
            `\tuser=${JSON.stringify(['nymph_entity_reference', user, 'User'])}`,
          );
        }
        if (group != null) {
          currentEntityExport.push(
            `\tgroup=${JSON.stringify(['nymph_entity_reference', group, 'Group'])}`,
          );
        }
        if (acUser != null) {
          currentEntityExport.push(`\tacUser=${JSON.stringify(acUser)}`);
        }
        if (acGroup != null) {
          currentEntityExport.push(`\tacGroup=${JSON.stringify(acGroup)}`);
        }
        if (acOther != null) {
          currentEntityExport.push(`\tacOther=${JSON.stringify(acOther)}`);
        }
        if (acRead != null) {
          currentEntityExport.push(`\tacRead=${JSON.stringify(acRead)}`);
        }
        if (acWrite != null) {
          currentEntityExport.push(`\tacWrite=${JSON.stringify(acWrite)}`);
        }
        if (acFull != null) {
          currentEntityExport.push(`\tacFull=${JSON.stringify(acFull)}`);
        }
      }
      if (datum.value.name != null) {
        // This do will keep going and adding the data until the
        // next entity is reached. $row will end on the next entity.
        do {
          const value =
            datum.value.value === 'N'
              ? JSON.stringify(datum.value.number)
              : datum.value.value === 'S'
                ? JSON.stringify(datum.value.string)
                : datum.value.value === 'J'
                  ? JSON.stringify(datum.value.json)
                  : datum.value.value;
          currentEntityExport.push(
            `\t${datum.value.name.replace(/\n/g, () => '\\n')}=${value}`,
          );
          datum = dataIterator.next();
        } while (!datum.done && datum.value.guid === guid);
      } else {
        // Make sure that datum is incremented :)
        datum = dataIterator.next();
      }
      currentEntityExport.push('');

      if (yield currentEntityExport.join('\n')) {
        return;
      }
    }
  }

  /**
   * Generate the MySQL query.
   * @param options The options array.
   * @param formattedSelectors The formatted selector array.
   * @param etype
   * @param count Used to track internal params.
   * @param params Used to store internal params.
   * @param subquery Whether only a subquery should be returned.
   * @returns The SQL query.
   */
  private makeEntityQuery(
    options: Options,
    formattedSelectors: FormattedSelector[],
    etype: string,
    count = { i: 0 },
    params: { [k: string]: any } = {},
    subquery = false,
    tableSuffix = '',
    etypes: string[] = [],
    guidSelector: string | undefined = undefined,
    guidExplicitSelector: ((guid: string) => string) | undefined = undefined,
  ) {
    if (typeof options.class?.alterOptions === 'function') {
      options = options.class.alterOptions(options);
    }
    const eTable = `e${tableSuffix}`;
    const dTable = `d${tableSuffix}`;
    const fTable = `f${tableSuffix}`;
    const ieTable = `ie${tableSuffix}`;
    const countTable = `count${tableSuffix}`;
    const sTable = `s${tableSuffix}`;
    const sort = options.sort == null ? 'cdate' : `${options.sort}`;
    const queryParts = this.iterateSelectorsForQuery(
      formattedSelectors,
      ({ key, value, typeIsOr, typeIsNot }) => {
        const clauseNot = key.startsWith('!');
        let curQuery = '';
        for (const curValue of value) {
          switch (key) {
            case 'guid':
            case '!guid':
              for (const curGuid of curValue) {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const guid = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  ieTable +
                  '.`guid`=UNHEX(@' +
                  guid +
                  ')';
                params[guid] = curGuid;
              }
              break;
            case 'tag':
            case '!tag':
              if (xor(typeIsNot, clauseNot)) {
                if (typeIsOr) {
                  for (const curTag of curValue) {
                    if (curQuery) {
                      curQuery += ' OR ';
                    }
                    const tag = `param${++count.i}`;
                    curQuery += ieTable + '.`tags` NOT REGEXP @' + tag;
                    params[tag] = ' ' + MySQLDriver.escapeTag(curTag) + ' ';
                  }
                } else {
                  const tag = `param${++count.i}`;
                  curQuery += ieTable + '.`tags` NOT REGEXP @' + tag;
                  params[tag] =
                    ' (' + MySQLDriver.escapeTags(curValue).join('|') + ') ';
                }
              } else {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const groupQueryParam = `param${++count.i}`;
                let groupQuery = '';
                for (const curTag of curValue) {
                  groupQuery +=
                    (typeIsOr ? ' ' : ' +') + MySQLDriver.escapeTag(curTag);
                }
                curQuery +=
                  'MATCH (' +
                  ieTable +
                  '.`tags`) AGAINST (@' +
                  groupQueryParam +
                  ' IN BOOLEAN MODE)';
                params[groupQueryParam] = groupQuery;
              }
              break;
            case 'defined':
            case '!defined':
              for (const curVar of curValue) {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                if (
                  curVar === 'cdate' ||
                  curVar === 'mdate' ||
                  (this.nymph.tilmeld != null &&
                    (curVar === 'user' ||
                      curVar === 'group' ||
                      curVar === 'acUser' ||
                      curVar === 'acGroup' ||
                      curVar === 'acOther' ||
                      curVar === 'acRead' ||
                      curVar === 'acWrite' ||
                      curVar === 'acFull'))
                ) {
                  curQuery +=
                    (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                    '(' +
                    ieTable +
                    '.' +
                    MySQLDriver.escape(curVar) +
                    ' IS NOT NULL)';
                } else {
                  const name = `param${++count.i}`;
                  curQuery +=
                    (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                    'EXISTS (SELECT `guid` FROM ' +
                    MySQLDriver.escape(this.prefix + 'data_' + etype) +
                    ' WHERE `guid`=' +
                    ieTable +
                    '.`guid` AND `name`=@' +
                    name +
                    ')';
                  params[name] = curVar;
                }
              }
              break;
            case 'truthy':
            case '!truthy':
              for (const curVar of curValue) {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                if (
                  curVar === 'cdate' ||
                  curVar === 'mdate' ||
                  (this.nymph.tilmeld != null &&
                    (curVar === 'user' ||
                      curVar === 'group' ||
                      curVar === 'acUser' ||
                      curVar === 'acGroup' ||
                      curVar === 'acOther' ||
                      curVar === 'acRead' ||
                      curVar === 'acWrite' ||
                      curVar === 'acFull'))
                ) {
                  curQuery +=
                    (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                    '(' +
                    ieTable +
                    '.' +
                    MySQLDriver.escape(curVar) +
                    ' IS NOT NULL)';
                } else {
                  const name = `param${++count.i}`;
                  curQuery +=
                    (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                    'EXISTS (SELECT `guid` FROM ' +
                    MySQLDriver.escape(this.prefix + 'data_' + etype) +
                    ' WHERE `guid`=' +
                    ieTable +
                    '.`guid` AND `name`=@' +
                    name +
                    ' AND `truthy`=TRUE)';
                  params[name] = curVar;
                }
              }
              break;
            case 'equal':
            case '!equal':
              if (
                curValue[0] === 'cdate' ||
                curValue[0] === 'mdate' ||
                (this.nymph.tilmeld != null &&
                  (curValue[0] === 'acUser' ||
                    curValue[0] === 'acGroup' ||
                    curValue[0] === 'acOther'))
              ) {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  ieTable +
                  '.' +
                  MySQLDriver.escape(curValue[0]) +
                  '=@' +
                  value;
                params[value] = isNaN(Number(curValue[1]))
                  ? null
                  : Number(curValue[1]);
              } else if (
                this.nymph.tilmeld != null &&
                (curValue[0] === 'user' || curValue[0] === 'group')
              ) {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  ieTable +
                  '.' +
                  MySQLDriver.escape(curValue[0]) +
                  '=UNHEX(@' +
                  value +
                  ')';
                params[value] = `${curValue[1]}`;
              } else if (
                this.nymph.tilmeld != null &&
                (curValue[0] === 'acRead' ||
                  curValue[0] === 'acWrite' ||
                  curValue[0] === 'acFull')
              ) {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  ieTable +
                  '.' +
                  MySQLDriver.escape(curValue[0]) +
                  '=@' +
                  value;
                params[value] = Array.isArray(curValue[1])
                  ? ' ' + MySQLDriver.escapeTags(curValue[1]).join(' ') + ' '
                  : '';
              } else if (typeof curValue[1] === 'number') {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const name = `param${++count.i}`;
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  'EXISTS (SELECT `guid` FROM ' +
                  MySQLDriver.escape(this.prefix + 'data_' + etype) +
                  ' WHERE `guid`=' +
                  ieTable +
                  '.`guid` AND `name`=@' +
                  name +
                  ' AND `number`=@' +
                  value +
                  ')';
                params[name] = curValue[0];
                params[value] = curValue[1];
              } else if (typeof curValue[1] === 'string') {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const name = `param${++count.i}`;
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  'EXISTS (SELECT `guid` FROM ' +
                  MySQLDriver.escape(this.prefix + 'data_' + etype) +
                  ' WHERE `guid`=' +
                  ieTable +
                  '.`guid` AND `name`=@' +
                  name +
                  ' AND `string`=@' +
                  value +
                  ')';
                params[name] = curValue[0];
                params[value] = curValue[1];
              } else {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                let svalue: string;
                if (
                  curValue[1] instanceof Object &&
                  typeof curValue[1].toReference === 'function'
                ) {
                  svalue = JSON.stringify(curValue[1].toReference());
                } else {
                  svalue = JSON.stringify(curValue[1]);
                }
                const name = `param${++count.i}`;
                const value = `param${++count.i}`;
                if (svalue.length < 500) {
                  curQuery +=
                    (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                    'EXISTS (SELECT `guid` FROM ' +
                    MySQLDriver.escape(this.prefix + 'data_' + etype) +
                    ' WHERE `guid`=' +
                    ieTable +
                    '.`guid` AND `name`=@' +
                    name +
                    ' AND (CAST(`json` AS CHAR(500)) COLLATE utf8mb4_bin)=CAST(CAST(@' +
                    value +
                    ' AS JSON) AS CHAR(500)))';
                } else {
                  curQuery +=
                    (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                    'EXISTS (SELECT `guid` FROM ' +
                    MySQLDriver.escape(this.prefix + 'data_' + etype) +
                    ' WHERE `guid`=' +
                    ieTable +
                    '.`guid` AND `name`=@' +
                    name +
                    ' AND `json`=CAST(@' +
                    value +
                    ' AS JSON))';
                }
                params[name] = curValue[0];
                params[value] = svalue;
              }
              break;
            case 'contain':
            case '!contain':
              if (
                curValue[0] === 'cdate' ||
                curValue[0] === 'mdate' ||
                (this.nymph.tilmeld != null &&
                  (curValue[0] === 'acUser' ||
                    curValue[0] === 'acGroup' ||
                    curValue[0] === 'acOther'))
              ) {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  ieTable +
                  '.' +
                  MySQLDriver.escape(curValue[0]) +
                  '=@' +
                  value;
                params[value] = isNaN(Number(curValue[1]))
                  ? null
                  : Number(curValue[1]);
              } else if (
                this.nymph.tilmeld != null &&
                (curValue[0] === 'user' || curValue[0] === 'group')
              ) {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  ieTable +
                  '.' +
                  MySQLDriver.escape(curValue[0]) +
                  '=UNHEX(@' +
                  value +
                  ')';
                params[value] = `${curValue[1]}`;
              } else if (
                this.nymph.tilmeld != null &&
                (curValue[0] === 'acRead' ||
                  curValue[0] === 'acWrite' ||
                  curValue[0] === 'acFull')
              ) {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const queryParam = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  'MATCH (' +
                  ieTable +
                  '.' +
                  MySQLDriver.escape(curValue[0]) +
                  ') AGAINST (@' +
                  queryParam +
                  ' IN BOOLEAN MODE)';
                params[queryParam] = '+' + curValue[1];
              } else {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                let svalue: string;
                if (
                  curValue[1] instanceof Object &&
                  typeof curValue[1].toReference === 'function'
                ) {
                  svalue = JSON.stringify(curValue[1].toReference());
                } else {
                  svalue = JSON.stringify(curValue[1]);
                }
                const name = `param${++count.i}`;
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  'EXISTS (SELECT `guid` FROM ' +
                  MySQLDriver.escape(this.prefix + 'data_' + etype) +
                  ' WHERE `guid`=' +
                  ieTable +
                  '.`guid` AND `name`=@' +
                  name +
                  ' AND JSON_CONTAINS(`json`, @' +
                  value +
                  '))';
                params[name] = curValue[0];
                params[value] = svalue;
              }
              break;
            case 'search':
            case '!search':
              if (
                curValue[0] === 'cdate' ||
                curValue[0] === 'mdate' ||
                (this.nymph.tilmeld != null &&
                  (curValue[0] === 'user' ||
                    curValue[0] === 'group' ||
                    curValue[0] === 'acUser' ||
                    curValue[0] === 'acGroup' ||
                    curValue[0] === 'acOther' ||
                    curValue[0] === 'acRead' ||
                    curValue[0] === 'acWrite' ||
                    curValue[0] === 'acFull'))
              ) {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') + '(FALSE)';
              } else {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }

                const parsedFTSQuery = this.tokenizer.parseSearchQuery(
                  curValue[1],
                );

                if (!parsedFTSQuery.length) {
                  curQuery +=
                    (xor(typeIsNot, clauseNot) ? 'NOT ' : '') + '(FALSE)';
                } else {
                  const name = `param${++count.i}`;

                  const queryPartToken = (term: SearchTerm) => {
                    const value = `param${++count.i}`;
                    params[value] = term.token;
                    return (
                      'EXISTS (SELECT `guid` FROM ' +
                      MySQLDriver.escape(this.prefix + 'tokens_' + etype) +
                      ' WHERE `guid`=' +
                      ieTable +
                      '.`guid` AND `name`=@' +
                      name +
                      ' AND `token`=@' +
                      value +
                      (term.nostemmed ? ' AND `stem`=FALSE' : '') +
                      ')'
                    );
                  };

                  const queryPartSeries = (series: SearchSeriesTerm) => {
                    const tokenTableSuffix = makeTableSuffix();
                    const tokenParts = series.tokens.map((token, i) => {
                      const value = `param${++count.i}`;
                      params[value] = token.token;
                      return {
                        fromClause:
                          i === 0
                            ? 'FROM ' +
                              MySQLDriver.escape(
                                this.prefix + 'tokens_' + etype,
                              ) +
                              ' t' +
                              tokenTableSuffix +
                              '0'
                            : 'JOIN ' +
                              MySQLDriver.escape(
                                this.prefix + 'tokens_' + etype,
                              ) +
                              ' t' +
                              tokenTableSuffix +
                              i +
                              ' ON t' +
                              tokenTableSuffix +
                              i +
                              '.`guid` = t' +
                              tokenTableSuffix +
                              '0.`guid` AND t' +
                              tokenTableSuffix +
                              i +
                              '.`name` = t' +
                              tokenTableSuffix +
                              '0.`name` AND t' +
                              tokenTableSuffix +
                              i +
                              '.`position` = t' +
                              tokenTableSuffix +
                              '0.`position` + ' +
                              i,
                        whereClause:
                          't' +
                          tokenTableSuffix +
                          i +
                          '.`token`=@' +
                          value +
                          (token.nostemmed
                            ? ' AND t' + tokenTableSuffix + i + '.`stem`=FALSE'
                            : ''),
                      };
                    });
                    return (
                      'EXISTS (SELECT t' +
                      tokenTableSuffix +
                      '0.`guid` ' +
                      tokenParts.map((part) => part.fromClause).join(' ') +
                      ' WHERE t' +
                      tokenTableSuffix +
                      '0.`guid`=' +
                      ieTable +
                      '.`guid` AND t' +
                      tokenTableSuffix +
                      '0.`name`=@' +
                      name +
                      ' AND ' +
                      tokenParts.map((part) => part.whereClause).join(' AND ') +
                      ')'
                    );
                  };

                  const queryPartTerm = (
                    term:
                      | SearchTerm
                      | SearchOrTerm
                      | SearchNotTerm
                      | SearchSeriesTerm,
                  ): string => {
                    if (term.type === 'series') {
                      return queryPartSeries(term);
                    } else if (term.type === 'not') {
                      return 'NOT ' + queryPartTerm(term.operand);
                    } else if (term.type === 'or') {
                      let queryParts: string[] = [];
                      for (let operand of term.operands) {
                        queryParts.push(queryPartTerm(operand));
                      }
                      return '(' + queryParts.join(' OR ') + ')';
                    }
                    return queryPartToken(term);
                  };

                  // Run through the query and add terms.
                  let termStrings: string[] = [];
                  for (let term of parsedFTSQuery) {
                    termStrings.push(queryPartTerm(term));
                  }

                  curQuery +=
                    (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                    '(' +
                    termStrings.join(' AND ') +
                    ')';

                  params[name] = curValue[0];
                }
              }
              break;
            case 'match':
            case '!match':
              if (
                curValue[0] === 'cdate' ||
                curValue[0] === 'mdate' ||
                (this.nymph.tilmeld != null &&
                  (curValue[0] === 'user' ||
                    curValue[0] === 'group' ||
                    curValue[0] === 'acUser' ||
                    curValue[0] === 'acGroup' ||
                    curValue[0] === 'acOther' ||
                    curValue[0] === 'acRead' ||
                    curValue[0] === 'acWrite' ||
                    curValue[0] === 'acFull'))
              ) {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  '(' +
                  ieTable +
                  '.' +
                  MySQLDriver.escape(curValue[0]) +
                  ' REGEXP @' +
                  value +
                  ')';
                params[value] = curValue[1];
              } else {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const name = `param${++count.i}`;
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  'EXISTS (SELECT `guid` FROM ' +
                  MySQLDriver.escape(this.prefix + 'data_' + etype) +
                  ' WHERE `guid`=' +
                  ieTable +
                  '.`guid` AND `name`=@' +
                  name +
                  ' AND `string` REGEXP @' +
                  value +
                  ')';
                params[name] = curValue[0];
                params[value] = curValue[1];
              }
              break;
            case 'imatch':
            case '!imatch':
              if (
                curValue[0] === 'cdate' ||
                curValue[0] === 'mdate' ||
                (this.nymph.tilmeld != null &&
                  (curValue[0] === 'user' ||
                    curValue[0] === 'group' ||
                    curValue[0] === 'acUser' ||
                    curValue[0] === 'acGroup' ||
                    curValue[0] === 'acOther' ||
                    curValue[0] === 'acRead' ||
                    curValue[0] === 'acWrite' ||
                    curValue[0] === 'acFull'))
              ) {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  '(' +
                  ieTable +
                  '.' +
                  MySQLDriver.escape(curValue[0]) +
                  ' REGEXP @' +
                  value +
                  ')';
                params[value] = curValue[1];
              } else {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const name = `param${++count.i}`;
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  'EXISTS (SELECT `guid` FROM ' +
                  MySQLDriver.escape(this.prefix + 'data_' + etype) +
                  ' WHERE `guid`=' +
                  ieTable +
                  '.`guid` AND `name`=@' +
                  name +
                  ' AND LOWER(`string`) REGEXP LOWER(@' +
                  value +
                  '))';
                params[name] = curValue[0];
                params[value] = curValue[1];
              }
              break;
            case 'like':
            case '!like':
              if (
                curValue[0] === 'cdate' ||
                curValue[0] === 'mdate' ||
                (this.nymph.tilmeld != null &&
                  (curValue[0] === 'user' ||
                    curValue[0] === 'group' ||
                    curValue[0] === 'acUser' ||
                    curValue[0] === 'acGroup' ||
                    curValue[0] === 'acOther' ||
                    curValue[0] === 'acRead' ||
                    curValue[0] === 'acWrite' ||
                    curValue[0] === 'acFull'))
              ) {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  '(' +
                  ieTable +
                  '.' +
                  MySQLDriver.escape(curValue[0]) +
                  ' LIKE @' +
                  value +
                  ')';
                params[value] = curValue[1];
              } else {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const name = `param${++count.i}`;
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  'EXISTS (SELECT `guid` FROM ' +
                  MySQLDriver.escape(this.prefix + 'data_' + etype) +
                  ' WHERE `guid`=' +
                  ieTable +
                  '.`guid` AND `name`=@' +
                  name +
                  ' AND `string` LIKE @' +
                  value +
                  ')';
                params[name] = curValue[0];
                params[value] = curValue[1];
              }
              break;
            case 'ilike':
            case '!ilike':
              if (
                curValue[0] === 'cdate' ||
                curValue[0] === 'mdate' ||
                (this.nymph.tilmeld != null &&
                  (curValue[0] === 'user' ||
                    curValue[0] === 'group' ||
                    curValue[0] === 'acUser' ||
                    curValue[0] === 'acGroup' ||
                    curValue[0] === 'acOther' ||
                    curValue[0] === 'acRead' ||
                    curValue[0] === 'acWrite' ||
                    curValue[0] === 'acFull'))
              ) {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  '(' +
                  ieTable +
                  '.' +
                  MySQLDriver.escape(curValue[0]) +
                  ' LIKE @' +
                  value +
                  ')';
                params[value] = curValue[1];
              } else {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const name = `param${++count.i}`;
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  'EXISTS (SELECT `guid` FROM ' +
                  MySQLDriver.escape(this.prefix + 'data_' + etype) +
                  ' WHERE `guid`=' +
                  ieTable +
                  '.`guid` AND `name`=@' +
                  name +
                  ' AND LOWER(`string`) LIKE LOWER(@' +
                  value +
                  '))';
                params[name] = curValue[0];
                params[value] = curValue[1];
              }
              break;
            case 'gt':
            case '!gt':
              if (
                curValue[0] === 'cdate' ||
                curValue[0] === 'mdate' ||
                (this.nymph.tilmeld != null &&
                  (curValue[0] === 'user' ||
                    curValue[0] === 'group' ||
                    curValue[0] === 'acUser' ||
                    curValue[0] === 'acGroup' ||
                    curValue[0] === 'acOther' ||
                    curValue[0] === 'acRead' ||
                    curValue[0] === 'acWrite' ||
                    curValue[0] === 'acFull'))
              ) {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  ieTable +
                  '.' +
                  MySQLDriver.escape(curValue[0]) +
                  '>@' +
                  value;
                params[value] = isNaN(Number(curValue[1]))
                  ? null
                  : Number(curValue[1]);
              } else {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const name = `param${++count.i}`;
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  'EXISTS (SELECT `guid` FROM ' +
                  MySQLDriver.escape(this.prefix + 'data_' + etype) +
                  ' WHERE `guid`=' +
                  ieTable +
                  '.`guid` AND `name`=@' +
                  name +
                  ' AND `number`>@' +
                  value +
                  ')';
                params[name] = curValue[0];
                params[value] = isNaN(Number(curValue[1]))
                  ? null
                  : Number(curValue[1]);
              }
              break;
            case 'gte':
            case '!gte':
              if (
                curValue[0] === 'cdate' ||
                curValue[0] === 'mdate' ||
                (this.nymph.tilmeld != null &&
                  (curValue[0] === 'user' ||
                    curValue[0] === 'group' ||
                    curValue[0] === 'acUser' ||
                    curValue[0] === 'acGroup' ||
                    curValue[0] === 'acOther' ||
                    curValue[0] === 'acRead' ||
                    curValue[0] === 'acWrite' ||
                    curValue[0] === 'acFull'))
              ) {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  ieTable +
                  '.' +
                  MySQLDriver.escape(curValue[0]) +
                  '>=@' +
                  value;
                params[value] = isNaN(Number(curValue[1]))
                  ? null
                  : Number(curValue[1]);
              } else {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const name = `param${++count.i}`;
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  'EXISTS (SELECT `guid` FROM ' +
                  MySQLDriver.escape(this.prefix + 'data_' + etype) +
                  ' WHERE `guid`=' +
                  ieTable +
                  '.`guid` AND `name`=@' +
                  name +
                  ' AND `number`>=@' +
                  value +
                  ')';
                params[name] = curValue[0];
                params[value] = isNaN(Number(curValue[1]))
                  ? null
                  : Number(curValue[1]);
              }
              break;
            case 'lt':
            case '!lt':
              if (
                curValue[0] === 'cdate' ||
                curValue[0] === 'mdate' ||
                (this.nymph.tilmeld != null &&
                  (curValue[0] === 'user' ||
                    curValue[0] === 'group' ||
                    curValue[0] === 'acUser' ||
                    curValue[0] === 'acGroup' ||
                    curValue[0] === 'acOther' ||
                    curValue[0] === 'acRead' ||
                    curValue[0] === 'acWrite' ||
                    curValue[0] === 'acFull'))
              ) {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  ieTable +
                  '.' +
                  MySQLDriver.escape(curValue[0]) +
                  '<@' +
                  value;
                params[value] = isNaN(Number(curValue[1]))
                  ? null
                  : Number(curValue[1]);
              } else {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const name = `param${++count.i}`;
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  'EXISTS (SELECT `guid` FROM ' +
                  MySQLDriver.escape(this.prefix + 'data_' + etype) +
                  ' WHERE `guid`=' +
                  ieTable +
                  '.`guid` AND `name`=@' +
                  name +
                  ' AND `number`<@' +
                  value +
                  ')';
                params[name] = curValue[0];
                params[value] = isNaN(Number(curValue[1]))
                  ? null
                  : Number(curValue[1]);
              }
              break;
            case 'lte':
            case '!lte':
              if (
                curValue[0] === 'cdate' ||
                curValue[0] === 'mdate' ||
                (this.nymph.tilmeld != null &&
                  (curValue[0] === 'user' ||
                    curValue[0] === 'group' ||
                    curValue[0] === 'acUser' ||
                    curValue[0] === 'acGroup' ||
                    curValue[0] === 'acOther' ||
                    curValue[0] === 'acRead' ||
                    curValue[0] === 'acWrite' ||
                    curValue[0] === 'acFull'))
              ) {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  ieTable +
                  '.' +
                  MySQLDriver.escape(curValue[0]) +
                  '<=@' +
                  value;
                params[value] = isNaN(Number(curValue[1]))
                  ? null
                  : Number(curValue[1]);
              } else {
                if (curQuery) {
                  curQuery += typeIsOr ? ' OR ' : ' AND ';
                }
                const name = `param${++count.i}`;
                const value = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  'EXISTS (SELECT `guid` FROM ' +
                  MySQLDriver.escape(this.prefix + 'data_' + etype) +
                  ' WHERE `guid`=' +
                  ieTable +
                  '.`guid` AND `name`=@' +
                  name +
                  ' AND `number`<=@' +
                  value +
                  ')';
                params[name] = curValue[0];
                params[value] = isNaN(Number(curValue[1]))
                  ? null
                  : Number(curValue[1]);
              }
              break;
            case 'ref':
            case '!ref':
              let curQguid: string;
              if (typeof curValue[1] === 'string') {
                curQguid = curValue[1];
              } else if ('guid' in curValue[1]) {
                curQguid = curValue[1].guid;
              } else {
                curQguid = `${curValue[1]}`;
              }
              if (curQuery) {
                curQuery += typeIsOr ? ' OR ' : ' AND ';
              }
              if (
                this.nymph.tilmeld != null &&
                (curValue[0] === 'user' || curValue[0] === 'group')
              ) {
                const guid = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  ieTable +
                  '.' +
                  MySQLDriver.escape(curValue[0]) +
                  '=UNHEX(@' +
                  guid +
                  ')';
                params[guid] = curQguid;
              } else if (
                this.nymph.tilmeld != null &&
                (curValue[0] === 'acRead' ||
                  curValue[0] === 'acWrite' ||
                  curValue[0] === 'acFull')
              ) {
                const queryParam = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  'MATCH (' +
                  ieTable +
                  '.' +
                  MySQLDriver.escape(curValue[0]) +
                  ') AGAINST (@' +
                  queryParam +
                  ' IN BOOLEAN MODE)';
                params[queryParam] = '+' + curQguid;
              } else {
                const name = `param${++count.i}`;
                const guid = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  'EXISTS (SELECT `guid` FROM ' +
                  MySQLDriver.escape(this.prefix + 'references_' + etype) +
                  ' WHERE `guid`=' +
                  ieTable +
                  '.`guid` AND `name`=@' +
                  name +
                  ' AND `reference`=UNHEX(@' +
                  guid +
                  '))';
                params[name] = curValue[0];
                params[guid] = curQguid;
              }
              break;
            case 'selector':
            case '!selector':
              const innerquery = this.makeEntityQuery(
                { ...options, sort: null, limit: undefined },
                [curValue],
                etype,
                count,
                params,
                true,
                tableSuffix,
                etypes,
              );
              if (curQuery) {
                curQuery += typeIsOr ? ' OR ' : ' AND ';
              }
              curQuery +=
                (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                '(' +
                innerquery.query +
                ')';
              break;
            case 'qref':
            case '!qref':
              const referenceTableSuffix = makeTableSuffix();
              const [qrefOptions, ...qrefSelectors] = curValue[1] as [
                Options,
                ...FormattedSelector[],
              ];
              const QrefEntityClass = qrefOptions.class as EntityConstructor;
              etypes.push(QrefEntityClass.ETYPE);
              if (curQuery) {
                curQuery += typeIsOr ? ' OR ' : ' AND ';
              }
              if (
                this.nymph.tilmeld != null &&
                (curValue[0] === 'user' || curValue[0] === 'group')
              ) {
                const qrefQuery = this.makeEntityQuery(
                  {
                    ...qrefOptions,
                    sort: qrefOptions.sort ?? null,
                    return: 'guid',
                    class: QrefEntityClass,
                  },
                  qrefSelectors,
                  QrefEntityClass.ETYPE,
                  count,
                  params,
                  false,
                  makeTableSuffix(),
                  etypes,
                  'r' +
                    referenceTableSuffix +
                    '.' +
                    MySQLDriver.escape(curValue[0]),
                );

                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  'EXISTS (SELECT `guid` FROM ' +
                  MySQLDriver.escape(this.prefix + 'entities_' + etype) +
                  ' r' +
                  referenceTableSuffix +
                  ' WHERE r' +
                  referenceTableSuffix +
                  '.`guid`=' +
                  ieTable +
                  '.`guid` AND EXISTS (' +
                  qrefQuery.query +
                  '))';
              } else if (
                this.nymph.tilmeld != null &&
                (curValue[0] === 'acRead' ||
                  curValue[0] === 'acWrite' ||
                  curValue[0] === 'acFull')
              ) {
                const qrefQuery = this.makeEntityQuery(
                  {
                    ...qrefOptions,
                    sort: qrefOptions.sort ?? null,
                    return: 'guid',
                    class: QrefEntityClass,
                  },
                  qrefSelectors,
                  QrefEntityClass.ETYPE,
                  count,
                  params,
                  false,
                  makeTableSuffix(),
                  etypes,
                  undefined,
                  (guid) =>
                    ieTable +
                    '.' +
                    MySQLDriver.escape(curValue[0]) +
                    " LIKE CONCAT('% ', LOWER(HEX(" +
                    guid +
                    ")), ' %')",
                );

                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  'EXISTS (' +
                  qrefQuery.query +
                  ')';
              } else {
                const qrefQuery = this.makeEntityQuery(
                  {
                    ...qrefOptions,
                    sort: qrefOptions.sort ?? null,
                    return: 'guid',
                    class: QrefEntityClass,
                  },
                  qrefSelectors,
                  QrefEntityClass.ETYPE,
                  count,
                  params,
                  false,
                  makeTableSuffix(),
                  etypes,
                  'r' + referenceTableSuffix + '.`reference`',
                );
                const qrefName = `param${++count.i}`;
                curQuery +=
                  (xor(typeIsNot, clauseNot) ? 'NOT ' : '') +
                  'EXISTS (SELECT `guid` FROM ' +
                  MySQLDriver.escape(this.prefix + 'references_' + etype) +
                  ' r' +
                  referenceTableSuffix +
                  ' WHERE r' +
                  referenceTableSuffix +
                  '.`guid`=' +
                  ieTable +
                  '.`guid` AND r' +
                  referenceTableSuffix +
                  '.`name`=@' +
                  qrefName +
                  ' AND EXISTS (' +
                  qrefQuery.query +
                  '))';
                params[qrefName] = curValue[0];
              }
              break;
          }
        }
        return curQuery;
      },
    );

    let sortBy: string;
    let sortByInner: string;
    let sortJoin = '';
    let sortJoinInner = '';
    const order = options.reverse ? ' DESC' : '';
    if (sort == null) {
      sortBy = '';
      sortByInner = '';
    } else {
      switch (sort) {
        case 'mdate':
          sortBy = `ORDER BY ${eTable}.\`mdate\`${order}`;
          sortByInner = `ORDER BY ${ieTable}.\`mdate\`${order}`;
          break;
        case 'cdate':
          sortBy = `ORDER BY ${eTable}.\`cdate\`${order}`;
          sortByInner = `ORDER BY ${ieTable}.\`cdate\`${order}`;
          break;
        default:
          const name = `param${++count.i}`;
          sortJoin = `LEFT JOIN (
              SELECT \`guid\`, \`string\`, \`number\`
              FROM ${MySQLDriver.escape(this.prefix + 'data_' + etype)}
              WHERE \`name\`=@${name}
              ORDER BY \`number\`${order}, \`string\`${order}
            ) ${sTable} ON ${eTable}.\`guid\`=${sTable}.\`guid\``;
          sortJoinInner = `LEFT JOIN (
              SELECT \`guid\`, \`string\`, \`number\`
              FROM ${MySQLDriver.escape(this.prefix + 'data_' + etype)}
              WHERE \`name\`=@${name}
              ORDER BY \`number\`${order}, \`string\`${order}
            ) ${sTable} ON ${ieTable}.\`guid\`=${sTable}.\`guid\``;
          sortBy = `ORDER BY ${sTable}.\`number\`${order}, ${sTable}.\`string\`${order}`;
          sortByInner = sortBy;
          params[name] = sort;
          break;
      }
    }

    let query: string;
    if (queryParts.length) {
      if (subquery) {
        query = '(' + queryParts.join(') AND (') + ')';
      } else {
        let limit = '';
        if ('limit' in options && options.limit != null) {
          limit = ` LIMIT ${Math.floor(
            isNaN(Number(options.limit)) ? 0 : Number(options.limit),
          )}`;
        }
        let offset = '';
        if ('offset' in options && options.offset != null) {
          offset = ` OFFSET ${Math.floor(
            isNaN(Number(options.offset)) ? 0 : Number(options.offset),
          )}`;
        }
        const whereClause = queryParts.join(') AND (');
        const guidClause = guidExplicitSelector
          ? `${guidExplicitSelector(`${ieTable}.\`guid\``)} AND `
          : guidSelector
            ? `${ieTable}.\`guid\`=${guidSelector} AND `
            : '';
        if (options.return === 'count') {
          if (limit || offset) {
            query = `SELECT COUNT(${countTable}.\`guid\`) AS \`count\` FROM (
                SELECT ${ieTable}.\`guid\` AS \`guid\`
                FROM ${MySQLDriver.escape(
                  `${this.prefix}entities_${etype}`,
                )} ${ieTable}
                WHERE ${guidClause}(${whereClause})${limit}${offset}
              ) ${countTable}`;
          } else {
            query = `SELECT COUNT(${ieTable}.\`guid\`) AS \`count\`
              FROM ${MySQLDriver.escape(
                `${this.prefix}entities_${etype}`,
              )} ${ieTable}
              WHERE ${guidClause}(${whereClause})`;
          }
        } else if (options.return === 'guid') {
          const guidColumn =
            tableSuffix === ''
              ? `LOWER(HEX(${ieTable}.\`guid\`))`
              : `${ieTable}.\`guid\``;
          query = `SELECT ${guidColumn} AS \`guid\`
            FROM ${MySQLDriver.escape(
              `${this.prefix}entities_${etype}`,
            )} ${ieTable}
            ${sortJoinInner}
            WHERE ${guidClause}(${whereClause})
            ${sortByInner ? sortByInner + ', ' : 'ORDER BY '}${ieTable}.\`guid\`${limit}${offset}`;
        } else {
          query = `SELECT
              LOWER(HEX(${eTable}.\`guid\`)) AS \`guid\`,
              ${eTable}.\`tags\`,
              ${eTable}.\`cdate\`,
              ${eTable}.\`mdate\`,
              LOWER(HEX(${eTable}.\`user\`)) AS \`user\`,
              LOWER(HEX(${eTable}.\`group\`)) AS \`group\`,
              ${eTable}.\`acUser\`,
              ${eTable}.\`acGroup\`,
              ${eTable}.\`acOther\`,
              ${eTable}.\`acRead\`,
              ${eTable}.\`acWrite\`,
              ${eTable}.\`acFull\`,
              ${dTable}.\`name\`,
              ${dTable}.\`value\`,
              ${dTable}.\`json\`,
              ${dTable}.\`string\`,
              ${dTable}.\`number\`
            FROM ${MySQLDriver.escape(
              `${this.prefix}entities_${etype}`,
            )} ${eTable}
            LEFT JOIN ${MySQLDriver.escape(
              `${this.prefix}data_${etype}`,
            )} ${dTable} ON ${eTable}.\`guid\`=${dTable}.\`guid\`
            ${sortJoin}
            INNER JOIN (
              SELECT ${ieTable}.\`guid\`
              FROM ${MySQLDriver.escape(
                `${this.prefix}entities_${etype}`,
              )} ${ieTable}
              ${sortJoinInner}
              WHERE ${guidClause}(${whereClause})
              ${sortByInner}${limit}${offset}
            ) ${fTable} ON ${eTable}.\`guid\`=${fTable}.\`guid\`
            ${sortBy ? sortBy + ', ' : 'ORDER BY '}${eTable}.\`guid\``;
        }
      }
    } else {
      if (subquery) {
        query = '';
      } else {
        let limit = '';
        if ('limit' in options && options.limit != null) {
          limit = ` LIMIT ${Math.floor(
            isNaN(Number(options.limit)) ? 0 : Number(options.limit),
          )}`;
        }
        let offset = '';
        if ('offset' in options && options.offset != null) {
          offset = ` OFFSET ${Math.floor(
            isNaN(Number(options.offset)) ? 0 : Number(options.offset),
          )}`;
        }
        const guidClause = guidExplicitSelector
          ? ` WHERE ${guidExplicitSelector(`${ieTable}.\`guid\``)}`
          : guidSelector
            ? ` WHERE ${ieTable}.\`guid\`=${guidSelector}`
            : '';
        if (options.return === 'count') {
          if (limit || offset) {
            query = `SELECT COUNT(${countTable}.\`guid\`) AS \`count\` FROM (
                SELECT ${ieTable}.\`guid\` AS \`guid\`
                FROM ${MySQLDriver.escape(
                  `${this.prefix}entities_${etype}`,
                )} ${ieTable}${guidClause}${limit}${offset}
              ) ${countTable}`;
          } else {
            query = `SELECT COUNT(${ieTable}.\`guid\`) AS \`count\`
              FROM ${MySQLDriver.escape(
                `${this.prefix}entities_${etype}`,
              )} ${ieTable}${guidClause}`;
          }
        } else if (options.return === 'guid') {
          const guidColumn =
            tableSuffix === ''
              ? `LOWER(HEX(${ieTable}.\`guid\`))`
              : `${ieTable}.\`guid\``;
          query = `SELECT ${guidColumn} AS \`guid\`
            FROM ${MySQLDriver.escape(
              `${this.prefix}entities_${etype}`,
            )} ${ieTable}
            ${sortJoinInner}
            ${guidClause}
            ${sortByInner ? sortByInner + ', ' : 'ORDER BY '}${ieTable}.\`guid\`${limit}${offset}`;
        } else {
          if (limit || offset) {
            query = `SELECT
                LOWER(HEX(${eTable}.\`guid\`)) AS \`guid\`,
                ${eTable}.\`tags\`,
                ${eTable}.\`cdate\`,
                ${eTable}.\`mdate\`,
                LOWER(HEX(${eTable}.\`user\`)) AS \`user\`,
                LOWER(HEX(${eTable}.\`group\`)) AS \`group\`,
                ${eTable}.\`acUser\`,
                ${eTable}.\`acGroup\`,
                ${eTable}.\`acOther\`,
                ${eTable}.\`acRead\`,
                ${eTable}.\`acWrite\`,
                ${eTable}.\`acFull\`,
                ${dTable}.\`name\`,
                ${dTable}.\`value\`,
                ${dTable}.\`json\`,
                ${dTable}.\`string\`,
                ${dTable}.\`number\`
              FROM ${MySQLDriver.escape(
                `${this.prefix}entities_${etype}`,
              )} ${eTable}
              LEFT JOIN ${MySQLDriver.escape(
                `${this.prefix}data_${etype}`,
              )} ${dTable} ON ${eTable}.\`guid\`=${dTable}.\`guid\`
              ${sortJoin}
              INNER JOIN (
                SELECT ${ieTable}.\`guid\`
                FROM ${MySQLDriver.escape(
                  `${this.prefix}entities_${etype}`,
                )} ${ieTable}
                ${sortJoinInner}
                ${guidClause}
                ${sortByInner}${limit}${offset}
              ) ${fTable} ON ${eTable}.\`guid\`=${fTable}.\`guid\`
              ${sortBy ? sortBy + ', ' : 'ORDER BY '}${eTable}.\`guid\``;
          } else {
            query = `SELECT
                LOWER(HEX(${eTable}.\`guid\`)) AS \`guid\`,
                ${eTable}.\`tags\`,
                ${eTable}.\`cdate\`,
                ${eTable}.\`mdate\`,
                LOWER(HEX(${eTable}.\`user\`)) AS \`user\`,
                LOWER(HEX(${eTable}.\`group\`)) AS \`group\`,
                ${eTable}.\`acUser\`,
                ${eTable}.\`acGroup\`,
                ${eTable}.\`acOther\`,
                ${eTable}.\`acRead\`,
                ${eTable}.\`acWrite\`,
                ${eTable}.\`acFull\`,
                ${dTable}.\`name\`,
                ${dTable}.\`value\`,
                ${dTable}.\`json\`,
                ${dTable}.\`string\`,
                ${dTable}.\`number\`
              FROM ${MySQLDriver.escape(
                `${this.prefix}entities_${etype}`,
              )} ${eTable}
              LEFT JOIN ${MySQLDriver.escape(
                `${this.prefix}data_${etype}`,
              )} ${dTable} ON ${eTable}.\`guid\`=${dTable}.\`guid\`
              ${sortJoin}
              ${guidExplicitSelector ? `WHERE ${guidExplicitSelector(`${eTable}.\`guid\``)}` : guidSelector ? `WHERE ${eTable}.\`guid\`=${guidSelector}` : ''}
              ${sortBy ? sortBy + ', ' : 'ORDER BY '}${eTable}.\`guid\``;
          }
        }
      }
    }

    if (etypes.indexOf(etype) === -1) {
      etypes.push(etype);
    }

    return {
      query,
      params,
      etypes,
    };
  }

  protected performQuery(
    options: Options,
    formattedSelectors: FormattedSelector[],
    etype: string,
  ): {
    result: any;
  } {
    const { query, params, etypes } = this.makeEntityQuery(
      options,
      formattedSelectors,
      etype,
    );
    const result = this.queryArray(query, { etypes, params }).then((val) =>
      val[Symbol.iterator](),
    );
    return {
      result,
    };
  }

  public async getEntities<T extends EntityConstructor = EntityConstructor>(
    options: Options<T> & { return: 'count' },
    ...selectors: Selector[]
  ): Promise<number>;
  public async getEntities<T extends EntityConstructor = EntityConstructor>(
    options: Options<T> & { return: 'guid' },
    ...selectors: Selector[]
  ): Promise<string[]>;
  public async getEntities<T extends EntityConstructor = EntityConstructor>(
    options: Options<T> & { return: 'object' },
    ...selectors: Selector[]
  ): Promise<EntityObjectType<T>[]>;
  public async getEntities<T extends EntityConstructor = EntityConstructor>(
    options?: Options<T>,
    ...selectors: Selector[]
  ): Promise<EntityInstanceType<T>[]>;
  public async getEntities<T extends EntityConstructor = EntityConstructor>(
    options: Options<T> = {},
    ...selectors: Selector[]
  ): Promise<
    EntityInstanceType<T>[] | EntityObjectType<T>[] | string[] | number
  > {
    const { result: resultPromise, process } = this.getEntitiesRowLike<T>(
      // @ts-ignore: options is correct here.
      options,
      selectors,
      ({ options, selectors, etype }) =>
        this.performQuery(options, selectors, etype),
      () => {
        const next: any = result.next();
        return next.done ? null : next.value;
      },
      () => undefined,
      (row) => Number(row.count),
      (row) => row.guid,
      (row) => ({
        tags:
          row.tags.length > 2
            ? MySQLDriver.unescapeTags(
                row.tags
                  .slice(1, -1)
                  .split(' ')
                  .filter((tag: string) => tag),
              )
            : [],
        cdate: isNaN(Number(row.cdate)) ? Date.now() : Number(row.cdate),
        mdate: isNaN(Number(row.mdate)) ? Date.now() : Number(row.mdate),
        user: row.user,
        group: row.group,
        acUser: row.acUser,
        acGroup: row.acGroup,
        acOther: row.acOther,
        acRead: row.acRead?.slice(1, -1).split(' ') ?? [],
        acWrite: row.acWrite?.slice(1, -1).split(' ') ?? [],
        acFull: row.acFull?.slice(1, -1).split(' ') ?? [],
      }),
      (row) => ({
        name: row.name,
        svalue:
          row.value === 'N'
            ? JSON.stringify(row.number)
            : row.value === 'S'
              ? JSON.stringify(row.string)
              : row.value === 'J'
                ? JSON.stringify(row.json)
                : row.value,
      }),
    );

    const result = await resultPromise;
    const value = process();
    if (value instanceof Error) {
      throw value;
    }
    return value;
  }

  public async getUID(name: string) {
    if (name == null) {
      throw new InvalidParametersError('Name not given for UID.');
    }
    if (name.length > 128) {
      throw new InvalidParametersError('UID name too long. 128 chars max.');
    }
    const result = await this.queryGet(
      `SELECT \`cur_uid\` FROM ${MySQLDriver.escape(
        `${this.prefix}uids`,
      )} WHERE \`name\`=@name;`,
      {
        params: {
          name: name,
        },
      },
    );
    return (result?.cur_uid as number | null) ?? null;
  }

  public async importEntity(entity: {
    guid: string;
    cdate: number;
    mdate: number;
    tags: string[];
    sdata: SerializedEntityData;
    etype: string;
  }) {
    return await this.importEntityInternal(entity);
  }

  public async importEntityTokens(entity: {
    guid: string;
    cdate: number;
    mdate: number;
    tags: string[];
    sdata: SerializedEntityData;
    etype: string;
  }) {
    return await this.importEntityInternal(entity, { only: 'tokens' });
  }

  public async importEntityTilmeldAC(entity: {
    guid: string;
    cdate: number;
    mdate: number;
    tags: string[];
    sdata: SerializedEntityData;
    etype: string;
  }) {
    return await this.importEntityInternal(entity, { only: 'tilmeldAC' });
  }

  private async importEntityInternal(
    {
      guid,
      cdate,
      mdate,
      tags,
      sdata,
      etype,
    }: {
      guid: string;
      cdate: number;
      mdate: number;
      tags: string[];
      sdata: SerializedEntityData;
      etype: string;
    },
    { only = undefined }: { only?: 'tokens' | 'tilmeldAC' } = {},
  ) {
    try {
      let promises = [];
      if (only == null) {
        promises.push(
          this.queryRun(
            `DELETE FROM ${MySQLDriver.escape(
              `${this.prefix}entities_${etype}`,
            )} WHERE \`guid\`=UNHEX(@guid);`,
            {
              etypes: [etype],
              params: {
                guid,
              },
            },
          ),
        );
        promises.push(
          this.queryRun(
            `DELETE FROM ${MySQLDriver.escape(
              `${this.prefix}data_${etype}`,
            )} WHERE \`guid\`=UNHEX(@guid);`,
            {
              etypes: [etype],
              params: {
                guid,
              },
            },
          ),
        );
        promises.push(
          this.queryRun(
            `DELETE FROM ${MySQLDriver.escape(
              `${this.prefix}references_${etype}`,
            )} WHERE \`guid\`=UNHEX(@guid);`,
            {
              etypes: [etype],
              params: {
                guid,
              },
            },
          ),
        );
      }
      if (only == null || only === 'tokens') {
        promises.push(
          this.queryRun(
            `DELETE FROM ${MySQLDriver.escape(
              `${this.prefix}tokens_${etype}`,
            )} WHERE \`guid\`=UNHEX(@guid);`,
            {
              etypes: [etype],
              params: {
                guid,
              },
            },
          ),
        );
      }
      if (only == null) {
        promises.push(
          this.queryRun(
            `DELETE FROM ${MySQLDriver.escape(
              `${this.prefix}uniques_${etype}`,
            )} WHERE \`guid\`=UNHEX(@guid);`,
            {
              etypes: [etype],
              params: {
                guid,
              },
            },
          ),
        );
      }

      await Promise.all(promises);
      promises = [];

      if (only == null) {
        let { user, group, acUser, acGroup, acOther, acRead, acWrite, acFull } =
          this.removeAndReturnACValues(etype, {}, sdata);

        await this.queryRun(
          `INSERT INTO ${MySQLDriver.escape(
            `${this.prefix}entities_${etype}`,
          )} (\`guid\`, \`tags\`, \`cdate\`, \`mdate\`, \`user\`, \`group\`, \`acUser\`, \`acGroup\`, \`acOther\`, \`acRead\`, \`acWrite\`, \`acFull\`) VALUES (UNHEX(@guid), @tags, @cdate, @mdate, ${user == null ? '@user' : 'UNHEX(@user)'}, ${group == null ? '@group' : 'UNHEX(@group)'}, @acUser, @acGroup, @acOther, @acRead, @acWrite, @acFull);`,
          {
            etypes: [etype],
            params: {
              guid,
              tags: ' ' + MySQLDriver.escapeTags(tags).join(' ') + ' ',
              cdate: isNaN(cdate) ? null : cdate,
              mdate: isNaN(mdate) ? null : mdate,
              user,
              group,
              acUser,
              acGroup,
              acOther,
              acRead: acRead && ' ' + acRead.join(' ') + ' ',
              acWrite: acWrite && ' ' + acWrite.join(' ') + ' ',
              acFull: acFull && ' ' + acFull.join(' ') + ' ',
            },
          },
        );

        for (const name in sdata) {
          if (
            typeof name !== 'string' ||
            !name.length ||
            name.match(/^\s|=|\s$/)
          ) {
            throw new EntityInvalidDataError(
              'Property names must be non-empty strings without leading or trailing spaces or equals signs.',
            );
          }

          const value = sdata[name];
          const uvalue = JSON.parse(value);
          if (value === undefined) {
            continue;
          }
          const storageValue =
            typeof uvalue === 'number'
              ? 'N'
              : typeof uvalue === 'string'
                ? 'S'
                : 'J';
          const jsonValue = storageValue === 'J' ? value : null;

          promises.push(
            this.queryRun(
              `INSERT INTO ${MySQLDriver.escape(
                `${this.prefix}data_${etype}`,
              )} (\`guid\`, \`name\`, \`value\`, \`json\`, \`string\`, \`number\`, \`truthy\`) VALUES (UNHEX(@guid), @name, @storageValue, @jsonValue, @string, @number, @truthy);`,
              {
                etypes: [etype],
                params: {
                  guid,
                  name,
                  storageValue,
                  jsonValue,
                  string: storageValue === 'J' ? null : `${uvalue}`,
                  number: isNaN(Number(uvalue)) ? null : Number(uvalue),
                  truthy: !!uvalue,
                },
              },
            ),
          );

          const references = this.findReferences(value);
          for (const reference of references) {
            promises.push(
              this.queryRun(
                `INSERT INTO ${MySQLDriver.escape(
                  `${this.prefix}references_${etype}`,
                )} (\`guid\`, \`name\`, \`reference\`) VALUES (UNHEX(@guid), @name, UNHEX(@reference));`,
                {
                  etypes: [etype],
                  params: {
                    guid,
                    name,
                    reference,
                  },
                },
              ),
            );
          }
        }
      }

      if (only === 'tilmeldAC') {
        let { user, group, acUser, acGroup, acOther, acRead, acWrite, acFull } =
          this.removeAndReturnACValues(etype, {}, sdata);

        promises.push(
          this.queryRun(
            `UPDATE ${MySQLDriver.escape(
              `${this.prefix}entities_${etype}`,
            )} SET \`user\`=${user == null ? '@user' : 'UNHEX(@user)'}, \`group\`=${group == null ? '@group' : 'UNHEX(@group)'}, \`acUser\`=@acUser, \`acGroup\`=@acGroup, \`acOther\`=@acOther, \`acRead\`=@acRead, \`acWrite\`=@acWrite, \`acFull\`=@acFull WHERE \`guid\`=UNHEX(@guid);`,
            {
              etypes: [etype],
              params: {
                user,
                group,
                acUser,
                acGroup,
                acOther,
                acRead: acRead && ' ' + acRead.join(' ') + ' ',
                acWrite: acWrite && ' ' + acWrite.join(' ') + ' ',
                acFull: acFull && ' ' + acFull.join(' ') + ' ',
                guid,
              },
            },
          ),
        );
      }

      const EntityClass = this.nymph.getEntityClassByEtype(etype);

      if (only == null || only === 'tokens') {
        for (let name in sdata) {
          let tokenString: string | null = null;
          try {
            tokenString = EntityClass.getFTSText(name, JSON.parse(sdata[name]));
          } catch (e: any) {
            // Ignore error.
          }

          if (tokenString != null) {
            const tokens = this.tokenizer.tokenize(tokenString);
            while (tokens.length) {
              const currentTokens = tokens.splice(0, 100);
              const params: { [k: string]: any } = {
                guid,
                name,
              };
              const values: string[] = [];

              for (let i = 0; i < currentTokens.length; i++) {
                const token = currentTokens[i];
                params['token' + i] = token.token;
                params['position' + i] = token.position;
                params['stem' + i] = token.stem;
                values.push(
                  '(UNHEX(@guid), @name, @token' +
                    i +
                    ', @position' +
                    i +
                    ', @stem' +
                    i +
                    ')',
                );
              }

              promises.push(
                this.queryRun(
                  `INSERT INTO ${MySQLDriver.escape(
                    `${this.prefix}tokens_${etype}`,
                  )} (\`guid\`, \`name\`, \`token\`, \`position\`, \`stem\`) VALUES ${values.join(', ')};`,
                  {
                    etypes: [etype],
                    params,
                  },
                ),
              );
            }
          }
        }
      }

      if (only == null) {
        const uniques = await EntityClass.getUniques({
          guid,
          cdate,
          mdate,
          tags,
          data: {},
          sdata,
        });
        for (const unique of uniques) {
          promises.push(
            this.queryRun(
              `INSERT INTO ${MySQLDriver.escape(
                `${this.prefix}uniques_${etype}`,
              )} (\`guid\`, \`unique\`) VALUES (UNHEX(@guid), @unique);`,
              {
                etypes: [etype],
                params: {
                  guid,
                  unique,
                },
              },
            ).catch((e: any) => {
              if (e instanceof EntityUniqueConstraintError) {
                this.nymph.config.debugError(
                  'mysql',
                  `Import entity unique constraint violation for GUID "${guid}" on etype "${etype}": "${unique}"`,
                );
              }
              return e;
            }),
          );
        }
      }

      await Promise.all(promises);
    } catch (e: any) {
      this.nymph.config.debugError('mysql', `Import entity error: "${e}"`);
      throw e;
    }
  }

  public async importUID({ name, value }: { name: string; value: number }) {
    if (name.length > 128) {
      throw new InvalidParametersError('UID name too long. 128 chars max.');
    }
    try {
      await this.internalTransaction(`nymph-import-uid-${name}`);
      await this.queryRun(
        `INSERT INTO ${MySQLDriver.escape(
          `${this.prefix}uids`,
        )} (\`name\`, \`cur_uid\`) VALUES (@name, @value) ON DUPLICATE KEY UPDATE \`cur_uid\`=@value;`,
        {
          params: {
            name,
            value,
          },
        },
      );
      await this.commit(`nymph-import-uid-${name}`);
    } catch (e: any) {
      this.nymph.config.debugError('mysql', `Import UID error: "${e}"`);
      await this.rollback(`nymph-import-uid-${name}`);
      throw e;
    }
  }

  public async newUID(name: string) {
    if (name == null) {
      throw new InvalidParametersError('Name not given for UID.');
    }
    if (name.length > 128) {
      throw new InvalidParametersError('UID name too long. 128 chars max.');
    }
    await this.internalTransaction('nymph-newuid');
    let curUid: number | null = null;
    try {
      const lock = await this.queryGet(
        `SELECT GET_LOCK(${MySQLDriver.escapeValue(
          `${this.prefix}uids_${name}`,
        )}, 10) AS \`lock\`;`,
      );
      if (lock.lock !== 1) {
        throw new QueryFailedError("Couldn't get lock for UID: " + name);
      }
      await this.queryRun(
        `INSERT INTO ${MySQLDriver.escape(
          `${this.prefix}uids`,
        )} (\`name\`, \`cur_uid\`) VALUES (@name, 1) ON DUPLICATE KEY UPDATE \`cur_uid\`=\`cur_uid\`+1;`,
        {
          params: {
            name,
          },
        },
      );
      const result = await this.queryGet(
        `SELECT \`cur_uid\` FROM ${MySQLDriver.escape(
          `${this.prefix}uids`,
        )} WHERE \`name\`=@name;`,
        {
          params: {
            name,
          },
        },
      );
      await this.queryRun(
        `SELECT RELEASE_LOCK(${MySQLDriver.escapeValue(
          `${this.prefix}uids_${name}`,
        )});`,
      );
      curUid = result.cur_uid ?? null;
    } catch (e: any) {
      this.nymph.config.debugError('mysql', `New UID error: "${e}"`);
      if (e?.message !== "Couldn't get lock for UID: " + name) {
        await this.queryRun(
          `SELECT RELEASE_LOCK(${MySQLDriver.escapeValue(
            `${this.prefix}uids_${name}`,
          )});`,
        );
      }
      await this.rollback('nymph-newuid');
      throw e;
    }

    await this.commit('nymph-newuid');
    return curUid;
  }

  public async renameUID(oldName: string, newName: string) {
    if (oldName == null || newName == null) {
      throw new InvalidParametersError('Name not given for UID.');
    }
    if (oldName.length > 128 || newName.length > 128) {
      throw new InvalidParametersError('UID name too long. 128 chars max.');
    }
    await this.queryRun(
      `UPDATE ${MySQLDriver.escape(
        `${this.prefix}uids`,
      )} SET \`name\`=@newName WHERE \`name\`=@oldName;`,
      {
        params: {
          newName,
          oldName,
        },
      },
    );
    return true;
  }

  public async rollback(name: string) {
    if (name == null || typeof name !== 'string' || name.length === 0) {
      throw new InvalidParametersError(
        'Transaction rollback attempted without a name.',
      );
    }
    if (!this.store || this.store.transactions.length === 0) {
      this.store = null;
      return true;
    }
    const lastTransaction = this.store.transactions.pop();
    if (lastTransaction !== name) {
      throw new Error(`Transaction rolled back out of order: ${name}`);
    }
    if (this.config.transactions) {
      await this.queryRun(`ROLLBACK TO SAVEPOINT ${MySQLDriver.escape(name)};`);
      if (this.store.transactions.length === 0) {
        await this.queryRun('ROLLBACK;');
        this.store.connection?.release();
        this.store.connection = null;
        this.store = null;
      }
    }
    return true;
  }

  public async saveEntity(entity: EntityInterface) {
    const insertData = async (
      guid: string,
      data: EntityData,
      sdata: SerializedEntityData,
      uniques: string[],
      etype: string,
    ) => {
      const EntityClass = this.nymph.getEntityClassByEtype(etype);

      const runInsertQuery = async (
        name: string,
        value: any,
        svalue: string,
      ) => {
        if (
          typeof name !== 'string' ||
          !name.length ||
          name.match(/^\s|=|\s$/)
        ) {
          throw new EntityInvalidDataError(
            'Property names must be non-empty strings without leading or trailing spaces or equals signs.',
          );
        }

        if (value === undefined) {
          return;
        }
        const storageValue =
          typeof value === 'number'
            ? 'N'
            : typeof value === 'string'
              ? 'S'
              : 'J';
        const jsonValue = storageValue === 'J' ? svalue : null;

        const promises = [];

        promises.push(
          this.queryRun(
            `INSERT INTO ${MySQLDriver.escape(
              `${this.prefix}data_${etype}`,
            )} (\`guid\`, \`name\`, \`value\`, \`json\`, \`string\`, \`number\`, \`truthy\`) VALUES (UNHEX(@guid), @name, @storageValue, @jsonValue, @string, @number, @truthy);`,
            {
              etypes: [etype],
              params: {
                guid,
                name,
                storageValue,
                jsonValue,
                string: storageValue === 'J' ? null : `${value}`,
                number: isNaN(Number(value)) ? null : Number(value),
                truthy: !!value,
              },
            },
          ),
        );

        const references = this.findReferences(svalue);
        for (const reference of references) {
          promises.push(
            this.queryRun(
              `INSERT INTO ${MySQLDriver.escape(
                `${this.prefix}references_${etype}`,
              )} (\`guid\`, \`name\`, \`reference\`) VALUES (UNHEX(@guid), @name, UNHEX(@reference));`,
              {
                etypes: [etype],
                params: {
                  guid,
                  name,
                  reference,
                },
              },
            ),
          );
        }

        let tokenString: string | null = null;
        try {
          tokenString = EntityClass.getFTSText(name, value);
        } catch (e: any) {
          // Ignore error.
        }

        if (tokenString != null) {
          const tokens = this.tokenizer.tokenize(tokenString);
          while (tokens.length) {
            const currentTokens = tokens.splice(0, 100);
            const params: { [k: string]: any } = {
              guid,
              name,
            };
            const values: string[] = [];

            for (let i = 0; i < currentTokens.length; i++) {
              const token = currentTokens[i];
              params['token' + i] = token.token;
              params['position' + i] = token.position;
              params['stem' + i] = token.stem;
              values.push(
                '(UNHEX(@guid), @name, @token' +
                  i +
                  ', @position' +
                  i +
                  ', @stem' +
                  i +
                  ')',
              );
            }

            promises.push(
              this.queryRun(
                `INSERT INTO ${MySQLDriver.escape(
                  `${this.prefix}tokens_${etype}`,
                )} (\`guid\`, \`name\`, \`token\`, \`position\`, \`stem\`) VALUES ${values.join(', ')};`,
                {
                  etypes: [etype],
                  params,
                },
              ),
            );
          }
        }

        await Promise.all(promises);
      };

      for (const unique of uniques) {
        try {
          await this.queryRun(
            `INSERT INTO ${MySQLDriver.escape(
              `${this.prefix}uniques_${etype}`,
            )} (\`guid\`, \`unique\`) VALUES (UNHEX(@guid), @unique);`,
            {
              etypes: [etype],
              params: {
                guid,
                unique,
              },
            },
          );
        } catch (e: any) {
          if (e instanceof EntityUniqueConstraintError) {
            this.nymph.config.debugError(
              'mysql',
              `Save entity unique constraint violation for GUID "${guid}" on etype "${etype}": "${unique}"`,
            );
          }
          throw e;
        }
      }
      for (const name in data) {
        await runInsertQuery(name, data[name], JSON.stringify(data[name]));
      }
      for (const name in sdata) {
        await runInsertQuery(name, JSON.parse(sdata[name]), sdata[name]);
      }
    };
    let inTransaction = false;
    try {
      const result = await this.saveEntityRowLike(
        entity,
        async ({ guid, tags, data, sdata, uniques, cdate, etype }) => {
          if (
            Object.keys(data).length === 0 &&
            Object.keys(sdata).length === 0
          ) {
            throw new EntityInvalidDataError('Entity contains no data.');
          }
          for (let tag of tags) {
            if (
              typeof tag !== 'string' ||
              !tag.length ||
              tag.match(/[\x00-\x1F\x7F\[\],]/)
            ) {
              throw new EntityInvalidDataError(
                'Tags must be non-empty strings without square brackets, control characters, or commas.',
              );
            }
          }
          let processedData = this.removeAndReturnACValues(
            etype,
            { ...data },
            { ...sdata },
          );
          ({ data, sdata } = processedData);
          let {
            user,
            group,
            acUser,
            acGroup,
            acOther,
            acRead,
            acWrite,
            acFull,
          } = processedData;
          await this.queryRun(
            `INSERT INTO ${MySQLDriver.escape(
              `${this.prefix}entities_${etype}`,
            )} (\`guid\`, \`tags\`, \`cdate\`, \`mdate\`, \`user\`, \`group\`, \`acUser\`, \`acGroup\`, \`acOther\`, \`acRead\`, \`acWrite\`, \`acFull\`) VALUES (UNHEX(@guid), @tags, @cdate, @cdate, ${user == null ? '@user' : 'UNHEX(@user)'}, ${group == null ? '@group' : 'UNHEX(@group)'}, @acUser, @acGroup, @acOther, @acRead, @acWrite, @acFull);`,
            {
              etypes: [etype],
              params: {
                guid,
                tags: ' ' + MySQLDriver.escapeTags(tags).join(' ') + ' ',
                cdate,
                user,
                group,
                acUser,
                acGroup,
                acOther,
                acRead: acRead && ' ' + acRead.join(' ') + ' ',
                acWrite: acWrite && ' ' + acWrite.join(' ') + ' ',
                acFull: acFull && ' ' + acFull.join(' ') + ' ',
              },
            },
          );
          await insertData(guid, data, sdata, uniques, etype);
          return true;
        },
        async ({ entity, guid, tags, data, sdata, uniques, mdate, etype }) => {
          if (
            Object.keys(data).length === 0 &&
            Object.keys(sdata).length === 0
          ) {
            throw new EntityInvalidDataError('Entity contains no data.');
          }
          for (let tag of tags) {
            if (
              typeof tag !== 'string' ||
              !tag.length ||
              tag.match(/[\x00-\x1F\x7F\[\],]/)
            ) {
              throw new EntityInvalidDataError(
                'Tags must be non-empty strings without square brackets, control characters, or commas.',
              );
            }
          }
          let processedData = this.removeAndReturnACValues(
            etype,
            { ...data },
            { ...sdata },
          );
          ({ data, sdata } = processedData);
          let {
            user,
            group,
            acUser,
            acGroup,
            acOther,
            acRead,
            acWrite,
            acFull,
          } = processedData;
          if (this.config.rowLocking) {
            const promises = [];
            promises.push(
              this.queryRun(
                `SELECT 1 FROM ${MySQLDriver.escape(
                  `${this.prefix}entities_${etype}`,
                )} WHERE \`guid\`=UNHEX(@guid) GROUP BY 1 FOR UPDATE;`,
                {
                  etypes: [etype],
                  params: {
                    guid,
                  },
                },
              ),
            );
            promises.push(
              this.queryRun(
                `SELECT 1 FROM ${MySQLDriver.escape(
                  `${this.prefix}data_${etype}`,
                )} WHERE \`guid\`=UNHEX(@guid) GROUP BY 1 FOR UPDATE;`,
                {
                  etypes: [etype],
                  params: {
                    guid,
                  },
                },
              ),
            );
            promises.push(
              this.queryRun(
                `SELECT 1 FROM ${MySQLDriver.escape(
                  `${this.prefix}references_${etype}`,
                )} WHERE \`guid\`=UNHEX(@guid) GROUP BY 1 FOR UPDATE;`,
                {
                  etypes: [etype],
                  params: {
                    guid,
                  },
                },
              ),
            );
            promises.push(
              this.queryRun(
                `SELECT 1 FROM ${MySQLDriver.escape(
                  `${this.prefix}tokens_${etype}`,
                )} WHERE \`guid\`=UNHEX(@guid) GROUP BY 1 FOR UPDATE;`,
                {
                  etypes: [etype],
                  params: {
                    guid,
                  },
                },
              ),
            );
            promises.push(
              this.queryRun(
                `SELECT 1 FROM ${MySQLDriver.escape(
                  `${this.prefix}uniques_${etype}`,
                )} WHERE \`guid\`=UNHEX(@guid) GROUP BY 1 FOR UPDATE;`,
                {
                  etypes: [etype],
                  params: {
                    guid,
                  },
                },
              ),
            );
            await Promise.all(promises);
          }
          if (this.config.tableLocking) {
            await this.queryRun(
              `LOCK TABLES ${MySQLDriver.escape(
                `${this.prefix}entities_${etype}`,
              )} WRITE, ${MySQLDriver.escape(
                `${this.prefix}data_${etype}`,
              )} WRITE, ${MySQLDriver.escape(
                `${this.prefix}references_${etype}`,
              )} WRITE, ${MySQLDriver.escape(
                `${this.prefix}tokens_${etype}`,
              )} WRITE, ${MySQLDriver.escape(
                `${this.prefix}uniques_${etype}`,
              )} WRITE;`,
            );
          }
          const info = await this.queryRun(
            `UPDATE ${MySQLDriver.escape(
              `${this.prefix}entities_${etype}`,
            )} SET \`tags\`=@tags, \`mdate\`=@mdate, \`user\`=${user == null ? '@user' : 'UNHEX(@user)'}, \`group\`=${group == null ? '@group' : 'UNHEX(@group)'}, \`acUser\`=@acUser, \`acGroup\`=@acGroup, \`acOther\`=@acOther, \`acRead\`=@acRead, \`acWrite\`=@acWrite, \`acFull\`=@acFull WHERE \`guid\`=UNHEX(@guid) AND \`mdate\` <= @emdate;`,
            {
              etypes: [etype],
              params: {
                tags: ' ' + MySQLDriver.escapeTags(tags).join(' ') + ' ',
                mdate,
                user,
                group,
                acUser,
                acGroup,
                acOther,
                acRead: acRead && ' ' + acRead.join(' ') + ' ',
                acWrite: acWrite && ' ' + acWrite.join(' ') + ' ',
                acFull: acFull && ' ' + acFull.join(' ') + ' ',
                guid,
                emdate: isNaN(Number(entity.mdate)) ? 0 : Number(entity.mdate),
              },
            },
          );
          let success = false;
          if (info.changes === 1) {
            const promises = [];
            promises.push(
              this.queryRun(
                `DELETE FROM ${MySQLDriver.escape(
                  `${this.prefix}data_${etype}`,
                )} WHERE \`guid\`=UNHEX(@guid);`,
                {
                  etypes: [etype],
                  params: {
                    guid,
                  },
                },
              ),
            );
            promises.push(
              this.queryRun(
                `DELETE FROM ${MySQLDriver.escape(
                  `${this.prefix}references_${etype}`,
                )} WHERE \`guid\`=UNHEX(@guid);`,
                {
                  etypes: [etype],
                  params: {
                    guid,
                  },
                },
              ),
            );
            promises.push(
              this.queryRun(
                `DELETE FROM ${MySQLDriver.escape(
                  `${this.prefix}tokens_${etype}`,
                )} WHERE \`guid\`=UNHEX(@guid);`,
                {
                  etypes: [etype],
                  params: {
                    guid,
                  },
                },
              ),
            );
            promises.push(
              this.queryRun(
                `DELETE FROM ${MySQLDriver.escape(
                  `${this.prefix}uniques_${etype}`,
                )} WHERE \`guid\`=UNHEX(@guid);`,
                {
                  etypes: [etype],
                  params: {
                    guid,
                  },
                },
              ),
            );
            await Promise.all(promises);
            await insertData(guid, data, sdata, uniques, etype);
            success = true;
          }
          if (this.config.tableLocking) {
            await this.queryRun('UNLOCK TABLES;');
          }
          if (!success && info.changes === 0) {
            throw new EntityConflictError(
              "Entity either doesn't exist or is newer in the DB.",
            );
          }
          return success;
        },
        async () => {
          await this.internalTransaction('nymph-save');
          inTransaction = true;
        },
        async (success) => {
          if (inTransaction) {
            inTransaction = false;
            if (success) {
              success = await this.commit('nymph-save');
            } else {
              await this.rollback('nymph-save');
            }
          }
          return success;
        },
      );

      return result;
    } catch (e: any) {
      this.nymph.config.debugError('mysql', `Save entity error: "${e}"`);
      if (inTransaction) {
        await this.rollback('nymph-save');
      }
      throw e;
    }
  }

  public async setUID(name: string, curUid: number) {
    if (name == null) {
      throw new InvalidParametersError('Name not given for UID.');
    }
    if (name.length > 128) {
      throw new InvalidParametersError('UID name too long. 128 chars max.');
    }
    await this.queryRun(
      `INSERT INTO ${MySQLDriver.escape(
        `${this.prefix}uids`,
      )} (\`name\`, \`cur_uid\`) VALUES (@name, @curUid) ON DUPLICATE KEY UPDATE \`cur_uid\`=@curUid;`,
      {
        params: {
          name,
          curUid,
        },
      },
    );
    return true;
  }

  protected async internalTransaction(name: string, setOnSelf = true) {
    if (name == null || typeof name !== 'string' || name.length === 0) {
      throw new InvalidParametersError(
        'Transaction start attempted without a name.',
      );
    }

    let store = this.store;

    if (!store) {
      // Lock to one connection.
      store = {
        connection: await this.getConnection(),
        latestPromise: Promise.resolve(),
        transactions: [],
      };
      if (setOnSelf) {
        this.store = store;
      }
    }

    if (this.config.transactions) {
      if (store.transactions.length === 0) {
        // We're not in a transaction yet, so start one.
        await this.queryRun('START TRANSACTION;', { store });
      }

      await this.queryRun(`SAVEPOINT ${MySQLDriver.escape(name)};`, {
        store,
      });
    }

    store.transactions.push(name);

    return store;
  }

  public async startTransaction(name: string) {
    const store = await this.internalTransaction(name, false);

    const nymph = this.nymph.clone();
    (nymph.driver as MySQLDriver).store = store;

    return nymph;
  }

  private async removeTilmeldOldRows(etype: string) {
    await this.internalTransaction('nymph-remove-tilmeld-rows');
    try {
      for (let name of [
        'user',
        'group',
        'acUser',
        'acGroup',
        'acOther',
        'acRead',
        'acWrite',
        'acFull',
      ]) {
        await this.queryRun(
          `DELETE FROM ${MySQLDriver.escape(
            `${this.prefix}data_${etype}`,
          )} WHERE \`name\`=@name;`,
          {
            etypes: [etype],
            params: {
              name,
            },
          },
        );
        await this.queryRun(
          `DELETE FROM ${MySQLDriver.escape(
            `${this.prefix}references_${etype}`,
          )} WHERE \`name\`=@name;`,
          {
            etypes: [etype],
            params: {
              name,
            },
          },
        );
        await this.queryRun(
          `DELETE FROM ${MySQLDriver.escape(
            `${this.prefix}tokens_${etype}`,
          )} WHERE \`name\`=@name;`,
          {
            etypes: [etype],
            params: {
              name,
            },
          },
        );
      }
    } catch (e: any) {
      this.nymph.config.debugError(
        'mysql',
        `Remove tilmeld rows error: "${e}"`,
      );
      await this.rollback('nymph-remove-tilmeld-rows');
      throw e;
    }

    await this.commit('nymph-remove-tilmeld-rows');
    return true;
  }

  public async needsMigration(): Promise<
    'json' | 'tokens' | 'tilmeldColumns' | false
  > {
    const table = await this.queryGet(
      'SELECT `table_name` AS `table_name` FROM `information_schema`.`tables` WHERE `table_schema`=@db AND `table_name` LIKE @prefix LIMIT 1;',
      {
        params: {
          db: this.config.database,
          prefix: this.prefix + 'data_' + '%',
        },
      },
    );
    if (table?.table_name) {
      const result = await this.queryGet(
        "SELECT 1 AS `exists` FROM `information_schema`.`columns` WHERE `table_schema`=@db AND `table_name`=@table AND `column_name`='json';",
        {
          params: {
            db: this.config.database,
            table: table.table_name,
          },
        },
      );
      if (!result?.exists) {
        return 'json';
      }
    }
    const table2 = await this.queryGet(
      'SELECT `table_name` AS `table_name` FROM `information_schema`.`tables` WHERE `table_schema`=@db AND `table_name` LIKE @tokenTable LIMIT 1;',
      {
        params: {
          db: this.config.database,
          tokenTable: this.prefix + 'tokens_' + '%',
        },
      },
    );
    if (!table2 || !table2.table_name) {
      return 'tokens';
    }
    const table3 = await this.queryGet(
      'SELECT `table_name` AS `table_name` FROM `information_schema`.`tables` WHERE `table_schema`=@db AND `table_name` LIKE @prefix LIMIT 1;',
      {
        params: {
          db: this.config.database,
          prefix: this.prefix + 'entities_' + '%',
        },
      },
    );
    if (table3?.table_name) {
      const result = await this.queryGet(
        "SELECT 1 AS `exists` FROM `information_schema`.`columns` WHERE `table_schema`=@db AND `table_name`=@table AND `column_name`='user';",
        {
          params: {
            db: this.config.database,
            table: table3.table_name,
          },
        },
      );
      if (!result?.exists) {
        return 'tilmeldColumns';
      }
    }
    return false;
  }

  public async liveMigration(
    migrationType: 'tokenTables' | 'tilmeldColumns' | 'tilmeldRemoveOldRows',
  ) {
    if (migrationType === 'tokenTables') {
      const etypes = await this.getEtypes();

      for (let etype of etypes) {
        await this.createTokensTable(etype);
      }
    } else if (migrationType === 'tilmeldColumns') {
      const etypes = await this.getEtypes();

      for (let etype of etypes) {
        await this.addTilmeldColumnsAndIndexes(etype);
      }
    } else if (migrationType === 'tilmeldRemoveOldRows') {
      const etypes = await this.getEtypes();

      for (let etype of etypes) {
        await this.removeTilmeldOldRows(etype);
      }
    }
  }
}
