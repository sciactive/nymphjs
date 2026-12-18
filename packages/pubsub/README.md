<div align="center"><img src="https://nymph.io/images/logo.png" width="400" alt="Nymph.js" /></div>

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

  // For an entries/relays network:
  entries: ['ws://yourpubsubserver.tld:8080/'], // This should be set to your PubSub server URL(s).
  relays: [], // This should be set to any additional servers that aren't published to directly.

  // For a Redis backed network:
  redisUrl: 'redis://yourredisserver.tld', // The address of your Redis server.
  redisUsername: null, // A username, if required, for your Redis server.
  redisPassword: null, // A password, if required, for your Redis server.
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

### Entries/Relays Network

Using an entries/relays network means PubSub can act on its own without any backing services, but it needs to know how your network is laid out if you have more than one PubSub server.

An "entry" is a PubSub server that Nymph will publish to. A "relay" is a PubSub server that entries will relay pubslishes to. All PubSub servers, both "entries" and "relays", allow clients to connect and receive updates.

What this means:

- If you have one PubSub server, it goes into `entries` and `relays` remains empty.
- If you have up to maybe a half dozen PubSub servers, each one goes into `entries` and `relays` remains empty.
- If you have more PubSub servers, choose one to go into `entries`, and on that server, the rest go into `relays`, on all of the other servers, `relays` remains empty.

This is an incredibly simple mechanism, so it's fine for services with up to a handful of PubSub servers that are always on. If you plan to scale beyond a few dozen PubSub servers or use automatic scaling though, you should use a Redis backed system.

### Redis Backed Network

You can back your PubSub server network with Redis. If you use this option, you should leave both `entries` and `relays` empty. PubSub publishers instead will use your Redis server to deliver any messages to the appropriate PubSub servers.

This has four huge advantages over an entries/relays network:

- You can cluster a PubSub server that uses Redis (like with PM2).

  Clustering a PubSub server with the entries/relays model would result in only one process actually receiving publishes. All of the other processes in the cluster would be blissfully unaware of any publish that came in, and clients wouldn't receive updates. With a Redis backed system, every process subscribes on the Redis server, so they each will receive the appropriate publishes.

- You can scale this much larger than an entries/relays network.

  An entries/relays setup can probably only scale to a few dozen hosts before your network traffic will start to get congested. A Redis backed setup should be able to scale to hundreds of PubSub servers.

- PubSub servers can be added and removed without affecting the network.

  Since Redis backed PubSub servers only need to talk to the Redis server, they can come and go without any other PubSub server or Nymph instance needing to know about them.

- PubSub servers only listen for entities and UIDs they have subscribed.

  In an entry/relay system, every server hears about every publish, regardless of what their clients are subscribed to, or if they even have any clients. As you can imagine, this causes network traffic to increase expontentially as the network grows. In a Redis backed system, PubSub servers only subscribe to an etype or UID when a client of theirs subscribes to it.

**Important:** DO NOT open your Redis server to the internet. If something has access to your Redis server, it can see all entity publishes, including user accounts. Keep your Redis server accessible only to your private network.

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

You can mount PubSub to a specific path of an existing server by listening for the "upgrade" event. If you do this, **make sure to either not cluster the server or use a Redis backed network**, since PubSub is a stateful application.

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
  redisUrl: 'redis://yourredisserver.tld',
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
