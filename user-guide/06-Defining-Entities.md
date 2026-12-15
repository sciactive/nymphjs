# Defining Entities

To create a new type of data object in Nymph, you extend the `Entity` class. This is equivalent to creating a new table in a relational database. If you are going to use the class on the client side, you also need to create a corresponding client class. Below are two examples, one for Node.js, and one for the client. A more in depth explanation follows the examples.

## Extending Entity in Node.js

```ts title="Todo.ts"
// Todo.ts
import {
  Entity,
  EntityUniqueConstraintError,
  HttpError,
  nymphValibotProps,
  sendStateToClient,
  type EntityConstructor,
} from '@nymphjs/nymph';
import { enforceTilmeld, tilmeldValibotProps } from '@nymphjs/tilmeld';
import * as v from 'valibot';

// Let's define a schema for our entity data.
const TodoSchema = v.strictObject({
  // This adds the guid, dates, and tags.
  ...nymphValibotProps,
  // This adds the user, group, access levels, and access control lists.
  ...tilmeldValibotProps,

  // Then we define our own data schema.
  name: v.pipe(v.string(), v.nonEmpty()),
  done: v.boolean(),
});

// Infer the type, leaving out the guid, dates, and tags, which are already
// defined on the Entity class.
type TodoData = Omit<
  v.InferInput<typeof TodoSchema>,
  keyof typeof nymphValibotProps
>;

export interface Todo extends TodoData {}

export class Todo extends Entity<TodoData> {
  // The ETYPE determines which table(s) the data is stored in.
  static ETYPE = 'todo';
  // The class lets Nymph map entities in the DB and client to their classes.
  static class = 'Todo';

  // Let the client use the $archive method.
  protected $clientEnabledMethods = ['$archive'];
  // And let the client update the proper data.
  protected $allowlistData? = ['name', 'done'];
  // Don't let the client modify any tags.
  protected $allowlistTags? = [];

  constructor() {
    super();

    // Data defaults.
    this.name = '';
    this.done = false;
  }

  async $getUniques() {
    // Make sure this isn't a duplicate Todo for this user.
    return [`${this.user?.guid}:${this.name}`];
  }

  // Since this method modifies the entity's data, send the state to the client
  // after the method runs.
  @sendStateToClient
  async $archive() {
    if (this.$hasTag('archived')) {
      return;
    }
    this.$addTag('archived');
    await this.$save();
  }

  public async $validate() {
    // This returns a plain object, which can be used to validate the entity's
    // complete data, including guid, dates, and tags.
    const obj = this.$getValidatable();
    try {
      v.parse(TodoSchema, obj);
    } catch (e: any) {
      throw new HttpError(
        `Invalid ${(this.constructor as EntityConstructor).class}: ` +
          (e instanceof v.ValiError
            ? Object.entries(v.flatten(e.issues).nested || {})
                .map(([field, messages]) => `"${field}": ${messages}`)
                .join(', ')
            : e?.message),
        400,
      );
    }
  }

  async $save() {
    const tilmeld = enforceTilmeld(this);
    if (!tilmeld.gatekeeper()) {
      // Only allow logged in users to save.
      throw new Error('You are not logged in.');
    }

    // Validate the entity's data.
    await this.$validate();

    try {
      await super.$save();
    } catch (e: any) {
      if (e instanceof EntityUniqueConstraintError) {
        throw new Error('There is already a todo for that.');
      }
      throw e;
    }
  }
}
```

```ts title="Using it in Node.js"
// Elsewhere, after initializing Nymph.
import { Todo as TodoClass } from './Todo.js';
// It is important to use the Todo class returned by addEntityClass (or
// getEntityClass) because it has a reference to the instance of Nymph.
const Todo = nymph.addEntityClass(TodoClass);
```

## Extending Entity in the Client

```ts title="Todo.ts"
// Todo.ts
import { Entity } from '@nymphjs/client';

export interface TodoData {
  name: string;
  done: boolean;
}

export interface Todo extends TodoData {}

export class Todo extends Entity<TodoData> {
  // The name of the server class. It must match.
  static class = 'Todo';

  constructor() {
    super();

    // Data defaults.
    this.name = '';
    this.done = false;
    // Defining the defaults causes them to be marked dirty. Since they're not,
    // we can mark the whole entity as clean.
    this.$markClean();
  }

  async $archive(): Promise<void> {
    // Since this method modifies the entity's data, pull the state from the
    // server after the method runs.
    return await this.$serverCall('$archive', [], { pullState: true });
  }
}
```

```ts title="Using it in the Client"
// Elsewhere, after initializing Nymph.
import { Todo as TodoClass } from './Todo.js';
// It is important to use the Todo class returned by addEntityClass (or
// getEntityClass) because it has a reference to the instance of Nymph.
const Todo = nymph.addEntityClass(TodoClass);
```

## Details

In both cases, defaults are set in the constructor (the `done` property is set to false and the `name` property is set to an empty string). In the client, after you do this, you can mark the entity as clean using `$markClean` to prevent `$isDirty` from returning true on brand new entities with default data.

When using Nymph from within an entity's methods, there is an instance of Nymph available in `this.$nymph` (or `this.nymph` in static methods). In Node.js, these instances will know which user is logged in and add appropriate permission checks, and will maintain a persistent DB connection during a transaction. On the client, these instances will know how to communicate with the configured API server. Basically, you have to use these instances. You can also use `this.$nymph.getEntityClass` and `this.nymph.getEntityClass` to get the right class for calling static methods.

In Node.js, the etype is set to `"todo"`. The etype of an entity determines which table(s) the entity will be placed in. When you search for an entity, you give Nymph a class. Nymph will use that class' etype to determine where to perform the search. If you don't provide a class, the `Entity` class and the "entity" etype will be used.

The `$clientEnabledMethods` property and the `clientEnabledStaticMethods` static property in Node.js determine which methods and static methods can be called from the client using `$serverCall` and `serverCallStatic`. In the client class, the `$serverCall('$archive', ...` statement takes advantage of this feature. You can optionally push state to the server and pull state to the client by using the decorators and options for the method. Remember that when you accept state from the client, it could be malicious.

You can define a `$updateDataProtection()` method on your entity. You can then call this method from the `constructor()` and the `$putData()` method to update the security related instance properties, `$privateData`, `$protectedData`, `$allowlistData`, `$protectedTags`, `$allowlistTags`, and `$clientEnabledMethods`, based on the currently logged in user.

To geth the currently logged in user, you can use `enforceTilmeld(this)` to get the Tilmeld instance, then `tilmeld.currentUser`. In the client, you would use `await User.current()` instead, since there is no Tilmeld instance.

On both the Node.js class and the client class, the class name is set in the `class` static property. This class name should match on each side. It is how Nymph maps the client class to the Node.js class and vice versa.

Nymph provides a mechanism to ensure uniqueness among entities. Any strings returned by the `$getUniques` method will have a uniqueness constraint enforced by the database across this entity's etype. The `Todo` class returns a string containing both the user's GUID and the todo name. This ensures that the user can't have two todos with the same name. The `$save` method checks for a thrown `EntityUniqueConstraintError` when calling the super class' `$save`.

Finally, in Node.js, the `Todo` class validates all of its data in the `$save` method using [Valibot](https://valibot.dev/). Without this validation, a malicious user could send invalid data types or even megabytes worth of data in an entity. Any validation library should support validation in Nymph using the `$getValidatable` method, but Nymph and Tilmeld provide Valibot properties for common entity data. The `$allowlistData` property will ensure no extra properties are set.

**Caution:** When changing an entity's class name, any entities referencing it must be resaved after setting the reference again using the new class name.
