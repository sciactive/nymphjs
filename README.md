<div align="center"><img src="https://nymph.io/images/logo.png" width="400" height="400" alt="Nymph.js" /></div>

Application Data and Access Framework for Node.js and the browser.

https://nymph.io/

Nymph.js includes a relational Object Graph Persistence Layer (Nymph) with nested, atomic transactions, a powerful query language, a user and group manager (Tilmeld) with granular access controls, a REST server, a publish/subscribe server (PubSub) for real time collaboration, and a client for Node.js and the browser. It allows rapid prototyping and production ready speed and features.

Nymph uses the entity–attribute–value model and can use SQLite3, MySQL, or PostgreSQL as its database backend. You can use SQLite in development, and MySQL or Postgres in production. You can even use Nymph.js with SQLite in an Electron app.

Nymph.js is the framework that powers the [Port87](https://port87.com) email service. It also powers [Nephele](https://forge.sciactive.com/sciactive/nephele)'s deduplication adapter.

# Getting Started

You can start using Nymph.js with just the `@nymphjs/nymph` package and one of the drivers, `@nymphjs/driver-mysql`, `@nymphjs/driver-postgresql`, or `@nymphjs/driver-sqlite3`. Check out the [readme for the Nymph package](packages/nymph/README.md).

You can also set up a [REST Server](packages/server/README.md) to use Nymph remotely, a [PubSub Server](packages/pubsub/README.md) to receive updates for queries, and a [user and group management system](packages/tilmeld/README.md) to provide registration and access control.

Check out the user guide, available both [here](user-guide/01-Introduction.md) and [online](https://nymph.io/user-guide/introduction), for information about how to use Nymph.js.

# Nymph.js Packages

- [Nymph](packages/nymph)

  The Nymph package provides the base level classes and utilities to query the database, save data to it, and define different data types.

  - Drivers

    - [MySQL Driver](packages/driver-mysql)

      The MySQL driver lets you configure Nymph to query and save data to a MySQL database.

    - [PostgreSQL Driver](packages/driver-postgresql)

      The PostgreSQL driver lets you configure Nymph to query and save data to a Postgres database.

    - [SQLite3 Driver](packages/driver-sqlite3)

      The SQLite3 driver lets you configure Nymph to query and save data to a SQLite3 database. This includes an in memory SQLite3 database.

  - Servers

    - [REST Server](packages/server)

      The REST server lets you configure an endpoint for the Nymph client to query and push data to. The server provides this endpoint as an Express middleware, which can be used in a new or existing Express (or compatible) server.

    - [PubSub Server](packages/pubsub)

      The PubSub server provides a WebSocket server that allows Nymph to publish changes and the Nymph Client to subscribe to those changes. You can subscribe to individual entities, entity queries, or UIDs.

  - [Client](packages/client)

    The Nymph Client allows you to query and push data to a Nymph REST server from the browser or Node.js. You can also subscribe to entities and queries on a Nymph PubSub server and be notified of changes.

- [Tilmeld](packages/tilmeld)

  Tilmeld (the d is silent) is a user and group management, access control, and authentication system for Nymph. It allows creation and management of users and groups, including the ability to manage multiple domains. It provides strict access controls to protect entities from unauthorized access/modification. It allows for granting and revoking ad hoc abilities to users and groups, then checking for those abilities. It provides authentication services and features protection against XSRF attacks.

  - [Tilmeld Client](packages/tilmeld-client)

    The Tilmeld Client lets you register, login, and perform user account related functions remotely on a Nymph server.

  - [Tilmeld Components](packages/tilmeld-components)

    The Tilmeld Components are front end registration/login, account recovery, account details, and password change components built with [Svelte](https://svelte.dev/) and [SMUI](https://sveltematerialui.com/).

  - [Tilmeld Setup](packages/tilmeld-setup)

    The Tilmeld Setup App allows administrators to create, modify, and delete users and groups and configure how Tilmeld works. It also acts as the endpoint for email address verification.

- [Entity Sorter](packages/sorter)

  The Nymph Entity Sorter lets you sort entities by their properties, including hierarchically.

- [Query Parser](packages/query-parser)

  The Query Parser is a utility for creating complex Nymph entity queries from a simple text input. Essentially, it turns a string into a Nymph query.

- [GUID / Unique Code Generator](packages/guid)

  The GUID and unique code generators are used to generate new GUIDs for Nymph objects and various random unique strings.

# Breaking Changes

In version 1.0.0-beta.145, Nymph.js migrated from Joi to Valibot. The Joi props exports were replaced with Valibot props exports. This allows automatic typing based on entity schemas.

In version 1.0.0-beta.141, the way state transfer works in client enabled methods changed dramatically. Methods no longer accept state from the client by default or send their state back by default. You must use the acceptStateFromClient and sendStateToClient decorators on the method on the server, and the pushState and pullState `$serverCall` options on the method on the client.

Not really a breaking change, but in 1.0.0-beta.133, the TypeScript defintions changed, and now you can (and should) define and use an entity without the ".$data." part inside entity functions. Using that still works, so this change only causes TS to complain.

In version 1.0.0-beta.122, the "$save()", "$patch()", and "$delete()" entity methods stopped returning a boolean, and instead throw an error on failure. The "$refresh()" method stopped returning 0 and instead throws an error on failure.

In version 1.0.0-beta.110, the access control lists "acRead", "acWrite", and "acFull" became arrays of GUIDs (strings) instead of arrays of Users and Groups. The data migration from 1.0.0-beta.109 will handle this for you.

In version 1.0.0-beta.109, the access control system has been rewritten to store all of its data in the "entities" tables instead of the "data" and "references" tables. This involves a migration, as reported by `needsMigration()`. You should update to version 1.0.0-beta.109 specifically, do the migration, and only once that is completed, should you update beyond version 1.0.0-beta.109.

Here is the relavent portion of the docblock from `needsMigration()`:

```
'tilmeldColumns' means the entity columns for "user", "group", and access
controls are missing, and you can get away with a live migration with
`liveMigration('tilmeldColumns')` and doing
`importEntityTilmeldAC(entity)` for each entity. DO NOT update to any
version later than 1.0.0-beta.109 before this is done, or access controls
WILL NOT work, and everyone will have access to every entity!
```

In version 1.0.0-beta.87, the Node Client package has been deprecated. It is no longer needed since Node.js 22, and you should instead use the regular client package.

In version 1.0.0-beta.78, the database schema changed significantly, and data will need to be exported with an older version, then imported into a fresh database with this version. The meaning of the `contain` clause also changed to only check if the given value exists in an array.

In version 1.0.0-beta.41, the server side API was rewritten to match the client side API. All synchronous database calls were removed. This is to prevent a very rare potential bug, because synchronous database calls were made outside of transactions. Here is a list of some things that changed that could break your code:

- `$gatekeeper` is now async
- no guid on `constructor` or `factorySync`
- `checkClientUIDPermissions` is now async
- `authenticate` is now async
- `fillSession` is now async
- `login` is now async
- `loginSwitch` is now async
- `logout` is now async
- `logoutSwitch` is now async
- `$addGroup` is now async
- `$delGroup` is now async
- `$inGroup` is now async
- `$getLevel` is now async
- `$ready` changed to `$wake`
- `$readyAll` changed to `$wakeAll`

You will also now need to call `$wake` on sleeping references before you access their data or they will throw and error.

# Development

To develop Nymph.js, checkout the repo and run:

```sh
npm i
```

Once you make changes in one package, you can either build that package directly or build all packages with `npm run build` in the root directory, then the other packages will be aware of the changes.

## Testing

When you're ready to run all the tests, in a separate shell, bring up the test DBs.

```sh
npm run test:db:start
```

Now in your main terminal, you can run the tests.

```sh
npm run test
```

Once you're all done, in your main terminal, you can bring down the test DBs (don't use Ctrl-C where the tests are running).

```sh
npm run test:db:stop
```

# Human Authorship

[![Seal of Human Authorship](https://sciactive.com/wp-content/uploads/2026/03/Seal-of-Human-Authorship-300.png)](https://sciactive.com/human-contribution-policy/)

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
