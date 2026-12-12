# Introduction

Nymph.js is an application data framework for Node.js and the browser, written in TypeScript. Nymph data objects, called entities, are accessed just like plain objects. Nymph.js includes an Object Graph Persistence Layer, an HTTP API server, a Publish/Subscribe server, and a user/group manager with authentication and access control.

## Nymph

Nymph.js provides a relational OGPL called Nymph. Data in Nymph is stored and manipulated in objects called "entities". Entities can hold any kind of data that can be represented in JSON, as well as other entities (forming the object graph).

Entities, like documents, are not strictly structured. Data of any type can be added and saved just by assigning it to a property on the entity and calling `$save`. This makes data manipulation and rapid prototyping in Nymph very easy. Then when you're ready to launch to production, you would use a validation library to enforce a schema for your entities. [Valibot](https://valibot.dev/) is what Nymph and Tilmeld use internally. You can do this in the `$save` method on your entities before calling `await super.$save();`. This means that during development, you don't need to worry about managing schemas at all, but you still get the benefit of strict schema checks in production.

Unlike documents, entities can also hold their business logic. This is what differentiates Nymph from a document database or a document graph persistence layer. Entities can define methods to manipulate their data, and can even make that logic easily accessible from the client.

All entities are given a globally unique identifier (GUID), which is a random, cryptographically secure, 12 byte integer, encoded in a 24 character, lowercase HEX string. (The first two bytes remain the same during each calendar week, in order to help with page cache hits.) Since these are random and quite large, there should never be any two entities in any Nymph installation with the same GUIDs (unless that's done on purpose). Nymph also provides UIDs, which are sequential and can be used to number entities (or anything else).

Using Nymph, an app's business logic can be written on either the client side or the server side, since you interact with data the same way in each. Anything that relies on access controls can be handled on the server side where Tilmeld, Nymph.js' optional user/group manager, provides access controls.

Entity relationships in Nymph are incredibly easy. When you save an entity in another entity's property (directly, in an array, or nested deeply in an object, any way works), that relationship is saved in the database, and you can query for those kinds of relationships. When you pull out the parent entity from the database, the child entity is instantiated in a reference state called a "sleeping entity". When an entity is asleep, only its GUID is known. You can "awaken" the entity, which pulls all of its data from the database/server.

## Tilmeld

Nymph.js provides an optional User/Group manager called Tilmeld (the d is silent). Tilmeld handles permissions, authentication, and access controls and provides a security model somewhat reminiscent of Unix filesystem permissions.

Users and groups are Nymph entities in Tilmeld, and can be queried in Nymph just like any other entity. Nymph.js apps can optionally allow user registration through the client or can control user account creation through Tilmeld's provided setup app. Tilmeld also allows you to extend the registration process with any additional data, to allow for things like CAPTCHAs or invitation codes.

Tilmeld supports two factor authentication (2FA) through TOTP tokens, and LDAP server authentication/synchronization.

Every entity has a user owner, a group owner, access control levels, and access control lists. The access control levels determine what the user owner can do, what the group owner can do, and what anyone else can do with the entity. The access control lists can be used to give permissions to other users and groups outside of the user and group owner.

### Primary Groups

Users can have only one primary group. It becomes the group owner of any entities they create. By default, Tilmeld will create a new primary group for every user.

### Secondary Groups

Secondary groups are used to grant users additional abilities or give access to entities they don't own.

### Access Controls

Tilmeld filters all calls to Nymph to allow users to only see and modify the entities they have access to. When a user creates an entity, their user becomes the `user` property of that entity, and their primary group becomes the `group` property. By default, entites will allow read/write/delete access to their user, read access to their group, and no access to other users.

In addition to the `user` and `group` properties, there are also `acFull`, `acWrite`, and `acRead` properties on entities that can grant other users and groups permission to the entity. (These are the access control lists mentioned above.)

### Abilities

Abilities are a flexible way to manage broader-level permissions. Abilities can be granted to users and/or their groups. When you call `$gatekeeper`, it will check for the given ability. You can use this to gate basically anything. Tilmeld itself uses it to gate who can administer the system, modify other users, manage domains, and create UIDs.

### Generated Primary Groups

Tilmeld, by default, is configured to generate a primary group for every new user with the same groupname as their username and the same name. When the user is changed, that information is propagated to the group.

## PubSub

Nymph.js includes an optional publish/subscribe server called PubSub. PubSub can notify connected clients of changes to entities and queries. The Nymph.js client makes working with PubSub incredibly easy.

On the client, you can subscribe to an entity, a query, or a UID. When you subscribe to an entity or a UID, you will be notified (through a callback) any time the entity/UID is changed or deleted on the server. When you subscribe to a query, you will be notified (also through a callback) any time a matching entity is created, is changed, is deleted, or no longer matches the query. PubSub client also provides functions to keep arrays of entities in sync with updates from the server.

PubSub makes creating real time, collaborative, and reactive apps incredibly easy.

## API Docs

If you want to really dive deep into Nymph.js, you can also browse the [API docs](https://nymph.io/api/latest/), which covers every part of Nymph.js' API.

You now know the basics of how data is managed in a Nymph.js application. When you're ready to start getting into the details, move to the next section.
