# Access Controls

Nymph with Tilmeld provides a secure method of controlling who can do what with entities.

This section presumes you understand the basic concept of user, groups, primary groups, and secondary groups. If you need a refresher, check out the Introduction chapter of this guide.

Access to an entity is defined with four levels, the members of the `TilmeldAccessLevels` enum.

- `NO_ACCESS` - The user does not have any access to the entity. It will be unavailable to them completely.
- `READ_ACCESS` - The user has read access to the entity. It will be returned in searches, and the user can see its data.
- `WRITE_ACCESS` - The user has write access to the entity. It will be returned in searches, and the user can see and modify its data.
- `FULL_ACCESS` - The user has full access to the entity. It will be returned in searches, and the user can see and modify its data, modify its access control levels and lists, and delete it.

The following properties are defined on all entities other than users and groups themselves. (The checks for the `acRequest` option is shown as members of the `TilmeldAccessRequest` enum.)

### Ownership

- `user` - a Tilmeld `User` entity

  The user who owns the entity. This property is checked for `USER_OWNED` and `UNOWNED` requests.

- `group` - a Tilmeld `Group` entity

  The group who owns the entity. This property is checked for `PRIMARY_GROUP_OWNED`, `SECONDARY_GROUP_OWNED`, and `UNOWNED` requests.

### Access Control Levels

- `acUser` - a `TilmeldAccessLevels` enum value

  The level of access the user who owns the entity has to it. This property is checked for `USER_OWNED` requests.

- `acGroup` - a `TilmeldAccessLevels` enum value

  The level of access the group who owns the entity has to it. This property is checked for `PRIMARY_GROUP_OWNED` and `SECONDARY_GROUP_OWNED` requests.

- `acOther` - a `TilmeldAccessLevels` enum value

  The level of access all other users have to the entity. This property is checked for `OTHER_ACCESSIBLE` requests.

### Access Control Lists

- `acRead` - an array of User or Group GUIDs

  Users and groups listed here have read level access to the entity. This property is checked for `USER_ACCESSIBLE`, `PRIMARY_GROUP_ACCESSIBLE`, and `SECONDARY_GROUP_ACCESSIBLE` requests.

- `acWrite` - an array of User or Group GUIDs

  Users and groups listed here have write level access to the entity. This property is checked for `USER_ACCESSIBLE`, `PRIMARY_GROUP_ACCESSIBLE`, and `SECONDARY_GROUP_ACCESSIBLE` requests.

- `acFull` - an array of User or Group GUIDs

  Users and groups listed here have full access to the entity. This property is checked for `USER_ACCESSIBLE`, `PRIMARY_GROUP_ACCESSIBLE`, and `SECONDARY_GROUP_ACCESSIBLE` requests.

## Defaults

When a new entity is saved:

- `user` is set to the currently logged in user (`tilmeld.currentUser`)
- `group` is set to the currently logged in user's primary group (`tilmeld.currentUser.group`)
- `acUser` is set to `FULL_ACCESS`
- `acGroup` is set to `READ_ACCESS`
- `acOther` is set to `NO_ACCESS`
- `acRead` is set to an empty array
- `acWrite` is set to an empty array
- `acFull` is set to an empty array

This entire process **only** happens if there is a currently logged in user, and the entity being saved is not a user or group. What this means is that if your app allows an anonymous user to create entities, those entities will have no access controls. They will be fully accessible to any user.

Each of these assignments also **only** happens if the property does not already have a non-null value. What this means is that you can assign a new entity a user/group owner, or different access controls before you save it.

## Skip Access Controls

Sometimes you need to access entities that the currently logged in user doesn't have access to. For that, you use the `skipAc` option on your query. (Don't worry, this option only works on the backend.) Entities will remember when they are retrieved using `skipAc`, and will awaken any sleeping references also using `skipAc`. You can tell an entity to start using `skipAc` with the `$useSkipAc` method (but be careful, any current sleeping references in its data still won't use `skipAc` unless you call `$clearCache` to reload them or call `$useSkipAc` on them too).

Tilmeld will check for `$tilmeldSaveSkipAC` and `$tilmeldDeleteSkipAC` methods before checking access controls on `$save` and `$delete` calls respectively. If these methods exist and return true, the access control checks will be skipped. Here is an example of how to define `$saveSkipAC` and `$deleteSkipAC` methods using this feature.

```ts
// ...

class MyEntity extends Entity<MyEntityData> {
  // ...

  private $skipAcWhenSaving = false;
  private $skipAcWhenDeleting = false;

  // ...

  async $save() {
    const tilmeld = enforceTilmeld(this);
    if (!this.$skipAcWhenSaving && !tilmeld.gatekeeper()) {
      // Only allow logged in users to save.
      throw new HttpError('You are not logged in.', 401);
    }

    // Notice the check of this.$skipAcWhenSaving above. That means that the
    // backend can create entities using `$saveSkipAC` without having a logged
    // in user.

    // ...

    await super.$save();
  }

  /*
   * This should *never* be accessible on the client.
   */
  public async $saveSkipAC() {
    this.$skipAcWhenSaving = true;
    await this.$save();
  }

  public $tilmeldSaveSkipAC() {
    if (this.$skipAcWhenSaving) {
      this.$skipAcWhenSaving = false;
      return true;
    }
    return false;
  }

  /*
   * This should *never* be accessible on the client.
   */
  public async $deleteSkipAC() {
    this.$skipAcWhenDeleting = true;
    await this.$delete();
  }

  public $tilmeldDeleteSkipAC() {
    if (this.$skipAcWhenDeleting) {
      this.$skipAcWhenDeleting = false;
      return true;
    }
    return false;
  }

  // ...
}
```

## Performing Actions as a User

Sometimes you need to do something under a user's account (like migrate their data, create entities for them, perform cron actions, etc). For that, you can use the `fillSession` and `clearSession` methods on a cloned Nymph instance's Tilmeld. Unlike `login` and `logout`, `fillSession` and `clearSession` don't send auth token cookies.

```ts
const myNymph = nymph.clone();
const myTilmeld = enforceTilmeld(myNymph);

const steve = await myTilmeld.User.factoryUsername('steve');

if (steve.guid == null) {
  throw new Error("Couldn't find Steve.");
}

// Perform these actions as Steve.
await myTilmeld.fillSession(steve);

const MyTask = myNymph.getEntityClass(Task);

const stevesTask = new MyTask();
stevesTask.name = 'Check out Nymph.js!';
stevesTask.done = false;
await stevesTask.$save();

// All done doing things as Steve.
myTilmeld.clearSession();
```

## Changing Access Controls

First, access controls are not accepted from the client, so this section applies only to backend code that has modified the access control properties. This section also discusses checks that are skipped when using `$tilmeldSaveSkipAC`.

If an entity is not new (it currently has a GUID), and a user attempts to modify any of the access control properties, the following checks are performed.

- If the user does not have full access to the entity, an error is thrown.
- If they attempt to change the user ownership of an entity that was already owned by another user, an error is thrown.
- If they attempt to set user ownership of an unowned entity to any user other than themself, an error is thrown.
- If they attempt to set group ownership of the entity to any group that isn't their primary group or one of their secondary groups, an error is thrown.

These checks are more of a last resort, since if you trip them, you probably have some sort of security vulnerability in your code. Users should not be able to cause changes to an entity that would trip these checks.

## Gatekeeper and Abilities

Other than the system, Tilmeld, and UID abilities, you are free to name your abilities whatever you want, but it is **highly advised** to use some sort of unique prefix for your abilities that won't cause collisions in the future. For example, if you're building an app named "Kangroo", you should probably name all of your abilities with a "kangroo/" prefix.

Tilmeld's `gatekeeper` method uses a cache of abilities that is calculated when the session is filled, so if you modify the current user by adding/removing groups or abilities, the gatekeeper cache may become outdated for the rest of the session (generally the lifetime of one HTTP request).
