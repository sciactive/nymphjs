import { difference, isEqual } from 'lodash-es';

import type Nymph from './Nymph.js';
import {
  EntityConstructor,
  EntityData,
  EntityInterface,
  EntityJson,
  EntityPatch,
  EntityReference,
} from './Entity.types.js';
import {
  uniqueStrings,
  entitiesToReferences,
  referencesToEntities,
  sortObj,
  entityConstructorsToClassNames,
  classNamesToEntityConstructors,
} from './utils.js';

export type EntityDataType<T> =
  T extends Entity<infer DataType> ? DataType : never;

export type EntityInstanceType<T extends EntityConstructor> =
  T extends new () => infer E ? E & EntityDataType<E> : never;

export default class Entity<T extends {} = {}> implements EntityInterface {
  /**
   * The instance of Nymph to use for queries.
   */
  public static nymph = {} as Nymph;
  /**
   * The lookup name for this entity.
   *
   * This is used for reference arrays (and sleeping references) and server
   * requests.
   */
  public static class = 'Entity';

  /**
   * The instance of Nymph to use for queries.
   */
  public $nymph: Nymph;
  /**
   * The entity's Globally Unique ID.
   */
  public guid: string | null = null;
  /**
   * The creation date of the entity as a high precision Unix timestamp.
   */
  public cdate: number | null = null;
  /**
   * The modified date of the entity as a high precision Unix timestamp.
   */
  public mdate: number | null = null;
  /**
   * Array of the entity's tags.
   */
  public tags: string[] = [];
  /**
   * Array of the entity's original tags (for patch).
   */
  protected $originalTags: string[] = [];
  /**
   * A map of props to their original JSON value (for patch and clean).
   */
  protected $dirty: { [k: string]: string | undefined | false } = {};
  /**
   * The data proxy handler.
   */
  protected $dataHandler: Object;
  /**
   * The actual data store.
   */
  protected $dataStore: T;
  /**
   * The data proxy object.
   */
  protected $data: T;
  /**
   * Whether this instance is a sleeping reference.
   */
  protected $isASleepingReference = false;
  /**
   * The reference to use to wake.
   */
  protected $sleepingReference: EntityReference | null = null;
  /**
   * A promise that resolved when the entity's data is wake.
   */
  protected $wakePromise: Promise<Entity<T>> | null = null;
  /**
   * Used to track if this instance has been initialized.
   *
   * We need to know whether to fill data during initialization, and being a new
   * instance is one of the criteria.
   */
  private $uninitialized = true;

  /**
   * Initialize an entity.
   */
  public constructor(..._rest: any[]) {
    this.$nymph = (this.constructor as EntityConstructor).nymph;
    this.$dataHandler = {
      has: (data: EntityData, name: string) => {
        if (typeof name !== 'symbol') {
          this.$check();
        }
        return name in data;
      },

      get: (data: EntityData, name: string) => {
        if (typeof name !== 'symbol') {
          this.$check();
        }
        if (data.hasOwnProperty(name)) {
          return data[name];
        }
        return undefined;
      },

      set: (data: EntityData, name: string, value: any) => {
        if (
          typeof name !== 'string' ||
          !name.length ||
          name.match(/^\s|=|\s$/)
        ) {
          throw new EntityInvalidDataError(
            'Property names must be non-empty strings without leading or trailing spaces or equals signs.',
          );
        }

        this.$check();

        if (this.$dirty[name] === false && data[name] !== value) {
          this.$dirty[name] = JSON.stringify(
            entityConstructorsToClassNames(entitiesToReferences(data[name])),
          );
        } else if (!(name in this.$dirty)) {
          this.$dirty[name] = undefined;
        }
        data[name] = value;
        return true;
      },

      deleteProperty: (data: EntityData, name: string) => {
        if (typeof name !== 'symbol') {
          this.$check();
        }
        if (data.hasOwnProperty(name)) {
          if (this.$dirty[name] === false) {
            this.$dirty[name] = JSON.stringify(
              entityConstructorsToClassNames(entitiesToReferences(data[name])),
            );
          }
          return delete data[name];
        }
        return true;
      },

      defineProperty: (
        data: EntityData,
        name: string,
        descriptor: PropertyDescriptor,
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

        this.$check();

        if (this.$dirty[name] === false) {
          this.$dirty[name] = JSON.stringify(
            entityConstructorsToClassNames(entitiesToReferences(data[name])),
          );
        } else if (!(name in this.$dirty)) {
          this.$dirty[name] = undefined;
        }

        Object.defineProperty(data, name, descriptor);
        return true;
      },

      getOwnPropertyDescriptor: (data: EntityData, name: string) => {
        if (typeof name !== 'symbol') {
          this.$check();
        }
        return Object.getOwnPropertyDescriptor(data, name);
      },

      ownKeys: (data: EntityData) => {
        this.$check();
        return Object.getOwnPropertyNames(data);
      },
    };
    this.$dataStore = {} as T;
    this.$data = new Proxy(this.$dataStore, this.$dataHandler);

    return this.$proxy();
  }

  private $existingProxy?: this & T;
  protected $proxy() {
    if (this.$existingProxy == null) {
      this.$existingProxy = new Proxy(this, {
        has: (entity: Record<string, any>, name: string) => {
          if (
            typeof name !== 'string' ||
            name in entity ||
            name.substring(0, 1) === '$'
          ) {
            return name in entity;
          }

          this.$check();
          return name in entity.$data;
        },

        get: (entity: Record<string, any>, name: string) => {
          if (
            typeof name !== 'string' ||
            name in entity ||
            name.substring(0, 1) === '$'
          ) {
            if (name === 'tags' || name === 'cdate' || name === 'mdate') {
              this.$check();
            }
            return (entity as any)[name];
          }

          this.$check();
          if (name in entity.$data) {
            return entity.$data[name];
          }
          return undefined;
        },

        set: (entity: Record<string, any>, name: string, value: any) => {
          if (
            typeof name !== 'string' ||
            name in entity ||
            name.substring(0, 1) === '$'
          ) {
            if (name === 'tags' || name === 'cdate' || name === 'mdate') {
              this.$check();
            }
            (entity as any)[name] = value;
          } else {
            this.$check();
            (entity.$data as any)[name] = value;
          }
          return true;
        },

        deleteProperty: (entity: Record<string, any>, name: string) => {
          if (name in entity) {
            return delete (entity as any)[name];
          } else if (name in entity.$data) {
            this.$check();
            return delete entity.$data[name];
          }
          return true;
        },

        getPrototypeOf: (entity: Record<string, any>) => {
          return entity.constructor.prototype;
        },

        defineProperty: (
          entity: Record<string, any>,
          name: string,
          descriptor: PropertyDescriptor,
        ) => {
          if (
            typeof name !== 'string' ||
            name in entity ||
            name.substring(0, 1) === '$'
          ) {
            if (name === 'tags' || name === 'cdate' || name === 'mdate') {
              this.$check();
            }
            Object.defineProperty(entity, name, descriptor);
          } else {
            this.$check();
            Object.defineProperty(entity.$data, name, descriptor);
          }
          return true;
        },

        getOwnPropertyDescriptor: (
          entity: Record<string, any>,
          name: string,
        ) => {
          if (
            typeof name !== 'string' ||
            name in entity ||
            name.substring(0, 1) === '$'
          ) {
            if (name === 'tags' || name === 'cdate' || name === 'mdate') {
              this.$check();
            }
            return Object.getOwnPropertyDescriptor(entity, name);
          } else {
            this.$check();
            return Object.getOwnPropertyDescriptor(entity.$data, name);
          }
        },

        ownKeys: (entity: Record<string, any>) => {
          this.$check();
          return Object.getOwnPropertyNames(entity).concat(
            Object.getOwnPropertyNames(entity.$data),
          );
        },
      }) as this & T;
    }
    return this.$existingProxy;
  }

  /**
   * Create or retrieve a new entity instance.
   *
   * Note that this will always return an entity, even if the GUID is not found.
   *
   * @param guid An optional GUID to retrieve.
   */
  public static async factory<E extends Entity>(
    this: {
      new (): E;
    },
    guid?: string,
  ): Promise<E> {
    const cacheEntity = (
      guid
        ? (this as unknown as EntityConstructor).nymph.getEntityFromCache(
            this as unknown as EntityConstructor,
            guid,
          )
        : null
    ) as E | null;
    if (cacheEntity) {
      // Refresh the cached entity, so we have fresh data. This also wakes it if
      // it's a sleeping reference.
      await cacheEntity.$refresh();
      return cacheEntity;
    }
    const entity = new this();
    if (guid != null) {
      entity.guid = guid;
      entity.$isASleepingReference = true;
      entity.$sleepingReference = [
        'nymph_entity_reference',
        guid,
        (this as unknown as EntityConstructor).class,
      ];
      // Save it into the cache.
      (this as unknown as EntityConstructor).nymph.setEntityToCache(
        this as unknown as EntityConstructor,
        entity,
      );
      // Wake the sleeping reference, so we have real data.
      await entity.$wake();
    }
    return (this as unknown as EntityConstructor).nymph.setEntityToCache(
      this as unknown as EntityConstructor,
      entity,
    );
  }

  /**
   * Create a new entity instance.
   */
  public static factorySync<E extends Entity>(this: { new (): E }): E {
    return new this();
  }

  /**
   * Create a new sleeping reference instance.
   *
   * Sleeping references won't retrieve their data from the server until they
   * are readied with `$wake()` or a parent's `$wakeAll()`.
   *
   * If the entity exists in cache, it will be loaded from there rather than
   * being instantiated as a sleeping reference.
   *
   * @param reference The Nymph Entity Reference to use to wake.
   * @returns The new instance.
   */
  public static factoryReference<E extends Entity>(
    this: {
      new (): E;
    },
    reference: EntityReference,
  ): E {
    const cacheEntity = (
      reference[1]
        ? (this as unknown as EntityConstructor).nymph.getEntityFromCache(
            this as unknown as EntityConstructor,
            reference[1],
          )
        : null
    ) as E | null;

    const entity = cacheEntity || new this();
    if (!cacheEntity) {
      entity.$referenceSleep(reference);
    }
    return (this as unknown as EntityConstructor).nymph.setEntityToCache(
      this as unknown as EntityConstructor,
      entity,
    );
  }

  /**
   * Call a static method on the server version of this entity.
   *
   * @param method The name of the method.
   * @param params The parameters to call the method with.
   * @returns The value that the method on the server returned.
   */
  public static async serverCallStatic(method: string, params: Iterable<any>) {
    const data = await this.nymph.serverCallStatic(
      this.class,
      method,
      // Turn the params into a real array, in case an arguments object was
      // passed.
      Array.prototype.slice.call(params),
    );
    return data.return;
  }

  /**
   * Call a static iterator method on the server version of this entity.
   *
   * @param method The name of the method.
   * @param params The parameters to call the method with.
   * @returns An iterator that iterates over values that the method on the server yields.
   */
  public static async serverCallStaticIterator(
    method: string,
    params: Iterable<any>,
  ) {
    return await this.nymph.serverCallStaticIterator(
      this.class,
      method,
      // Turn the params into a real array, in case an arguments object was
      // passed.
      Array.prototype.slice.call(params),
    );
  }

  public toJSON() {
    if (this.$isASleepingReference && this.$sleepingReference) {
      return this.$sleepingReference;
    }
    const obj: EntityJson = {
      class: entityConstructorsToClassNames(this.constructor),
      guid: this.guid,
      cdate: this.cdate,
      mdate: this.mdate,
      tags: [...this.tags],
      data: {},
    };
    for (let [key, value] of Object.entries(this.$dataStore)) {
      obj.data[key] = entityConstructorsToClassNames(
        entitiesToReferences(value),
      );
    }
    return obj;
  }

  public $init(entityJson: EntityJson | null, isFromSave: boolean) {
    if (entityJson == null) {
      return this;
    }

    if (
      !this.$asleep() &&
      this.mdate != null &&
      this.mdate > (entityJson.mdate || 0)
    ) {
      console.warn(
        'Politely refusing to fill an entity with older data than it has. This',
        'is probably a result of your database layer. Is it giving old data',
        'because it lags behind committed transactions? This can happen on',
        'replicated databases.',
      );
      return this;
    }

    this.$isASleepingReference = false;
    this.$sleepingReference = null;

    this.guid = entityJson.guid;
    this.cdate = entityJson.cdate;
    this.mdate = entityJson.mdate;
    if (
      // The instance is new.
      this.$uninitialized ||
      // The data is coming from a save.
      isFromSave ||
      // Weak cache is not enabled.
      !this.$nymph.weakCache ||
      // Weak cache doesn't keep dirty data.
      !this.$nymph.weakCacheKeepDirtyData ||
      // The tags haven't been modified.
      JSON.stringify([...this.tags].sort()) ===
        JSON.stringify([...this.$originalTags].sort())
    ) {
      this.tags = entityJson.tags;
    }
    this.$originalTags = entityJson.tags.slice(0);

    if (
      // The instance is new.
      this.$uninitialized ||
      // This data is coming from a save.
      isFromSave ||
      // Weak cache is not enabled.
      !this.$nymph.weakCache ||
      // Weak cache doesn't keep dirty data.
      !this.$nymph.weakCacheKeepDirtyData
    ) {
      // Clear dirty data tracker.
      this.$dirty = {};
    }

    for (let name in this.$dataStore) {
      if (!(name in this.$dirty) || this.$dirty[name] === false) {
        if (name in entityJson.data) {
          this.$dataStore[name] = classNamesToEntityConstructors(
            this.$nymph,
            referencesToEntities(entityJson.data[name], this.$nymph),
          );
          this.$dirty[name] = false;
        } else {
          delete this.$dataStore[name];
          delete this.$dirty[name];
        }
      }
    }

    for (let name in entityJson.data as T) {
      if (
        !(name in this.$dataStore) &&
        (!(name in this.$dirty) || this.$dirty[name] === false)
      ) {
        this.$dataStore[name] = classNamesToEntityConstructors(
          this.$nymph,
          referencesToEntities(entityJson.data[name], this.$nymph),
        );
        this.$dirty[name] = false;
      }
    }

    this.$uninitialized = false;

    const entityInCache = this.$nymph.setEntityToCache(
      this.constructor as EntityConstructor,
      this,
    ) as Entity;

    if (entityInCache !== this) {
      console.error(
        'Entity in cache is not the same instance as entity being initialized.',
        'This is a problem in your code. You should only initialize existing',
        'entities through the Nymph methods. This problem usually occurs',
        'because of an incorrect factory method. Your factory methods should',
        'always end by calling nymph.setEntityToCache, and returning the',
        'result, rather than the entity you just instantiated.',
      );
      console.error('Entity in cache:', entityInCache);
      console.error('Entity being initialized:', this);
    }

    return this;
  }

  public $addTag(...tags: string[]) {
    this.$check();

    if (tags.length < 1) {
      return;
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

    this.tags = uniqueStrings([...this.tags, ...tags]);
  }

  public $arraySearch(array: any[], strict = false) {
    if (!Array.isArray(array)) {
      return -1;
    }
    for (let i = 0; i < array.length; i++) {
      const curEntity = array[i];
      if (strict ? this.$equals(curEntity) : this.$is(curEntity)) {
        return i;
      }
    }
    return -1;
  }

  public async $delete(): Promise<void> {
    this.$check();

    const guid = this.guid;

    if ((await this.$nymph.deleteEntity(this)) !== guid) {
      throw new Error('Failed to delete entity.');
    }
  }

  public $equals(object: any) {
    this.$check();

    if (!(object instanceof Entity)) {
      return false;
    }
    if (this.guid || object.guid) {
      if (this.guid !== object.guid) {
        return false;
      }
    }
    if (object.cdate !== this.cdate) {
      return false;
    }
    if (object.mdate !== this.mdate) {
      return false;
    }
    const obData = sortObj(object.toJSON());
    if ('tags' in obData) {
      obData.tags?.sort();
    }
    // obData.data = sortObj(obData.data);
    const myData = sortObj(this.toJSON());
    if ('tags' in myData) {
      myData.tags?.sort();
    }
    // myData.data = sortObj(myData.data);
    return isEqual(obData, myData);
  }

  public $getPatch(): EntityPatch {
    this.$check();
    if (this.guid == null) {
      throw new InvalidStateError(
        "You can't make a patch from an unsaved entity.",
      );
    }
    const patch: EntityPatch = {
      guid: this.guid,
      mdate: this.mdate,
      class: entityConstructorsToClassNames(this.constructor),
      addTags: this.tags.filter(
        (tag) => this.$originalTags.indexOf(tag) === -1,
      ),
      removeTags: this.$originalTags.filter(
        (tag) => this.tags.indexOf(tag) === -1,
      ),
      unset: [],
      set: {},
    };

    for (let [key, dirty] of Object.entries(this.$dirty)) {
      if (dirty !== false) {
        if (key in this.$data) {
          patch.set[key] = entityConstructorsToClassNames(
            entitiesToReferences((this.$data as EntityData)[key]),
          );
        } else {
          patch.unset.push(key);
        }
      }
    }

    return patch;
  }

  public $hasTag(...tags: string[]) {
    this.$check();

    if (!tags.length) {
      return false;
    }
    for (let i = 0; i < tags.length; i++) {
      if (this.tags.indexOf(tags[i]) === -1) {
        return false;
      }
    }
    return true;
  }

  public $isDirty(property?: string) {
    if (property == null) {
      for (let name in this.$dirty) {
        if (this.$dirty[name] !== false) {
          return true;
        }
      }
      return false;
    }
    return property in this.$dirty ? this.$dirty[property] !== false : null;
  }

  public $clean(property?: string) {
    const properties = property == null ? Object.keys(this.$dirty) : [property];
    for (let name of properties) {
      if (!(name in this.$dirty)) {
        // Property is not tracked.
      } else if (this.$dirty[name] === false) {
        // Property was not changed.
      } else if (this.$dirty[name] == undefined) {
        // Property was added.
        delete (this.$dataStore as { [k: string]: any })[name];
        delete this.$dirty[name];
      } else {
        // Property was changed.
        (this.$dataStore as { [k: string]: any })[name] =
          classNamesToEntityConstructors(
            this.$nymph,
            referencesToEntities(JSON.parse(this.$dirty[name]), this.$nymph),
          );
        this.$dirty[name] = false;
      }
    }
  }

  public $markClean(property?: string) {
    const properties = property == null ? Object.keys(this.$dirty) : [property];
    for (let name of properties) {
      if (!(name in this.$dirty)) {
        // Property is not tracked.
      } else if (this.$dirty[name] === false) {
        // Property was not changed.
      } else {
        // Property was added or changed. Marking it clean.
        this.$dirty[name] = false;
      }
    }
  }

  public $inArray(array: any[], strict = false) {
    return this.$arraySearch(array, strict) !== -1;
  }

  public $is(object: any) {
    if (!(object instanceof Entity)) {
      return false;
    }

    if (this === object) {
      return true;
    }

    if (this.guid != null || object.guid != null) {
      return this.guid === object.guid;
    }

    if (typeof object.toJSON !== 'function') {
      return false;
    }

    const obData = sortObj(object.toJSON());
    if ('tags' in obData) {
      obData.tags?.sort();
    }
    // obData.data = sortObj(obData.data);
    const myData = sortObj(this.toJSON());
    if ('tags' in myData) {
      myData.tags?.sort();
    }
    // myData.data = sortObj(myData.data);
    return isEqual(obData, myData);
  }

  public async $patch() {
    this.$check();

    const mdate = this.mdate;

    await this.$nymph.patchEntity(this);
    if (mdate === this.mdate) {
      throw new Error('Failed to patch entity.');
    }
  }

  /**
   * Check if this is a sleeping reference and throw an error if so.
   */
  protected $check() {
    if (this.$asleep()) {
      throw new EntityIsSleepingReferenceError(
        'This entity is in a sleeping reference state. You must use .$wake() to wake it.',
      );
    }
  }

  /**
   * Check if this is a sleeping reference.
   */
  public $asleep() {
    return this.$isASleepingReference || this.$sleepingReference != null;
  }

  /**
   * Wake from a sleeping reference.
   */
  public $wake() {
    if (!this.$asleep()) {
      this.$wakePromise = null;
      return Promise.resolve(this);
    }
    if (this.$sleepingReference?.[1] == null) {
      throw new InvalidStateError(
        'Tried to wake a sleeping reference with no GUID.',
      );
    }
    if (!this.$wakePromise) {
      this.$wakePromise = this.$nymph
        .getEntityData(
          { class: this.constructor as EntityConstructor },
          { type: '&', guid: this.$sleepingReference[1] },
        )
        .then((data) => {
          if (data == null) {
            const errObj = { data, textStatus: 'No data returned.' };
            return Promise.reject(errObj);
          }
          return this.$init(data, false);
        })
        .finally(() => {
          this.$wakePromise = null;
        });
    }
    return this.$wakePromise;
  }

  public $wakeAll(level: number) {
    return new Promise((resolve, reject) => {
      // Run this once this entity is awake.
      const wakeProps = () => {
        let newLevel = level - 1;
        if (newLevel !== undefined && newLevel < 0) {
          resolve(this);
          return;
        }
        const promises: Promise<any>[] = [];
        // Go through data looking for entities to wake.
        const walkData = (data: any) => {
          if (data == null) {
            return;
          } else if (
            typeof data === 'function' &&
            data.prototype instanceof Entity
          ) {
            // Ignore this, it is an entity class.
            return;
          } else if (data instanceof Entity) {
            // Wake it up.
            if (data.$isASleepingReference) {
              promises.push(data.$wakeAll(newLevel));
            }
          } else if (Array.isArray(data)) {
            // Recurse into lower arrays.
            for (let i = 0; i < data.length; i++) {
              walkData(data[i]);
            }
          } else if (data instanceof Object) {
            // Recurse into objects.
            for (let [key, value] of Object.entries(data)) {
              walkData(value);
            }
          }
        };
        walkData(this.$data);
        if (promises.length) {
          Promise.all(promises).then(
            () => resolve(this),
            (errObj) => reject(errObj),
          );
        } else {
          resolve(this);
        }
      };

      if (this.$asleep()) {
        this.$wake().then(wakeProps, (errObj) => reject(errObj));
      } else {
        wakeProps();
      }
    }) as Promise<Entity<T>>;
  }

  /**
   * Set up a sleeping reference.
   * @param reference The reference to use to wake.
   */
  protected $referenceSleep(reference: EntityReference) {
    this.$isASleepingReference = true;
    this.guid = reference[1];
    this.$sleepingReference = [...reference];
  }

  public async $refresh() {
    if (this.$asleep()) {
      await this.$wake();
      return true;
    }

    if (this.guid == null) {
      return false;
    }
    const data = await this.$nymph.getEntityData(
      {
        class: this.constructor as EntityConstructor,
      },
      {
        type: '&',
        guid: this.guid,
      },
    );
    if (data == null) {
      throw new Error("The entity's data could not be refreshed.");
    }
    this.$init(data, false);
    return true;
  }

  public $removeTag(...tags: string[]) {
    this.$check();

    this.tags = difference(this.tags, tags);
  }

  public async $save() {
    this.$check();

    await this.$nymph.saveEntity(this);
    if (!this.guid) {
      throw new Error('Failed to save entity.');
    }
  }

  public async $serverCall(
    method: string,
    params: Iterable<any>,
    {
      pushState = false,
      pullState = false,
    }: {
      pushState?: boolean;
      pullState?: boolean;
    } = {},
  ) {
    this.$check();
    // Turn the params into a real array, in case an arguments object was
    // passed.
    const paramArray = Array.prototype.slice.call(params);
    const data: any = await this.$nymph.serverCall(this, method, paramArray, {
      pushState,
      pullState,
    });
    if (pullState && data.entity) {
      this.$init(data.entity, false);
    }
    return data.return;
  }

  public $toReference() {
    if (this.$isASleepingReference && this.$sleepingReference != null) {
      return this.$sleepingReference;
    }

    if (this.guid == null) {
      return this;
    }
    return [
      'nymph_entity_reference',
      this.guid,
      (this.constructor as EntityConstructor).class,
    ] as EntityReference;
  }
}

export class EntityIsSleepingReferenceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EntityIsSleepingReferenceError';
  }
}

export class InvalidStateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidStateError';
  }
}

export class EntityInvalidDataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EntityInvalidDataError';
  }
}
