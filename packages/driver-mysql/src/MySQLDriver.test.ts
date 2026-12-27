import { jest } from '@jest/globals';

import { Nymph } from '@nymphjs/nymph';
import {
  EntitiesTest,
  UIDTest,
  ExportImportTest,
} from '@nymphjs/nymph/dist/driver/testArtifacts.js';
import { TilmeldTest } from '@nymphjs/tilmeld/dist/testArtifacts.js';

import MySQLDriver from './MySQLDriver.js';

// When using remote server, this can be helpful.
jest.setTimeout(60000);

const mysqlConfig = {
  host: 'localhost',
  database: 'nymph',
  user: 'nymph',
  password: 'nymph',
  customPoolConfig: {
    allowPublicKeyRetrieval: true,
  },
};

const nymph = new Nymph({}, new MySQLDriver(mysqlConfig));

describe('MySQLDriver', () => {
  EntitiesTest(nymph, describe, it);
  UIDTest(nymph, describe, it);
  ExportImportTest(nymph, describe, it);

  const tilmeldNymph = nymph.clone();
  TilmeldTest(tilmeldNymph, describe, it);

  afterAll(async () => {
    await nymph.driver.disconnect(); // avoid jest open handle error
  });
});
