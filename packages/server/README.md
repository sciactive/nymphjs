<div align="center"><img src="https://nymph.io/images/logo.png" width="400" height="400" alt="Nymph.js" /></div>

# HTTP API Server

Application Data and Access Framework - https://nymph.io/

The API server lets you configure an endpoint for the Nymph.js Client to query and push data to. The server provides this endpoint as an Express middleware, which can be used in a new or existing Express (or compatible) server.

## Installation

```sh
npm install --save @nymphjs/server
```

## Usage

You need to install Express, Nymph, and a Nymph driver, then you can use the API server with an optional path. For this example, I'll use the SQLite3 driver with an in-memory database.

```ts
import express from 'express';
import { Nymph } from '@nymphjs/nymph';
import { SQLite3Driver } from '@nymphjs/driver-sqlite3';
import createServer from '@nymphjs/server';

// Import all the entities you will be using on the server.
import { MyEntity as MyEntityClass } from './entities/MyEntity.js';

// Configure Nymph.
const nymph = new Nymph(
  {},
  new SQLite3Driver({
    filename: ':memory:',
  }),
);
const MyEntity = nymph.addEntityClass(MyEntityClass);

// Create your Express app.
const app = express();

// Create and use the API server (with an optional path).
app.use('/nymph', createServer(nymph));

// Do anything else you need to do...

// Start your server.
app.listen(80);
```

You will need to import any entities you use on the server, so they are available to Nymph.

Now you can configure your **client**, using your server's address (and the optional path, if set).

```ts
import { Nymph } from '@nymphjs/client';

import { MyEntity as MyEntityClass } from './entities/MyEntityClient.js';

const nymph = new Nymph({
  // You should configure your Express server to
  // use HTTPS, but you don't have to.
  apiUrl: 'https://mydomain.tld/nymph',
});
const MyEntity = nymph.addEntityClass(MyEntityClass);
```

Learn how to protect your server, check out the user guide:

https://nymph.io/user-guide/client-server-security/

The API server will authenticate for you using the Tilmeld auth cookie and XSRF token, but if you need to, you can authenticate in some other way (like OAuth2), and place the user in `response.locals.user`.

```ts
import express from 'express';
import { Nymph } from '@nymphjs/nymph';
import { SQLite3Driver } from '@nymphjs/driver-sqlite3';
import { Tilmeld } from '@nymphjs/tilmeld';
import createServer from '@nymphjs/server';
import setup from '@nymphjs/tilmeld-setup';

// Import all the entities you will be using on the server.
import { MyEntity as MyEntityClass } from './entities/MyEntity.js';

// Consfigure Tilmeld.
const tilmeld = new Tilmeld({
  appName: 'My Awesome App',
  appUrl: 'https://mydomain.tld',
  setupPath: '/user',
});

// Configure Nymph.
const nymph = new Nymph(
  {},
  new SQLite3Driver({
    filename: ':memory:',
  }),
  tilmeld,
);
const MyEntity = nymph.addEntityClass(MyEntityClass);

// Create your Express app.
const app = express();

// Authenticate the user manually.
app.use('/nymph', async (request, response, next) => {
  const { User } = tilmeld;

  try {
    // Somehow authenticate the user...
    const user = await User.factoryUsername(username);

    if (user.guid != null && user.enabled) {
      response.locals.user = user;
    }

    next();
  } catch (e: any) {
    response.status(500);
    response.send('Internal server error.');
  }
});

// Create and use the API server (with an optional path).
app.use('/nymph', createServer(nymph));

// Create Tilmeld setup app.
app.user(
  '/user',
  setup(
    {
      apiUrl: 'https://mydomain.tld/nymph',
    },
    nymph,
  ),
);

// Do anything else you need to do...

// Start your server.
app.listen(80);
```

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
