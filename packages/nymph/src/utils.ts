import Entity from './Entity.js';
import type { EntityConstructor, EntityReference } from './Entity.types.js';
import type Nymph from './Nymph.js';
import type { Options, Selector } from './Nymph.types.js';

export function xor(a: any, b: any): boolean {
  return !!(a && !b) || (!a && b);
}

export function uniqueStrings(array: string[]) {
  const obj: { [k: string]: true } = {};
  for (let i = 0; i < array.length; ++i) {
    obj[array[i]] = true;
  }
  return Object.keys(obj);
}

export function entityConstructorsToClassNames(item: any): any {
  if (item == null || Buffer.isBuffer(item) || ArrayBuffer.isView(item)) {
    return item;
  } else if (
    typeof item === 'function' &&
    (item.prototype instanceof Entity || item === Entity)
  ) {
    // Convert entity classes to class references.
    return ['nymph_class_reference', item.class];
  } else if (item instanceof Entity) {
    // Don't touch entities.
    return item;
  } else if (Array.isArray(item)) {
    // Recurse into lower arrays.
    return item.map((entry) => entityConstructorsToClassNames(entry));
  } else if (item instanceof Object) {
    let newObj = Object.create(Object.getPrototypeOf(item));
    for (let [key, value] of Object.entries(item)) {
      newObj[key] = entityConstructorsToClassNames(value);
    }
    return newObj;
  }
  // Not an entity or array, just return it.
  return item;
}

export function classNamesToEntityConstructors<T extends any>(
  nymph: Nymph,
  item: T,
  enforceClientEnabledFlag = false,
): T {
  if (item == null || Buffer.isBuffer(item) || ArrayBuffer.isView(item)) {
    return item;
  } else if (
    Array.isArray(item) &&
    item.length === 2 &&
    item[0] === 'nymph_class_reference' &&
    typeof item[1] === 'string'
  ) {
    // Convert class references to entity classes.
    const EntityClass = nymph.getEntityClass(item[1]);
    if (enforceClientEnabledFlag && !EntityClass.clientEnabled) {
      throw new Error('Not accessible.');
    }
    return EntityClass as T;
  } else if (item instanceof Entity) {
    // Don't touch entities.
    return item;
  } else if (
    typeof item === 'function' &&
    (item.prototype instanceof Entity || (item as any) === Entity)
  ) {
    // Don't touch Entity classes.
    return item;
  } else if (Array.isArray(item)) {
    // Recurse into lower arrays.
    return item.map((entry) =>
      classNamesToEntityConstructors(nymph, entry, enforceClientEnabledFlag),
    ) as T;
  } else if (item instanceof Object) {
    let newObj = Object.create(Object.getPrototypeOf(item));
    for (let [key, value] of Object.entries(item)) {
      newObj[key] = classNamesToEntityConstructors(
        nymph,
        value,
        enforceClientEnabledFlag,
      );
    }
    return newObj;
  }
  // Not an entity or array, just return it.
  return item;
}

export function entitiesToReferences(item: any, existingOnly?: boolean): any {
  if (item == null || Buffer.isBuffer(item) || ArrayBuffer.isView(item)) {
    return item;
  } else if (item instanceof Entity) {
    // Convert entities to references.
    return item.$toReference(existingOnly);
  } else if (
    typeof item === 'function' &&
    (item.prototype instanceof Entity || item === Entity)
  ) {
    // Don't touch Entity classes.
    return item;
  } else if (Array.isArray(item)) {
    // Recurse into lower arrays.
    return item.map((entry) => entitiesToReferences(entry, existingOnly));
  } else if (item instanceof Object) {
    let newObj = Object.create(Object.getPrototypeOf(item));
    for (let [key, value] of Object.entries(item)) {
      newObj[key] = entitiesToReferences(value, existingOnly);
    }
    return newObj;
  }
  // Not an entity or array, just return it.
  return item;
}

export function referencesToEntities(
  item: any,
  nymph: Nymph,
  useSkipAc = false,
  enforceClientEnabledFlag = false,
): any {
  if (item == null || Buffer.isBuffer(item) || ArrayBuffer.isView(item)) {
    return item;
  } else if (Array.isArray(item)) {
    // Check if it's a reference.
    if (item[0] === 'nymph_entity_reference') {
      try {
        const EntityClass = nymph.getEntityClass(item[2]);
        if (enforceClientEnabledFlag && !EntityClass.clientEnabled) {
          throw new Error('Not accessible.');
        }
        const entity = EntityClass.factoryReference(item as EntityReference);
        entity.$useSkipAc(useSkipAc);
        entity.$nymph = nymph;
        return entity;
      } catch (e: any) {
        return item;
      }
    } else {
      // Recurse into lower arrays.
      return item.map((entry) =>
        referencesToEntities(entry, nymph, useSkipAc, enforceClientEnabledFlag),
      );
    }
  } else if (item instanceof Entity) {
    // Don't touch entities.
    return item;
  } else if (
    typeof item === 'function' &&
    (item.prototype instanceof Entity || item === Entity)
  ) {
    // Don't touch Entity classes.
    return item;
  } else if (item instanceof Object) {
    let newObj = Object.create(Object.getPrototypeOf(item));
    for (let [key, value] of Object.entries(item)) {
      newObj[key] = referencesToEntities(
        value,
        nymph,
        useSkipAc,
        enforceClientEnabledFlag,
      );
    }
    return newObj;
  }
  // Not an array, just return it.
  return item;
}

export function sortObj<T extends { [k: string]: any }>(obj: T): T {
  // adapted from
  // http://am.aurlien.net/post/1221493460/sorting-javascript-objects
  const tempArray = Object.keys(obj);
  tempArray.sort();
  for (let i = 0; i < tempArray.length; i++) {
    const temp = obj[tempArray[i]];
    delete obj[tempArray[i]];
    // @ts-ignore: string can't be used to index type T?? yes, it can.
    obj[tempArray[i]] = temp;
  }
  return obj;
}

export function clearSearchRestrictedData<
  T extends EntityConstructor = EntityConstructor,
>({ options, selectors }: { options: Options<T>; selectors: Selector[] }) {
  const EntityClass = options.class;

  if (EntityClass == null || !EntityClass.clientEnabled) {
    throw new Error('Invalid class provided.');
  }

  const searchRestrictedData = EntityClass.searchRestrictedData;

  if (options.sort != null && searchRestrictedData.includes(options.sort)) {
    delete options.sort;
  }

  selectors = selectors
    .map((selector) => {
      for (let clause in selector) {
        if (
          clause === 'type' ||
          clause === 'guid' ||
          clause === '!guid' ||
          clause === 'tag' ||
          clause === '!tag'
        ) {
          // Not a prop clause.
          continue;
        } else if (clause === 'selector' || clause === '!selector') {
          const theseSelectors = (
            Array.isArray(selector[clause])
              ? selector[clause]
              : [selector[clause]]
          ).filter((selector) => selector != null);
          selector[clause] = clearSearchRestrictedData({
            options,
            selectors: theseSelectors,
          }).selectors;

          if (!selector[clause].length) {
            delete selector[clause];
          }
        } else if (clause === 'qref' || clause === '!qref') {
          const thisClause = selector[clause];
          if (thisClause == null) {
            delete selector[clause];
            continue;
          }
          const theseQrefs = (
            Array.isArray(thisClause[0]) ? thisClause : [thisClause]
          ) as [string, [Options, ...Selector[]]][];

          selector[clause] = theseQrefs
            .map((qref) => {
              const [name, query] = qref;

              if (searchRestrictedData.includes(name)) {
                return null;
              }

              const [theseOptions, ...theseSelectors] = query;
              const { options: newOptions, selectors: newSelectors } =
                clearSearchRestrictedData({
                  options: theseOptions,
                  selectors: theseSelectors,
                });

              if (!newSelectors.length) {
                return null;
              }
              return [name, [newOptions, ...newSelectors]] as [
                string,
                [Options, ...Selector[]],
              ];
            })
            .filter((qref) => qref != null);

          if (!selector[clause].length) {
            delete selector[clause];
          }
        } else if (
          clause === 'defined' ||
          clause === '!defined' ||
          clause === 'truthy' ||
          clause === '!truthy'
        ) {
          // These clauses are just lists of properties.
          selector[clause] = (
            Array.isArray(selector[clause])
              ? selector[clause]
              : [selector[clause]]
          )
            .filter((prop) => prop != null)
            .filter((prop) => !searchRestrictedData.includes(prop));

          if (!selector[clause].length) {
            delete selector[clause];
          }
        } else if (
          clause === 'equal' ||
          clause === '!equal' ||
          clause === 'contain' ||
          clause === '!contain' ||
          clause === 'search' ||
          clause === '!search' ||
          clause === 'match' ||
          clause === '!match' ||
          clause === 'imatch' ||
          clause === '!imatch' ||
          clause === 'like' ||
          clause === '!like' ||
          clause === 'ilike' ||
          clause === '!ilike' ||
          clause === 'gt' ||
          clause === '!gt' ||
          clause === 'gte' ||
          clause === '!gte' ||
          clause === 'lt' ||
          clause === '!lt' ||
          clause === 'lte' ||
          clause === '!lte' ||
          clause === 'ref' ||
          clause === '!ref'
        ) {
          // These clauses are in the form [prop, value].
          const thisClause = selector[clause];
          if (thisClause == null) {
            delete selector[clause];
            continue;
          }
          selector[clause] = (
            Array.isArray(thisClause[0]) ? thisClause : [thisClause]
          )
            .filter(([prop, _value]) => prop != null)
            .filter(([prop, _value]) => !searchRestrictedData.includes(prop));

          if (!selector[clause].length) {
            delete selector[clause];
          }
        } else {
          throw new Error('Invalid clause.');
        }
      }

      if (Object.keys(selector).length === 1) {
        return null;
      }

      return selector;
    })
    .filter((selector) => selector != null);

  return { options, selectors };
}
