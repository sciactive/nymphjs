# Creating Entities

To create or retrieve an entity, you can call the `factory` async static method of an entity's class and pass in an optional GUID. You can also use the `factorySync` method if you need to create a new entity synchronously (or you can just use the `new` keyword to instantiate it normally). To check that an entity hasn't been saved yet, check that the GUID is null (`entity.guid == null`).

```ts
// BlogPost extends the Entity class.
let blogPost = await BlogPost.factory();

// Check that the entity is new.
if (someBlogPost.guid == null) {
  alert("This blog post hasn't been saved yet!");
}
```

Much like entries in many blogging systems, entities can be organized using tags. The tags provide a fast way to query entities.

```ts
blogPost.$addTag('super-post');
await blogPost.$save();

let superPosts = await nymph.getEntities(
  { class: BlogPost },
  { type: '&', tag: 'super-post' },
);

blogPost.$inArray(superPosts); // true
```

Be cautious when saving an entity in another entity's property. If the referenced entity is newly created, Nymph might not be able to retrieve it later. Always save the referenced entity first, so any errors can be caught.

If you're in a transaction, this is less of a concern, because you can roll back the transaction, but it's still better to be cautious. Technically, as long as both entities are saved successfully, doing it the wrong way will work, because the referenced entity is given a guaranteed GUID when the parent entity is saved, but also don't rely on that.

If you're saving a circular reference (each entity is referenced by the other), the only safe way to do it is in a transaction. This is how Tilmeld saves new users and their generated primary groups (`user.group = group` and `group.user = user`).

```ts title="Saving a Referenced Entity the Right Way"
let entity = await Entity.factory();
entity.foo = await Entity.factory();

await entity.foo.$save(); // Saving the referenced entity first! :)
await entity.$save(); // now foo has been saved.

// later...

let check = await Entity.factory(entity.guid);
await check.foo.$wake(); // no error, everything good :)
```

```ts title="Saving a Referenced Entity the Wrong Way"
let entity = await Entity.factory();
entity.foo = await Entity.factory();

await entity.$save(); // foo hasn't been saved yet!
await entity.foo.$save(); // throws an error for some reason, maybe DB is down

// later...

let check = await Entity.factory(entity.guid);
await check.foo.$wake(); // throws an error because foo never got saved
```

But, again, it's **much safer** to just use a transaction for this, since these entities are related, so this whole operation should be atomic anyway. Consistent databases make for happy users.

When an entity is loaded, it does not request its referenced entities from Nymph. Instead, it creates instances without data called "sleeping references". You can use `$wake` on the entity or `$wakeAll` on the parent entity to get the entity's data from the DB. The `$wakeAll` method will awaken all sleeping references in the entity's data. You can call `$clearCache` in Node.js or `$refresh` in the client to turn all the entities back into sleeping references.

**Caution:** Since the referenced entity's class name is stored in the reference on the parent entity, if you change the class name in an update, you need to reassign all referenced entities of that class and resave.
