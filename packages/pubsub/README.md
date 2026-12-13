<div align="center"><img src="https://nymph.io/images/logo.png" width="400" height="400" alt="Nymph.js" /></div>

# PubSub Server

Application Data and Access Framework - https://nymph.io/

The PubSub server provides a WebSocket server that allows Nymph to publish changes and the Nymph.js Client to subscribe to those changes. You can subscribe to individual entities, entity queries, or UIDs.

## Installation

```sh
npm install --save @nymphjs/pubsub
```

## Usage

### Init Publisher on Nymph

Any Nymph instance will only publish changes if you initialize the PubSub publisher before Nymph is used! This step is **absolutely required** to have a working PubSub system.

Do this on your API server, your cron service, your management scripts, etc. Anywhere where you use Nymph to make changes.

```ts
import { SQLite3Driver } from '@nymphjs/driver-sqlite3';
import { Nymph } from '@nymphjs/nymph';
import { PubSub } from '@nymphjs/pubsub';

const pubSubConfig = {
  publishKey: 'shhhhh',
  entries: ['ws://yourpubsubserver.tld:8080/'], // This should be set to your PubSub server URL(s).
};

const nymph = new Nymph(
  {},
  new SQLite3Driver({
    filename: ':memory:', // Put the correct driver/config here.
  }),
);

// Initialize the pubisher! This is what makes Nymph tell PubSub what has
// changed.
PubSub.initPublisher(pubSubConfig, nymph);
```

Learn how to subscribe to queries and entities, check out the user guide:

https://nymph.io/user-guide/subscribing-to-queries/

### Default Use: Plain HTTP

Now, on your PubSub server, you can use the createServer function to create a new PubSub server. If you want, this can be done on the same server you use as an API server, with a different port.

```ts
import { SQLite3Driver } from '@nymphjs/driver-sqlite3';
import { Nymph } from '@nymphjs/nymph';
import createServer, { PubSub } from '@nymphjs/pubsub';

const pubSubConfig = {
  publishKey: 'shhhhh',
  originIsAllowed: (origin) => {
    // Your logic to determine allowed origins goes here.
    return true;
  },
  entries: ['ws://yourpubsubserver.tld:8080/'],
};

const nymph = new Nymph(
  {},
  new SQLite3Driver({
    filename: ':memory:', // Put the correct driver/config here.
  }),
);
// Don't forget to do this; even here!
PubSub.initPublisher(pubSubConfig, nymph);

const pubsub = createServer(8080, pubSubConfig, nymph);
```

### Advanced Use: HTTPS, Etc

If you need to provide custom handling in your server (like TLS), you can use the PubSub class directly and provide it a WebSocket server instance.

```ts
import http from 'node:http';
import { WebSocketServer } from 'ws';
import { SQLite3Driver } from '@nymphjs/driver-sqlite3';
import { Nymph } from '@nymphjs/nymph';
import { PubSub } from '@nymphjs/pubsub';

const pubSubConfig = {
  publishKey: 'shhhhh',
  originIsAllowed: (origin) => {
    // Your logic to determine allowed origins goes here.
    return true;
  },
  entries: ['ws://yourpubsubserver.tld:8080/'],
};

// Set up Nymph.
const nymph = new Nymph(
  {},
  new SQLite3Driver({
    filename: ':memory:', // Put the correct driver/config here.
  }),
);
// Don't forget to do this; even here!
PubSub.initPublisher(pubSubConfig, nymph);

// Set up the PubSub server.
const port = 8080;
const server = http.createServer((_request, response) => {
  response.writeHead(404);
  response.end();
});
const listener = server.listen(port, () => {
  console.log(
    new Date().toISOString(),
    `Nymph-PubSub server started listening on port ${port}.`,
  );
});
const wsServer = new WebSocketServer({ server: listener });

const pubsub = new PubSub(pubSubConfig, nymph, wsServer);
```

### Advanced Use: Existing Server

You can mount PubSub to a specific path of an existing server by listening for the "upgrade" event. If you do this, **make sure not to cluster the server**, since PubSub is a stateful application.

```ts
import { WebSocketServer } from 'ws';
import { SQLite3Driver } from '@nymphjs/driver-sqlite3';
import { Nymph } from '@nymphjs/nymph';
import { PubSub } from '@nymphjs/pubsub';

const pubSubConfig = {
  publishKey: 'shhhhh',
  originIsAllowed: (origin) => {
    // Your logic to determine allowed origins goes here.
    return true;
  },
  entries: ['ws://yourappserver.tld/pubsub'],
};

// Set up Nymph.
const nymph = new Nymph(
  {},
  new SQLite3Driver({
    filename: ':memory:', // Put the correct driver/config here.
  }),
);
// Don't forget to do this; even here!
PubSub.initPublisher(pubSubConfig, nymph);

//
// ... define your app's `server`, mount endpoints, etc ...
//

const wsServer = new WebSocketServer({ noServer: true });
const pubsub = new PubSub(pubSubConfig, nymph, wsServer);

server.on('upgrade', async (request, socket, head) => {
  const { pathname } = new URL(request.url, 'wss://base.url');
  if (pathname === '/pubsub') {
    wsServer.handleUpgrade(request, socket, head, (ws) => {
      wsServer.emit('connection', ws, request);
    });
  }
});
```

## Options

See the [config declaration file](src/conf/index.ts).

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
