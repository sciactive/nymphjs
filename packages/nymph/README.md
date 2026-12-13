<div align="center"><img src="https://nymph.io/images/logo.png" width="400" height="400" alt="Nymph.js" /></div>

# Nymph

Application Data and Access Framework - https://nymph.io/

## Object Graph Persistence Layer

Data in Nymph.js applications are stored in objects called _entities_. Entities can contain any data representable in JSON _and_ other entities. _Connecting entities_ by storing them inside the data of other entities creates the **object graph**. Nymph is the application **layer** that **persists** this object graph to the underlying database.

Nymph is an [ACID compliant](https://en.wikipedia.org/wiki/ACID) data layer. It supports nested, atomic transactions, ensuring database consistency.

**NymphQL** is the query language that Nymph.js applications use to select entities from the object graph. Nearly any application that could use a relational database to store its data could just as easily use an object graph.

NymphQL features a Full-Text-Search engine, that works consistently across all of its database drivers, with a simple, intuitive syntax.

Nymph uses the entity–attribute–value model to map the object graph into relational data without requiring strict schemas and can use SQLite3, MySQL, or PostgreSQL as its database backend. Nymph works anywhere Node.js does, from highly-available data center hosted apps to using SQLite in an Electron app.

Learn more about how to use Nymph, check out the user guide:

https://nymph.io/user-guide/introduction/

## Installation

```sh
npm install --save @nymphjs/nymph
```

## Drivers

To use Nymph, you need a database driver. Nymph.js provides a [MySQL driver](../driver-mysql/README.md), a [PostgreSQL driver](../driver-postgresql/README.md), and a [SQLite3 driver](../driver-sqlite3/README.md). They all provide the exact same functionality (with the exception of alphanumerical sort order, which is dependent on database collation).

## Usage

Here's an overview:

```ts title="main.ts"
// main.ts
import { Nymph } from '@nymphjs/nymph';
import { MySQLDriver } from '@nymphjs/driver-mysql';
import { Todo as TodoClass } from './Todo.js';

const mysqlConfig = {
  host: 'your_db_host',
  database: 'your_database',
  user: 'your_user',
  password: 'your_password',
};

// Create a new instance of Nymph.
const nymph = new Nymph({}, new MySQLDriver(mysqlConfig));
// addEntityClass returns the class you should use for this instance of Nymph.
const Todo = nymph.addEntityClass(TodoClass);

// You are set up. Now you can use entity classes like `Todo` to store data,
// and Nymph's query methods like `getEntities` to retrieve them.

async function run() {
  // Entities are "just" objects. Use them like you normally would.
  // Learn more about create entities, check out the user guide:
  // https://nymph.io/user-guide/creating-entities/
  const myEntity = new Todo();
  myEntity.text = 'Get it done!';
  await myEntity.$save();

  // Select parts of the object graph using NymphQL.
  // Learn how to query entities, check out the user guide:
  // https://nymph.io/user-guide/entity-querying/
  const otherPendingTodos = await nymph.getEntities(
    { class: Todo },
    {
      type: '&',
      '!guid': myEntity.guid,
      equal: ['done', false],
    },
  );

  // Learn what you can do with entities, check out the user guide:
  // https://nymph.io/user-guide/entity-class/
  const total = otherPendingTodos.length;
  const single = total === 1;
  console.log(
    `Besides the one I just created, there ${
      single ? 'is' : 'are'
    } ${total} pending todo${single ? '' : 's'} in the database.`,
  );
}
```

```ts title="Todo.ts"
// Todo.ts
import { Entity } from '@nymphjs/nymph';

// This is a very simple implementation without any schema validation. In
// production, you would probably use something like Valibot to enforce a
// schema.

// Learn more features of the Entity class, check out the user guide:
// https://nymph.io/user-guide/defining-entities/

export interface TodoData {
  text: string;
  done: boolean;
}

export interface Todo extends TodoData {}

export class Todo extends Entity<TodoData> {
  static ETYPE = 'todo'; // This is used for the table name(s) in the DB.
  static class = 'Todo'; // This is used to map references to their class.

  constructor() {
    super();

    this.text = '';
    this.done = false;
  }

  async $getOtherTodos() {
    // this.$nymph (or this.nymph in a static function) is the instance of Nymph
    // this entity was loaded with. Creating transactions will create a new
    // instance of Nymph, so it could be a transactional instance.
    const otherTodos = await this.$nymph.getEntities(
      { class: Todo },
      {
        type: '!&',
        guid: this.guid,
      },
    );
    return otherTodos;
  }
}
```

## Options

See the [config declaration file](src/conf/index.ts).

# Live Migrations

Sometimes database changes can be live migrated. In these cases, running `needsMigration()` will tell you about them, and the docblock for that method will give you more information. You should always run this method after updating to a new version of Nymph to see what needs to be migrated, if anything.

If a migration is needed, you should export the DB in the version you were using before, in case anything goes wrong during the migration.

The next step is to use the `liveMigration(migrationType)` method with the correct migration type.

If required (explained in the docblock), you might then need to run a specific import on all of your entities. This is very important, and you might not be able to use new features or upgrade further without performing this step.

Note that you can always export the DB in the version you were previously using, completely clear the DB (drop all of the tables), then import the DB in the new version.

# License

Copyright 2021-2026 SciActive Inc

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
