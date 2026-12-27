<section>
  <h2 style="margin-top: 0;">Tilmeld Introduction</h2>

  <p>
    Welcome to Tilmeld. This program handles users and groups. It can be a
    little tricky to set up, so read through this introduction carefully. You
    can familiarize yourself with the search box's syntax <a
      href="https://nymph.io/packages/query-parser/"
      target="_blank"
      rel="noreferrer noopener"
    >
      here
    </a>.
  </p>

  <h3>How It Works</h3>

  <p>
    Tilmeld uses Nymph entities to store users and groups. It allows users to
    register and log in using the Nymph API endpoint.
  </p>

  <h3>Users</h3>

  <p>
    User accounts can be created either in this setup app or by registering
    through the <code>$register</code> functions in both the client side and
    server-side entities. The first user account registered in Tilmeld will be
    granted admin priveleges with the <code>system/admin</code> ability.
  </p>

  <p>
    If you create a user account through this setup app, any callbacks assigned
    to user registration will not be run, so you may want to avoid that.
  </p>

  <p>
    Every entity has a user owner, a group owner, access control levels, and
    access control lists. The access control levels determine what the user
    owner can do, what the group owner can do, and what anyone else can do with
    the entity. The access control lists can be used to give permissions to
    other users and groups outside of the user and group owner.
  </p>

  <h3>Primary Groups</h3>

  <p>
    Users can have only one primary group. It becomes the group owner of any
    entities they create. By default, Tilmeld will create a new primary group
    for every user.
  </p>

  <h3>Secondary Groups</h3>

  <p>
    Secondary groups are used to grant users additional abilities or give access
    to entities they don't own.
  </p>

  <h3>Access Controls</h3>

  <p>
    Tilmeld filters all calls to Nymph to allow users to only see and modify the
    entities they have access to. When a user creates an entity, their user
    becomes the <code>user</code> property of that entity, and their primary
    group becomes the <code>group</code> property. By default, entites will allow
    read/write/delete access to their user, read access to their group, and no access
    to other users.
  </p>

  <p>
    In addition to the <code>user</code> and <code>group</code> properties,
    there are also <code>acFull</code>, <code>acWrite</code>, and
    <code>acRead</code> properties on entities that can grant other users and groups
    permission to the entity. (These are the access control lists mentioned above.)
  </p>

  <h3>Abilities</h3>

  <p>
    Abilities are a flexible way to manage broader-level permissions. Abilities
    can be granted to users and/or their groups. When you call
    <code>$gatekeeper</code>, it will check for the given ability. You can use
    this to gate basically anything. Tilmeld itself uses it to gate who can
    administer the system, modify other users, manage domains, and create UIDs.
  </p>

  <h3>Generated Primary Groups</h3>

  <p>
    Tilmeld, by default, is configured to generate a primary group for every new
    user with the same groupname as their username and the same name. When the
    user is changed, that information is propagated to the group.
  </p>

  <h3>LDAP Authentication</h3>

  <p>
    LDAP authentication is a two step process. First, Nymph will bind to the
    server with the service account to look up the user, then Nymph will rebind
    to the server as the user to validate their credentials.
  </p>

  <p>
    Local users will take precendence over LDAP users, so if a new LDAP user
    tries to log in, and their username is already taken by a local user, they
    will not be able to log in.
  </p>

  <p>
    LDAP users are synchronized with the server every time they log in. If you
    need to force a synchronization, you can expire the user's auth tokens to
    force them to log in again, which will synchronize their account.
  </p>

  <p>
    Two factor authentication is managed by Nymph. LDAP users can configure two
    factor authentication for their account, but that will only be enforced by
    Nymph; it does not get synchronized with the LDAP server.
  </p>

  <p>
    LDAP users' groups cannot be managed locally. Their primary group exists
    locally, but all of their secondary groups only come from the group mapping.
    Remember that a user must log in again to synchronize their group membership
    after it is changed on the LDAP server.
  </p>

  <p style="font-style: italic;">
    Keep in mind, this front end app does not know whether the server has
    enabled LDAP support, so it will show a section for LDAP sources, even if
    support is disabled.
  </p>
</section>

<script lang="ts">
  let {}: {} = $props();
</script>
