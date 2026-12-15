# Client-Server Security

Nymph provides a robust security model to allow entities to be safely and easily used on the client.

Entities are accessible by default to the client through both the API server and the PubSub server. You can control this with the following static properties on your entity classes:

- `clientEnabled` - Whether the entity class should be accessible on the frontend through the API and PubSub servers. If this is false, any request from the client that attempts to use the class will fail.
- `pubSubEnabled` - Whether this entity class should publish changes to PubSub servers. If this is false, but `clientEnabled` is true, then PubSub subscriptions for this entity class can be requested, but will never be updated.

Entities that are accessible can then control what properties and methods are accessible to the client in a few different ways with the following properties.

### Data

- `searchRestrictedData` static property

  Properties that will not be searchable from the frontend. If the frontend includes any of these properties in any of their clauses or the sort option, they will be filtered out before the search is executed.

- `$privateData` instance property

  Properties that will not be serialized into JSON with `toJSON()`. This can be considered a denylist, because these properties will not be set with incoming JSON.

  Clients **CAN** still determine what is in these properties, unless they are also listed in `searchRestrictedData`.

- `$protectedData` instance property

  Properties that can only be modified by server side code. They will still be visible on the frontend, unlike `$privateData`, but any changes to them that come from the frontend will be ignored.

  In addition to what's listed here, all of the access control properties will be included when Tilmeld is being used. These are:

  - `acUser`
  - `acGroup`
  - `acOther`
  - `acRead`
  - `acWrite`
  - `acFull`
  - `user`
  - `group`

  If you need to let the client modify these, you should modify them through client enabled methods instead, for safety.

- `$allowlistData` instance property

  If this is defined, then it lists the only properties that will be accepted from the client. Any other properties will be ignored.

  If you use an allowlist, you don't need to use `$protectedData`, since you can simply leave those entries out of `$allowlistData`.

### Tags

- `$protectedTags` instance property

  Tags that can only be added/removed by server side code. They will still be visible on the frontend, but any changes to them that come from the frontend will be ignored.

- `$allowlistTags` instance property

  If this is defined, then it lists the only tags that will be accepted from the client. Any other tags will be ignored.

  If you use an allowlist, you don't need to use `$protectedTags`, since you can simply leave those entries out of `$allowlistTags`.

### Methods

- `clientEnabledStaticMethods` static property

  The names of static methods allowed to be called by the frontend with `serverCallStatic`.

- `$clientEnabledMethods` instance property

  The names of methods allowed to be called by the frontend with `serverCall`.

## In Practice

By default, nothing is restricted, protected, or private other than the access control properties, so the client is free to set whatever data it wants. This is not safe, so you should define these properties as needed to be the most restrictive you can.

One common pattern to conditionally define these properties is to define an `$updateDataProtection` method that is called directly after data is filled.

```ts
// ...

class MyEntity extends Entity<MyEntityData> {
  // ...

  // Don't let the client determine what's in secret by clever search queries.
  public static searchRestrictedData = ['secret'];
  // By default, keep secret private.
  protected $privateData = ['secret'];
  // By default, let the user modify the name.
  protected $allowlistData = ['name'];
  // By default, don't allow the user to set any tags.
  protected $allowlistTags = [];
  // By default, don't allow any methods.
  protected $clientEnabledMethods = [];

  // ...

  public $putData(data: MyEntityData, sdata?: SerializedEntityData) {
    super.$putData(data, sdata);
    this.$updateDataProtection();
  }

  /**
   * Update the data protection arrays.
   */
  public $updateDataProtection() {
    const tilmeld = enforceTilmeld(this);

    // Start off with the defaults. (Ideally these would be defined elsewhere so
    // you don't have to repeat yourself.)
    this.$privateData = ['secret'];
    this.$allowlistData = ['name'];
    this.$allowlistTags = [];
    this.$clientEnabledMethods = [];

    if (tilmeld.gatekeeper('givesecrets')) {
      // Secret givers can see the secret prop.
      this.$privateData = this.$privateData.filter((prop) => prop !== 'secret');
      // And edit it.
      this.$allowlistData.push('secret');
    }

    if (tilmeld.gatekeeper('projectmanager')) {
      // Project managers can archive the entity.
      this.$allowlistTags.push('archive');
    }

    if (this.guid != null && tilmeld.currentUser?.$is(this.user)) {
      // The owner of the entity can use the $submit method.
      this.$clientEnabledMethods.push('$submit');
    }
  }

  // ...
}
```
