<div align="center"><img src="https://nymph.io/images/logo.png" width="400" alt="Nymph.js" /></div>

Application Data and Access Framework for Node.js and the browser.

https://nymph.io/

Nymph.js is

- An _Object Graph_ Persistence Layer (Nymph)
  - on **MySQL**
  - **PostgreSQL**
  - or **SQLite3**
  - with an **API** Server
  - a **PubSub** Server
  - and a **front end client library**
- An _Identity_ Management System (Tilmeld)
  - with granular **access controls**
  - ability based **permissions**
  - two factor **authentication**
  - and **LDAP** integration
- A _Querying_ System (NymphQL)
  - with a powerful, programmatic **query language**
  - atomic, nested **transactions**
  - and **full text** search
  - that can be used **from the browser**
  - with a client-safe **query parser**

Nymph.js is the framework that powers the [Port87](https://port87.com) email service. It also powers [Nephele](https://forge.sciactive.com/sciactive/nephele)'s deduplication adapter.

# Features

Write search queries in code, with automatic access control built right in, and get updated on the client automatically with any changes. You work with the data the same way on both the server and the client.

- Secure

  Nymph.js provides an optional user and group manager called Tilmeld that secures your app based on granular permission controls.

- Reactive

  Nymph.js' publish/subscribe server makes it easy to build collaborative apps. Subscribe to queries from the client and be updated when the data changes.

- Consistent

  Nymph.js supports atomic, nested transactions to ensure data integrity. Either the whole transaction is written to the database, or none of it is.

- Modular

  Nymph.js comes with as little or as much as you need. Whether you just want the object graph layer, or you want a whole setup with the API/PubSub servers, access controls, and client.

# The Object Graph

Data in Nymph.js applications are stored in objects called _entities_. Entities can contain any data representable in JSON _and_ other entities. _Connecting entities_ by storing them inside the data of other entities creates the **object graph**. Nymph is the application **layer** that **persists** this object graph to the underlying database.

The object graph for a team's task manager app might look something like this:

```mermaid
flowchart TB
    subgraph projectGraph["Project"]
      Project1@{ shape: rect, label: "<b>Project Entity #1</b><br />name: 'Website Redesign'<br />status: 'active'<br />tags: ['q4']" }
    end

    subgraph taskGraph["Task"]
      Task1@{ shape: rect, label: "<b>Task Entity #1</b><br />title: 'Wireframe home'<br />done: true" }
      Task2@{ shape: rect, label: "<b>Task Entity #2</b><br />title: 'Build API'<br />done: false" }
      Task3@{ shape: rect, label: "<b>Task Entity #3</b><br />title: 'QA & launch'<br />done: false" }
    end

    projectGraph ~~~ taskGraph

    subgraph attachGraph["Attachment"]
      Attach1@{ shape: rect, label: "<b>Attachment Entity #1</b><br />file: 'home-wireframe.fig'<br />sizeKB: 420<br />s3Key: '...'" }
      Attach2@{ shape: rect, label: "<b>Attachment Entity #2</b><br />file: 'api-contract.docx'<br />sizeKB: 1307<br />s3Key: '...'" }
    end

    taskGraph ~~~ attachGraph

    subgraph commentGraph["Comment"]
      Comment1@{ shape: rect, label: "<b>Comment Entity #1</b><br />text: 'Looks great!'" }
      Comment2@{ shape: rect, label: "<b>Comment Entity #2</b><br />text: 'API Contract is ready, Matt.'" }
      Comment3@{ shape: rect, label: "<b>Comment Entity #3</b><br />text: 'Thanks, Ryan.'" }
      Comment2 ~~~ Comment3
    end

    attachGraph ~~~ commentGraph

    subgraph userGraph["User"]
      UserRyan@{ shape: rect, label: "<b>User Entity</b><br />username: 'ryan'<br />role: 'project-lead'" }
      UserJenna@{ shape: rect, label: "<b>User Entity</b><br />username: 'jenna'<br />role: 'designer'" }
      UserMatt@{ shape: rect, label: "<b>User Entity</b><br />username: 'matt'<br />role: 'backend'" }
    end

    commentGraph ~~~ userGraph

    tasksSplit@{ shape: fork }

    Project1 -->|"lead: ryan"| UserRyan

    Project1 -->|"tasks: [task1, task2, task3]"| tasksSplit
    tasksSplit --> Task1
    tasksSplit --> Task3
    tasksSplit --> Task2

    Task1 -->|"attachments: [attach1]"| Attach1
    Task2 -->|"attachments: [attach2]"| Attach2

    Comment1 -->|"commenter: ryan"| UserRyan
    Comment2 -->|"commenter: ryan"| UserRyan
    Comment3 -->|"commenter: matt"| UserMatt

    Comment1 -->|"target: attach1"| Attach1
    Comment2 -->|"target: task2"| Task2
    Comment3 -->|"target: comment2"| Comment2

    Task1 -->|"assignee: jenna"| UserJenna
    Task3 -->|"assignee: jenna"| UserJenna
    Task2 -->|"assignee: matt"| UserMatt

    Attach1 -->|"uploader: jenna"| UserJenna
    Attach2 -->|"uploader: ryan"| UserRyan
```

**NymphQL** is the query language that Nymph.js applications use to select entities from the object graph. With NymphQL, nearly any application that could use a relational database to store its data could just as easily use an object graph.

NymphQL features a **Full-Text-Search engine**, that works consistently across all of its database drivers, with a simple, intuitive syntax.

Nymph is [ACID compliant](https://en.wikipedia.org/wiki/ACID). It supports nested, atomic transactions, ensuring your object graph stays consistent.

Nymph uses the entity-attribute-value model to map the object graph into relational data without requiring strict schemas and can use SQLite3, MySQL, or PostgreSQL as its database backend. Nymph works anywhere Node.js does, from highly-available data center hosted apps to using SQLite in an Electron app.

# Framework Agnostic

## Integrate with React, Svelte, Angular, Vue, and more.

Querying on the server _and_ client makes it perfect for building complex apps with any frontend framework. The HTTP API server integrates anywhere in your app, because it's simply an Express middleware.

The PubSub server makes synchronizing your client with changes on the server fast and reliable. With a reactive framework on the frontend, your UI updates immediately.

# Getting Started

You can start using Nymph.js with just the `@nymphjs/nymph` package and one of the drivers, `@nymphjs/driver-mysql`, `@nymphjs/driver-postgresql`, or `@nymphjs/driver-sqlite3`. Check out the [readme for the Nymph package](packages/nymph/README.md).

You can also set up an [API Server](packages/server/README.md) to use Nymph on the client, a [PubSub Server](packages/pubsub/README.md) to receive updates for queries, and an [identity management system](packages/tilmeld/README.md) to provide user registration and access controls.

## User Guide

Check out the user guide, available both [here](user-guide/README.md) and [online](https://nymph.io/user-guide/introduction), for information about how to use Nymph.js.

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

# Made by People

Nymph was [started in 2009](https://github.com/sciactive/pines-components/blob/144ce877e1ec9af7fa34c8eb8b11aeb7ae0efb5e/com_entity/common.php) as part of a framework called [Pines](https://sourceforge.net/projects/pines/). In 2012, it was spun off into its own project, and in 2021, it was migrated to Node.js and renamed Nymph.js. As part of Pines, it powered TECHsmart's entire ERP system for over a decade.

Nymph.js now powers the [Port87](https://port87.com/) email service, and is maintained by SciActive Inc.

Nymph.js adheres to the [SciActive Human Contribution Policy](https://sciactive.com/human-contribution-policy/version-2-ne/).

[![Seal of Human Authorship](https://sciactive.com/wp-content/uploads/2026/03/Seal-of-Human-Authorship-300.png)](https://sciactive.com/human-contribution-policy/)

# Don't Believe AI Documentation

If you see websites online that claim to be Nymph.js documentation (like a website called "DeepWiki"), be aware that these websites are not associated with this project, and can have **incorrect** and **misleading** information.

Please do not trust documentation that was generated by AI.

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
