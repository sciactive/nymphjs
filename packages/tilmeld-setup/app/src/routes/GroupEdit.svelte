{#if $clientConfig == null || $user == null || loading}
  <section>
    <div style="display: flex; justify-content: center; align-items: center;">
      <CircularProgress style="height: 45px; width: 45px;" indeterminate />
    </div>
  </section>
{:else}
  <div style="display: flex; align-items: center; padding: 12px;">
    <IconButton title="Back" onclick={() => pop()}>
      <Icon tag="svg" viewBox="0 0 24 24">
        <path fill="currentColor" d={mdiArrowLeft} />
      </Icon>
    </IconButton>
    <h2 style="margin: 0px 12px 0px;" class="mdc-typography--headline5">
      Editing {$entity.guid ? ($entity.name ?? $entity.groupname) : 'New Group'}
    </h2>
  </div>

  {#if $entity.user}
    {#await $entity.user.$wake() then _user}
      <div style="padding: 12px;" class="mdc-typography--subtitle1">
        Generated primary group for <a
          href="/users/edit/{encodeURIComponent($entity.user.guid || '')}"
          use:link
        >
          {$clientConfig.userFields.includes('name')
            ? $entity.user.name + ' (' + $entity.user.username + ')'
            : $entity.user.username}
        </a>
      </div>
    {/await}
  {/if}

  <TabBar
    tabs={['General', 'Parent', 'Children', 'Abilities', 'Users']}
    bind:active={activeTab}
  >
    {#snippet tab(tab: string)}
      <Tab {tab}>
        <Label>{tab}</Label>
      </Tab>
    {/snippet}
  </TabBar>

  <section>
    {#if activeTab === 'General'}
      <LayoutGrid style="padding: 0;">
        {#if $entity.user != null}
          <LayoutCell span={12}>
            Some of these fields are not editable, since this group inherits the
            values from its user.
          </LayoutCell>
        {/if}
        <LayoutCell span={4}>
          <div class="mdc-typography--headline6">GUID</div>
          <code>{$entity.guid}</code>
        </LayoutCell>
        <LayoutCell span={4}>
          <FormField>
            <Checkbox bind:checked={$entity.enabled} />
            {#snippet label()}
              Enabled (Able to give abilities)
            {/snippet}
          </FormField>
        </LayoutCell>
        <LayoutCell span={4} style="text-align: end;">
          <a href="https://en.gravatar.com/" target="_blank" rel="noreferrer">
            <img src={avatar} alt="Avatar" title="Avatar by Gravatar" />
          </a>
        </LayoutCell>
        {#if !$clientConfig.emailUsernames}
          <LayoutCell
            span={$clientConfig.userFields.includes('email') ? 6 : 12}
          >
            <Textfield
              bind:value={$entity.groupname}
              input$emptyValueUndefined
              label="Groupname"
              type="text"
              style="width: 100%;"
              helperLine$style="width: 100%;"
              invalid={groupnameVerified === false}
              input$autocomplete="off"
              input$autocapitalize="off"
              input$spellcheck="false"
              disabled={$entity.user != null}
            >
              {#snippet helper()}
                <HelperText persistent>
                  {groupnameVerifiedMessage ?? ''}
                </HelperText>
              {/snippet}
            </Textfield>
          </LayoutCell>
        {/if}
        {#if $clientConfig.userFields.includes('email')}
          <LayoutCell span={$clientConfig.emailUsernames ? 12 : 6}>
            <Textfield
              bind:value={$entity.email}
              input$emptyValueUndefined
              label="Email"
              type="email"
              style="width: 100%;"
              helperLine$style="width: 100%;"
              invalid={emailVerified === false}
              input$autocomplete="off"
              input$autocapitalize="off"
              input$spellcheck="false"
              disabled={$entity.user != null}
            >
              {#snippet helper()}
                <HelperText persistent>
                  {emailVerifiedMessage ?? ''}
                </HelperText>
              {/snippet}
            </Textfield>
          </LayoutCell>
        {/if}
        {#if $clientConfig.userFields.includes('name')}
          <LayoutCell span={12}>
            <Textfield
              bind:value={$entity.name}
              input$emptyValueUndefined
              label="Display Name"
              type="text"
              style="width: 100%;"
              input$autocomplete="off"
              disabled={$entity.user != null}
            />
          </LayoutCell>
        {/if}
        <LayoutCell span={$clientConfig.userFields.includes('phone') ? 8 : 12}>
          <Textfield
            bind:value={$entity.avatar}
            input$emptyValueUndefined
            label="Avatar"
            type="text"
            style="width: 100%;"
            input$autocomplete="off"
            disabled={$entity.user != null}
          />
        </LayoutCell>
        {#if $clientConfig.userFields.includes('phone')}
          <LayoutCell span={4}>
            <Textfield
              bind:value={$entity.phone}
              input$emptyValueUndefined
              label="Phone"
              type="tel"
              style="width: 100%;"
              input$autocomplete="off"
              disabled={$entity.user != null}
            />
          </LayoutCell>
        {/if}
        <LayoutCell span={12}>
          <FormField>
            <Checkbox
              checked={$entity.defaultPrimary ?? null}
              indeterminate={$entity.defaultPrimary == null}
              onchange={(event: Event & { target: any }) =>
                ($entity.defaultPrimary = !!event.target?.checked)}
            />
            {#snippet label()}
              Default primary group for newly registered users. <small
                class="form-text text-muted"
              >
                Setting this will unset any current default primary group.
              </small>
            {/snippet}
          </FormField>
        </LayoutCell>
        <LayoutCell span={12}>
          <FormField>
            <Checkbox
              checked={$entity.defaultSecondary ?? null}
              indeterminate={$entity.defaultSecondary == null}
              onchange={(event: Event & { target: any }) =>
                ($entity.defaultSecondary = !!event.target?.checked)}
            />
            {#snippet label()}
              Default secondary group for newly registered{$clientConfig?.userFields.includes(
                'email',
              ) &&
              $clientConfig.verifyEmail &&
              $clientConfig.unverifiedAccess
                ? ', verified'
                : ''} users.
            {/snippet}
          </FormField>
        </LayoutCell>
        {#if $clientConfig.userFields.includes('email') && $clientConfig.verifyEmail && $clientConfig.unverifiedAccess}
          <LayoutCell span={12}>
            <FormField>
              <Checkbox
                checked={$entity.unverifiedSecondary ?? null}
                indeterminate={$entity.unverifiedSecondary == null}
                onchange={(event: Event & { target: any }) =>
                  ($entity.unverifiedSecondary = !!event.target?.checked)}
              />
              {#snippet label()}
                Default secondary group for newly registered, unverified users.
              {/snippet}
            </FormField>
          </LayoutCell>
        {/if}
      </LayoutGrid>
    {/if}

    {#if activeTab === 'Parent'}
      <h5 style="margin-top: 0;">Parent</h5>

      <Paper
        style="display: flex; justify-content: space-between; align-items: center;"
      >
        {#if !$entity.parent}
          No parent
        {:else}
          <a
            href="/groups/edit/{encodeURIComponent($entity.parent.guid || '')}"
            use:link
          >
            {$clientConfig.userFields.includes('name')
              ? $entity.parent.name + ' (' + $entity.parent.groupname + ')'
              : $entity.parent.groupname}
          </a>

          <IconButton
            onclick={() => {
              delete $entity.parent;
              $entity = $entity;
            }}
          >
            <Icon tag="svg" viewBox="0 0 24 24">
              <path fill="currentColor" d={mdiMinus} />
            </Icon>
          </IconButton>
        {/if}
      </Paper>

      <h6>Change Parent</h6>

      <div class="solo-search-container solo-container">
        <Paper class="solo-paper" elevation={1}>
          <Icon class="solo-icon" tag="svg" viewBox="0 0 24 24">
            <path fill="currentColor" d={mdiMagnify} />
          </Icon>
          <Input
            bind:value={parentSearch}
            onkeydown={parentSearchKeyDown}
            placeholder="Parent Search"
            class="solo-input"
          />
        </Paper>
        <IconButton
          onclick={searchParents}
          disabled={parentSearch === ''}
          class="solo-fab"
          title="Search"
        >
          <Icon tag="svg" viewBox="0 0 24 24">
            <path fill="currentColor" d={mdiArrowRight} />
          </Icon>
        </IconButton>
      </div>

      {#if parentsSearching}
        <div
          style="display: flex; justify-content: center; align-items: center;"
        >
          <CircularProgress style="height: 32px; width: 32px;" indeterminate />
        </div>
      {:else if parents != null}
        <DataTable table$aria-label="Parent list" style="width: 100%;">
          <Head>
            <Row>
              {#if !$clientConfig.emailUsernames}
                <Cell>Groupname</Cell>
              {/if}
              {#if $clientConfig.userFields.includes('name')}
                <Cell>Name</Cell>
              {/if}
              {#if $clientConfig.userFields.includes('email')}
                <Cell>Email</Cell>
              {/if}
              <Cell>Enabled</Cell>
            </Row>
          </Head>
          <Body>
            <!-- Purposefully not making these links. -->
            {#each parents as curEntity (curEntity.guid)}
              <Row
                onclick={() => ($entity.parent = curEntity)}
                style="cursor: pointer;"
              >
                {#if !$clientConfig.emailUsernames}
                  <Cell>{curEntity.groupname}</Cell>
                {/if}
                {#if $clientConfig.userFields.includes('name')}
                  <Cell>{curEntity.name}</Cell>
                {/if}
                {#if $clientConfig.userFields.includes('email')}
                  <Cell>{curEntity.email}</Cell>
                {/if}
                <Cell>{curEntity.enabled ? 'Yes' : 'No'}</Cell>
              </Row>
            {/each}
          </Body>
        </DataTable>
      {/if}
    {/if}

    {#if activeTab === 'Children'}
      <h5 style="margin-top: 0;">Children</h5>

      <DataTable
        sortable
        bind:sort={childrenSort}
        bind:sortDirection={childrenSortDirection}
        onSMUIDataTableSorted={handleChildrenSort}
        table$aria-label="Children list"
        style="width: 100%;"
      >
        <Head>
          <Row>
            {#if !$clientConfig.emailUsernames}
              <Cell columnId="child-groupname">
                <Label>Groupname</Label>
                <IconButton>
                  <Icon class="material-icons">arrow_upward</Icon>
                </IconButton>
              </Cell>
            {/if}
            {#if $clientConfig.userFields.includes('name')}
              <Cell columnId="child-name">
                <Label>Name</Label>
                <IconButton>
                  <Icon class="material-icons">arrow_upward</Icon>
                </IconButton>
              </Cell>
            {/if}
            {#if $clientConfig.userFields.includes('email')}
              <Cell columnId="child-email" sortable={false}>
                <Label>Email</Label>
              </Cell>
            {/if}
            <Cell columnId="child-enabled">
              <Label>Enabled</Label>
              <IconButton>
                <Icon class="material-icons">arrow_upward</Icon>
              </IconButton>
            </Cell>
          </Row>
        </Head>
        <Body>
          {#each $children as group (group.guid)}
            <Row>
              {#if !$clientConfig.emailUsernames}
                <Cell>
                  <a
                    href="/groups/edit/{encodeURIComponent(group.guid || '')}"
                    use:link
                  >
                    {group.groupname}
                  </a>
                </Cell>
              {/if}
              {#if $clientConfig.userFields.includes('name')}
                <Cell>
                  <a
                    href="/groups/edit/{encodeURIComponent(group.guid || '')}"
                    use:link
                  >
                    {group.name}
                  </a>
                </Cell>
              {/if}
              {#if $clientConfig.userFields.includes('email')}
                <Cell>
                  <a
                    href="/groups/edit/{encodeURIComponent(group.guid || '')}"
                    use:link
                  >
                    {group.email}
                  </a>
                </Cell>
              {/if}
              <Cell>{group.enabled ? 'Yes' : 'No'}</Cell>
            </Row>
          {:else}
            {null}
          {/each}
        </Body>

        {#snippet progress()}
          <LinearProgress
            indeterminate
            closed={childrenLoaded}
            aria-label="Data is being loaded..."
          />
        {/snippet}

        {#snippet paginate()}
          <Pagination>
            {#snippet rowsPerPage()}
              <Label>Rows Per Page</Label>
              <Select variant="outlined" bind:value={childrenPerPage} noLabel>
                <Option value={10}>10</Option>
                <Option value={25}>25</Option>
                <Option value={100}>100</Option>
              </Select>
            {/snippet}
            {#snippet total()}
              {childrenStart + 1}-{childrenEnd} of {childrenLength}
            {/snippet}

            <IconButton
              action="first-page"
              title="First page"
              onclick={() => (childrenCurrentPage = 0)}
              disabled={childrenCurrentPage === 0}
            >
              <Icon class="material-icons">first_page</Icon>
            </IconButton>
            <IconButton
              action="prev-page"
              title="Prev page"
              onclick={() => childrenCurrentPage--}
              disabled={childrenCurrentPage === 0}
            >
              <Icon class="material-icons">chevron_left</Icon>
            </IconButton>
            <IconButton
              action="next-page"
              title="Next page"
              onclick={() => childrenCurrentPage++}
              disabled={childrenCurrentPage === childrenLastPage}
            >
              <Icon class="material-icons">chevron_right</Icon>
            </IconButton>
            <IconButton
              action="last-page"
              title="Last page"
              onclick={() => (childrenCurrentPage = childrenLastPage)}
              disabled={childrenCurrentPage === childrenLastPage}
            >
              <Icon class="material-icons">last_page</Icon>
            </IconButton>
          </Pagination>
        {/snippet}
      </DataTable>
    {/if}

    {#if activeTab === 'Abilities'}
      <h5 style="margin-top: 0;">Abilities</h5>

      <List nonInteractive>
        {#each $entity.abilities || [] as ability, index (ability)}
          <Item>
            <Text>
              {ability}
            </Text>
            <Meta>
              <IconButton
                onclick={() => {
                  $entity.abilities?.splice(index, 1);
                  $entity = $entity;
                }}
              >
                <Icon tag="svg" viewBox="0 0 24 24">
                  <path fill="currentColor" d={mdiMinus} />
                </Icon>
              </IconButton>
            </Meta>
          </Item>
        {:else}
          <Item>
            <Text>No abilities</Text>
          </Item>
        {/each}
      </List>

      <h6>Add Ability</h6>

      <div style="display: flex; align-items: center; flex-wrap: wrap;">
        <Textfield
          bind:value={ability}
          label="Ability"
          type="text"
          style="width: 250px; max-width: 100%;"
          onkeydown={abilityKeyDown}
        />
        <IconButton onclick={addAbility}>
          <Icon tag="svg" viewBox="0 0 24 24">
            <path fill="currentColor" d={mdiPlus} />
          </Icon>
        </IconButton>
      </div>
    {/if}

    {#if activeTab === 'Users'}
      <h5 style="margin-top: 0;">Users</h5>

      <DataTable
        sortable
        bind:sort={usersSort}
        bind:sortDirection={usersSortDirection}
        onSMUIDataTableSorted={handleUsersSort}
        table$aria-label="User list"
        style="width: 100%;"
      >
        <Head>
          <Row>
            {#if !$clientConfig.emailUsernames}
              <Cell columnId="user-username">
                <Label>Username</Label>
                <IconButton>
                  <Icon class="material-icons">arrow_upward</Icon>
                </IconButton>
              </Cell>
            {/if}
            {#if $clientConfig.userFields.includes('name')}
              <Cell columnId="user-name">
                <Label>Name</Label>
                <IconButton>
                  <Icon class="material-icons">arrow_upward</Icon>
                </IconButton>
              </Cell>
            {/if}
            {#if $clientConfig.userFields.includes('email')}
              <Cell columnId="user-email" sortable={false}>
                <Label>Email</Label>
              </Cell>
            {/if}
            <Cell columnId="user-enabled">
              <Label>Enabled</Label>
              <IconButton>
                <Icon class="material-icons">arrow_upward</Icon>
              </IconButton>
            </Cell>
            <Cell columnId="user-primary" sortable={false}>
              <Label>Primary</Label>
            </Cell>
          </Row>
        </Head>
        <Body>
          {#each $users as user (user.guid)}
            <Row>
              {#if !$clientConfig.emailUsernames}
                <Cell>
                  <a
                    href="/users/edit/{encodeURIComponent(user.guid || '')}"
                    use:link
                  >
                    {user.username}
                  </a>
                </Cell>
              {/if}
              {#if $clientConfig.userFields.includes('name')}
                <Cell>
                  <a
                    href="/users/edit/{encodeURIComponent(user.guid || '')}"
                    use:link
                  >
                    {user.name}
                  </a>
                </Cell>
              {/if}
              {#if $clientConfig.userFields.includes('email')}
                <Cell>
                  <a
                    href="/users/edit/{encodeURIComponent(user.guid || '')}"
                    use:link
                  >
                    {user.email}
                  </a>
                </Cell>
              {/if}
              <Cell>{user.enabled ? 'Yes' : 'No'}</Cell>
              <Cell>{$entity.$is(user.group) ? 'Yes' : 'No'}</Cell>
            </Row>
          {:else}
            {null}
          {/each}
        </Body>

        {#snippet progress()}
          <LinearProgress
            indeterminate
            closed={usersLoaded}
            aria-label="Data is being loaded..."
          />
        {/snippet}

        {#snippet paginate()}
          <Pagination>
            {#snippet rowsPerPage()}
              <Label>Rows Per Page</Label>
              <Select variant="outlined" bind:value={usersPerPage} noLabel>
                <Option value={10}>10</Option>
                <Option value={25}>25</Option>
                <Option value={100}>100</Option>
              </Select>
            {/snippet}
            {#snippet total()}
              {usersStart + 1}-{usersEnd} of {usersLength}
            {/snippet}

            <IconButton
              action="first-page"
              title="First page"
              onclick={() => (usersCurrentPage = 0)}
              disabled={usersCurrentPage === 0}
            >
              <Icon class="material-icons">first_page</Icon>
            </IconButton>
            <IconButton
              action="prev-page"
              title="Prev page"
              onclick={() => usersCurrentPage--}
              disabled={usersCurrentPage === 0}
            >
              <Icon class="material-icons">chevron_left</Icon>
            </IconButton>
            <IconButton
              action="next-page"
              title="Next page"
              onclick={() => usersCurrentPage++}
              disabled={usersCurrentPage === usersLastPage}
            >
              <Icon class="material-icons">chevron_right</Icon>
            </IconButton>
            <IconButton
              action="last-page"
              title="Last page"
              onclick={() => (usersCurrentPage = usersLastPage)}
              disabled={usersCurrentPage === usersLastPage}
            >
              <Icon class="material-icons">last_page</Icon>
            </IconButton>
          </Pagination>
        {/snippet}
      </DataTable>
    {/if}

    <div
      style="margin-top: 36px; display: flex; flex-direction: row; flex-wrap: wrap; gap: 1em;"
    >
      <Button variant="raised" onclick={saveEntity} disabled={saving}>
        <Label>Save Group</Label>
      </Button>
      {#if $entity.guid}
        <Button onclick={deleteEntity} disabled={saving}>
          <Label>Delete</Label>
        </Button>
      {/if}
    </div>
  </section>
{/if}

<script lang="ts">
  import type { Writable } from 'svelte/store';
  import { writable } from 'svelte/store';
  import { onMount, getContext } from 'svelte';
  import { link, pop, replace } from 'svelte-spa-router';
  import { ClientError } from '@nymphjs/client';
  import type {
    AdminGroupData,
    ClientConfig,
    CurrentUserData,
  } from '@nymphjs/tilmeld-client';
  import type {
    Group as GroupClass,
    User as UserClass,
    AdminUserData,
  } from '@nymphjs/tilmeld-client';
  import queryParser from '@nymphjs/query-parser';
  import {
    mdiArrowLeft,
    mdiArrowRight,
    mdiMagnify,
    mdiMinus,
    mdiPlus,
  } from '@mdi/js';
  import CircularProgress from '@smui/circular-progress';
  import Tab from '@smui/tab';
  import TabBar from '@smui/tab-bar';
  import LayoutGrid, { Cell as LayoutCell } from '@smui/layout-grid';
  import FormField from '@smui/form-field';
  import Checkbox from '@smui/checkbox';
  import List, { Item, Text, Meta } from '@smui/list';
  import Paper from '@smui/paper';
  import DataTable, {
    Head,
    Body,
    Row,
    Cell,
    Pagination,
    SortValue,
  } from '@smui/data-table';
  import Select, { Option } from '@smui/select';
  import Textfield, { Input } from '@smui/textfield';
  import HelperText from '@smui/textfield/helper-text';
  import IconButton from '@smui/icon-button';
  import Button from '@smui/button';
  import LinearProgress from '@smui/linear-progress';
  import type Kitchen from '@smui/snackbar/kitchen';
  import { Icon, Label } from '@smui/common';

  import { nymph, Group, User } from '../nymph.js';

  let { params }: { params: { guid: string } } = $props();

  let entity: Writable<GroupClass & AdminGroupData> = $state(
    writable(Group.factorySync()),
  );
  let activeTab: 'General' | 'Parent' | 'Children' | 'Abilities' | 'Users' =
    $state('General');
  let parentSearch = $state('');
  let ability = $state('');
  let avatar = $state('https://secure.gravatar.com/avatar/?d=mm&s=40');
  let groupnameTimer: number | undefined = undefined;
  let groupnameVerified: boolean | undefined = $state();
  let groupnameVerifiedMessage: string | undefined = $state();
  let emailTimer: number | undefined = undefined;
  let emailVerified: boolean | undefined = $state();
  let emailVerifiedMessage: string | undefined = $state();
  let children: Writable<(GroupClass & AdminGroupData)[]> = $state(
    writable([]),
  );
  let childrenSort: `child-${keyof AdminGroupData}` = $state('child-groupname');
  let childrenSortDirection: Lowercase<SortValue> = $state('ascending');
  let childrenPerPage = $state(10);
  let childrenCurrentPage = $state(0);
  let childrenLength = $state(0);
  const childrenStart = $derived(childrenCurrentPage * childrenPerPage);
  const childrenEnd = $derived(
    Math.min(childrenStart + childrenPerPage, childrenLength),
  );
  const childrenLastPage = $derived(
    Math.max(Math.ceil(childrenLength / childrenPerPage) - 1, 0),
  );
  let childrenLoaded = $state(false);
  let users: Writable<(UserClass & AdminUserData)[]> = $state(writable([]));
  let usersSort: `user-${keyof AdminUserData}` = $state('user-username');
  let usersSortDirection: Lowercase<SortValue> = $state('ascending');
  let usersPerPage = $state(10);
  let usersCurrentPage = $state(0);
  let usersLength = $state(0);
  const usersStart = $derived(usersCurrentPage * usersPerPage);
  const usersEnd = $derived(Math.min(usersStart + usersPerPage, usersLength));
  const usersLastPage = $derived(
    Math.max(Math.ceil(usersLength / usersPerPage) - 1, 0),
  );
  let usersLoaded = $state(false);
  let saving = $state(false);
  let loading = $state(true);

  let kitchen = getContext<Promise<Kitchen>>('kitchen');

  const clientConfig =
    getContext<Writable<ClientConfig | undefined>>('clientConfigStore');
  const user =
    getContext<Writable<(UserClass & CurrentUserData) | null | undefined>>(
      'userStore',
    );

  let previousParamGuid: string | null = null;
  $effect(() => {
    if (params?.guid != previousParamGuid) {
      previousParamGuid = params?.guid;
      handleGuidParam();
    }
  });

  $effect(() => {
    if (usersCurrentPage >= 0 && usersPerPage >= 0) {
      fillUsers();
    }
  });

  $effect(() => {
    if (childrenCurrentPage >= 0 && childrenPerPage >= 0) {
      fillChildren();
    }
  });

  onMount(() => {
    const navigationCheck = (event: NavigateEvent) => {
      if (
        !$entity.$isDirty() ||
        !event.canIntercept ||
        event.downloadRequest ||
        event.formData ||
        confirm(
          'Are you sure you want to navigate away? You will lose your unsaved changes.',
        )
      ) {
        $entity.$clean();
        return;
      }

      event.preventDefault();
    };
    navigation.addEventListener('navigate', navigationCheck);
    return () => {
      navigation.removeEventListener('navigate', navigationCheck);
    };
  });

  async function handleGuidParam() {
    loading = true;
    try {
      $entity =
        params.guid === '+' || params.guid === ' ' || params.guid === '%20'
          ? await Group.factory()
          : await Group.factory(params.guid);
      oldGroupname = $entity.groupname;
      oldEmail = $entity.email;
      await readyEntity();
    } catch (e: any) {
      (await kitchen).push({
        label: e?.message ?? 'An error occurred.',
        props: {
          class: e instanceof ClientError ? 'warning' : 'error',
        },
      });
    }
    loading = false;
  }

  async function readyEntity() {
    await $entity.$wakeAll(1);

    avatar = await $entity.$getAvatar();
    $entity = $entity;

    await fillUsers();
    await fillChildren();
  }

  let parentsSearching = $state(false);
  let parents: (GroupClass & AdminGroupData)[] | undefined = $state();
  async function searchParents() {
    parentsSearching = true;
    if (parentSearch.trim() == '') {
      return;
    }
    try {
      const query = queryParser({
        query: parentSearch,
        entityClass: Group,
        defaultFields: ['groupname', 'name'],
        qrefMap: {
          User: {
            class: User,
            defaultFields: ['username', 'name'],
          },
          Group: {
            class: Group,
            defaultFields: ['groupname', 'name'],
          },
        },
      });
      parents = (await nymph.getEntities(...query)).filter((group) => {
        return !group.$is($entity) && !group.$is($entity.parent);
      });
    } catch (e: any) {
      (await kitchen).push({
        label: e?.message ?? 'An error occurred.',
        props: {
          class: e instanceof ClientError ? 'warning' : 'error',
        },
      });
    }
    parentsSearching = false;
  }
  function parentSearchKeyDown(event: CustomEvent | KeyboardEvent) {
    event = event as KeyboardEvent;
    if (event.key === 'Enter') searchParents();
  }

  let oldGroupname: string | undefined = undefined;
  $effect(() => {
    if ($entity && $entity.groupname !== oldGroupname) {
      if (groupnameTimer) {
        clearTimeout(groupnameTimer);
      }
      groupnameTimer = setTimeout(async () => {
        if ($entity.groupname === '') {
          groupnameVerified = undefined;
          groupnameVerifiedMessage = undefined;
          return;
        }
        try {
          const data = await $entity.$checkGroupname();
          groupnameVerified = data.result;
          groupnameVerifiedMessage = data.message;
        } catch (e: any) {
          groupnameVerified = false;
          groupnameVerifiedMessage = e?.message;
        }
      }, 400);
      oldGroupname = $entity.groupname;
    }
  });

  let oldEmail: string | undefined = undefined;
  $effect(() => {
    if ($entity && $entity.email !== oldEmail) {
      if (emailTimer) {
        clearTimeout(emailTimer);
      }
      emailTimer = setTimeout(async () => {
        if ($entity.email === '') {
          emailVerified = undefined;
          emailVerifiedMessage = undefined;
          return;
        }
        try {
          const data = await $entity.$checkEmail();
          emailVerified = data.result;
          emailVerifiedMessage = data.message;
        } catch (e: any) {
          emailVerified = false;
          emailVerifiedMessage = e?.message;
        }
      }, 400);
      oldEmail = $entity.email;
    }
  });

  async function addAbility() {
    if (ability === '') {
      return;
    }
    if (ability === 'system/admin') {
      (await kitchen).push({
        label: "Groups aren't allowed to be system admins.",
        props: {
          class: 'warning',
        },
      });
      return;
    }
    if (ability.startsWith('system/')) {
      (await kitchen).push({
        label: "Groups aren't allowed to have system abilities.",
        props: {
          class: 'warning',
        },
      });
      return;
    }
    if (ability === 'tilmeld/admin') {
      (await kitchen).push({
        label: "Groups aren't allowed to be Tilmeld admins.",
        props: {
          class: 'warning',
        },
      });
      return;
    }
    if (ability === 'tilmeld/switch') {
      (await kitchen).push({
        label: "Groups aren't allowed to have switch user ability.",
        props: {
          class: 'warning',
        },
      });
      return;
    }
    $entity.abilities?.push(ability);
    $entity = $entity;
    ability = '';
  }
  function abilityKeyDown(event: CustomEvent | KeyboardEvent) {
    event = event as KeyboardEvent;
    if (event.key === 'Enter') addAbility();
  }

  async function handleChildrenSort() {
    await fillChildren();
  }

  async function fillChildren() {
    childrenLoaded = false;
    try {
      if ($entity.guid == null) {
        $children = [];
        childrenLength = 0;
      } else {
        const result = await $entity.$getChildren(
          childrenPerPage,
          childrenPerPage * childrenCurrentPage,
          childrenSortDirection === 'descending',
          childrenSort.slice('child-'.length),
        );

        $children = result.entities;
        childrenLength = result.count;
      }
    } catch (e: any) {
      (await kitchen).push({
        label: e?.message ?? 'An error occurred.',
        props: {
          class: e instanceof ClientError ? 'warning' : 'error',
        },
      });
    }
    childrenLoaded = true;
  }

  async function handleUsersSort() {
    await fillUsers();
  }

  async function fillUsers() {
    usersLoaded = false;
    try {
      if ($entity.guid == null) {
        $users = [];
        usersLength = 0;
      } else {
        const result = await $entity.$getUsers(
          false,
          usersPerPage,
          usersPerPage * usersCurrentPage,
          usersSortDirection === 'descending',
          usersSort.slice('user-'.length),
        );

        $users = result.entities;
        usersLength = result.count;
      }
    } catch (e: any) {
      (await kitchen).push({
        label: e?.message ?? 'An error occurred.',
        props: {
          class: e instanceof ClientError ? 'warning' : 'error',
        },
      });
    }
    usersLoaded = true;
  }

  async function saveEntity() {
    saving = true;
    const newEntity = $entity.guid == null;
    try {
      await $entity.$save();
      await readyEntity();
      (await kitchen).push({
        label: 'Saved.',
        props: {
          class: 'success',
        },
      });
      if (newEntity) {
        replace(`/groups/edit/${encodeURIComponent($entity.guid || '')}`);
      }
    } catch (e: any) {
      console.log('error:', e);
      (await kitchen).push({
        label: e?.message ?? 'An error occurred.',
        props: {
          class: e instanceof ClientError ? 'warning' : 'error',
        },
      });
    }
    saving = false;
  }

  async function deleteEntity() {
    if (
      confirm(
        'Are you sure you want to delete this? All descendant groups will be deleted too, and users will be removed.',
      )
    ) {
      saving = true;
      try {
        await $entity.$delete();
        pop();
      } catch (e: any) {
        (await kitchen).push({
          label: e?.message ?? 'An error occurred.',
          props: {
            class: e instanceof ClientError ? 'warning' : 'error',
          },
        });
      }
      saving = false;
    }
  }
</script>
