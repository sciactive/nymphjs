import http from 'node:http';
import type { Nymph } from '@nymphjs/nymph';
import { WebSocketServer } from 'ws';

import { Config } from './conf/index.js';
import PubSub from './PubSub.js';

export default function createServer(
  port = 8080,
  config: Partial<Config> = {},
  nymph: Nymph,
) {
  const server = http.createServer((_request, response) => {
    response.writeHead(404);
    response.end();
  });

  const wsServer = new WebSocketServer({ noServer: true });

  const pubsub = new PubSub(config, nymph, wsServer);

  server.on('upgrade', async (request, socket, head) => {
    if (!pubsub.config.originIsAllowed(request.headers.origin)) {
      // Make sure we only accept requests from an allowed origin
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      pubsub.config.logger(
        'log',
        new Date().toISOString(),
        'Client from origin ' +
          request.headers.origin +
          ' was kicked by the bouncer.',
      );
      return;
    }

    wsServer.handleUpgrade(request, socket, head, (ws) => {
      wsServer.emit('connection', ws, request);
    });
  });

  const listener = server.listen(port, () => {
    pubsub.config.logger(
      'log',
      new Date().toISOString(),
      `Nymph-PubSub server started listening on port ${port}.`,
    );
  });

  const _close = pubsub.close;
  pubsub.close = () => {
    _close.call(pubsub);
    listener.close();
  };

  return pubsub;
}
