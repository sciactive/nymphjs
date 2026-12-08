<div align="center"><img src="https://nymph.io/images/logo.png" width="400" height="400" alt="Nymph.js" /></div>

Application Data and Access Framework for Node.js and the browser.

https://nymph.io/

Nymph.js is

- An Object Graph Persistence Layer (Nymph)
  - on MySQL
  - PostgreSQL
  - or SQLite3
  - with an HTTP API Server
  - a PubSub Server
  - and a front end client library
- An Identity Management System (Tilmeld)
  - with granular access controls
  - ability based permissions
  - two factor authentication
  - and LDAP integration
- A Querying System (NymphQL)
  - with a powerful, programmatic query language
  - atomic, nested transactions
  - and full text search
  - that can be used from the browser
  - with a client-safe query parser

Nymph.js is the framework that powers the [Port87](https://port87.com) email service. It also powers [Nephele](https://forge.sciactive.com/sciactive/nephele)'s deduplication adapter.

# Features

Write simple JSON search queries, with automatic access control built right in, and get updated on the client automatically with any changes. You work with the data the same way on both the server and the client.

- Fast

  Nymph.js is blazing fast. Not just in processing, but Nymph.js can be used for rapid prototyping.

- Secure

  Nymph.js provides an optional user and group manager called Tilmeld that secures your app based on granular permission controls.

- Reactive

  Nymph.js' publish/subscribe server makes it easy to build collaborative apps. Subscribe to queries from the client and be updated when the data changes.

- Consistent

  Nymph.js supports atomic, nested transactions to ensure data integrity. Nothing is actually written to the database until the top level transaction is committed.

- Powerful

  Nymph.js provides a robust query language with a full text search engine to provide fast results when searching through millions of entities.

- Open Source

  Nymph.js is licensed under the Apache License 2.0. It's what you need to build the data layer in your app, and can never be taken away from you.

# Getting Started

You can start using Nymph.js with just the `@nymphjs/nymph` package and one of the drivers, `@nymphjs/driver-mysql`, `@nymphjs/driver-postgresql`, or `@nymphjs/driver-sqlite3`. Check out the [readme for the Nymph package](packages/nymph/README.md).

You can also set up an [API Server](packages/server/README.md) to use Nymph on the client, a [PubSub Server](packages/pubsub/README.md) to receive updates for queries, and an [identity management system](packages/tilmeld/README.md) to provide user registration and access controls.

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

    - [HTTP API Server](packages/server)

      The API server lets you configure an endpoint for the Nymph.js Client to query and push data to. The server provides this endpoint as an Express middleware, which can be used in a new or existing Express (or compatible) server.

    - [PubSub Server](packages/pubsub)

      The PubSub server provides a WebSocket server that allows Nymph to publish changes and the Nymph.js Client to subscribe to those changes. You can subscribe to individual entities, entity queries, or UIDs.

  - [Client](packages/client)

    The Nymph.js Client allows you to query and push data to a Nymph API server from the browser or Node.js. You can also subscribe to entities and queries on a Nymph PubSub server and be notified of changes.

- [Tilmeld](packages/tilmeld)

  Tilmeld (the d is silent) is an identity management, access control, and authentication system for Nymph. It allows creation and management of users and groups, including the ability to manage multiple domains. It provides strict access controls to protect entities from unauthorized access/modification. It allows for granting and revoking ad hoc abilities to users and groups, then checking for those abilities. It provides authentication services, with support for two factor auth and LDAP, and features protection against XSRF attacks.

  - [Tilmeld Client](packages/tilmeld-client)

    The Tilmeld Client lets you register, login, and perform user account related functions remotely on a Nymph.js API server.

  - [Tilmeld Components](packages/tilmeld-components)

    The Tilmeld Components are front end registration/login, account recovery, account details, and password change components built with [Svelte](https://svelte.dev/) and [SMUI](https://sveltematerialui.com/).

  - [Tilmeld Setup](packages/tilmeld-setup)

    The Tilmeld Setup App allows administrators to create, modify, and delete users and groups and configure how Tilmeld works. It also acts as the endpoint for email address verification.

- [Entity Sorter](packages/sorter)

  The Entity Sorter lets you sort entities by their properties, including hierarchically.

- [Query Parser](packages/query-parser)

  The Query Parser is a utility for creating complex NymphQL queries from a simple text input. Essentially, it turns a string into a NymphQL query.

- [GUID / Unique Code Generator](packages/guid)

  The GUID and unique code generators are used to generate new GUIDs for entities and various random unique strings.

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
