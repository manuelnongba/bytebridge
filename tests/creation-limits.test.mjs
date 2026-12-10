import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { CreationLimits } from '../dist/typescript/server/creation-limits.js';
import { fileCreationStore } from '../dist/typescript/server/creation-store.js';
import { deviceId } from '../dist/typescript/renderer/collaboration/device.js';

test('creation limits cover device resets, shared networks, and server-wide usage without accounts', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'bytebridge-creation-'));
  const config = {
    ROOMS_PER_DEVICE_PER_HOUR: '1',
    ROOMS_PER_IP_PER_HOUR: '2',
    ROOMS_PER_HOUR: '3',
  };
  const limits = new CreationLimits(fileCreationStore(directory), config);

  limits.consume('first-device-identifier', '192.0.2.1');
  assert.throws(() => limits.consume('first-device-identifier', '192.0.2.1'), {
    status: 429,
  });
  limits.consume('second-device-identifier', '192.0.2.1');
  // A new identifier does not bypass the network limit.
  assert.throws(() => limits.consume('third-device-identifier', '192.0.2.1'), {
    status: 429,
  });
  limits.consume('third-device-identifier', '192.0.2.2');
  assert.throws(() => limits.consume('fourth-device-identifier', '192.0.2.3'), {
    status: 429,
  });

  const persisted = new CreationLimits(fileCreationStore(directory), config);

  assert.throws(
    () => persisted.consume('fourth-device-identifier', '192.0.2.3'),
    { status: 429 },
  );
  const raw = await readFile(
    path.join(directory, 'creation-limits.json'),
    'utf8',
  );

  assert.equal(raw.includes('192.0.2.1'), false);
  assert.equal(raw.includes('first-device-identifier'), false);
});

test('clients without device IDs can create rooms, limits expire, and malformed IDs consume no quota', async (t) => {
  const directory = await mkdtemp(
    path.join(tmpdir(), 'bytebridge-creation-window-'),
  );
  const config = {
    ROOMS_PER_DEVICE_PER_HOUR: '1',
    ROOMS_PER_IP_PER_HOUR: '10',
    ROOMS_PER_HOUR: '20',
  };
  const limits = new CreationLimits(fileCreationStore(directory), config);

  assert.throws(() => limits.consume('bad-id', '192.0.2.1'), { status: 400 });
  limits.consume('', '192.0.2.1');
  assert.throws(() => limits.consume('', '192.0.2.1'), { status: 429 });
  limits.consume('', '192.0.2.2');
  const now = Date.now();

  t.mock.method(Date, 'now', () => now + 3600001);
  limits.consume('', '192.0.2.1');
});

test('device IDs persist per profile and server and tolerate unavailable or corrupted storage', () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) || null,
    setItem: (key, value) => values.set(key, value),
  };
  const first = deviceId(storage, 'https://one.example');

  assert.equal(deviceId(storage, 'https://one.example'), first);
  assert.notEqual(deviceId(storage, 'https://two.example'), first);
  const other = { getItem: () => null, setItem: () => {} };

  assert.notEqual(deviceId(other, 'https://one.example'), first);
  values.set('bytebridge-device:https://one.example', 'invalid');
  assert.equal(deviceId(storage, 'https://one.example'), first);
  const unavailable = {
    getItem() {
      throw new Error('unavailable');
    },
    setItem() {
      throw new Error('unavailable');
    },
  };
  const fallback = deviceId(unavailable, 'https://one.example');

  assert.equal(deviceId(unavailable, 'https://one.example'), fallback);
  assert.match(fallback, /^[a-zA-Z0-9_-]{16,128}$/);
});
