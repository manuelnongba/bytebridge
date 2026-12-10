import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

// Uses generated rooms against a disposable local server, never a public server.
const origin = process.argv[2] || 'http://127.0.0.1:8797';

if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(origin).hostname))
  throw new Error('Use a local server for room verification.');

const device = randomUUID();

async function api(
  route,
  { method = 'POST', token, deviceId = device, data } = {},
) {
  const response = await fetch(`${origin}${route}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-ByteBridge-Device': deviceId,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(data ? { body: JSON.stringify(data) } : {}),
  });

  return { status: response.status, data: await response.json() };
}

const created = await api('/rooms', { data: { title: 'No account needed' } });

assert.equal(created.status, 201, created.data.error);
assert.equal(created.data.role, 'owner');
assert.match(created.data.token, /^[\w-]{43}$/);
assert.equal(
  (await api(`/rooms/${created.data.id}`, { method: 'GET' })).status,
  403,
);
assert.equal(
  (
    await api(`/rooms/${created.data.id}`, {
      method: 'GET',
      token: created.data.token,
    })
  ).status,
  200,
);
const invitation = await api(`/rooms/${created.data.id}/invites`, {
  token: created.data.token,
});

assert.equal(invitation.status, 201);
assert.equal(
  (
    await api(`/rooms/${created.data.id}`, {
      method: 'GET',
      token: invitation.data.token,
    })
  ).status,
  200,
);
assert.equal(
  (
    await api(`/rooms/${created.data.id}`, {
      method: 'PATCH',
      token: invitation.data.token,
      data: { title: 'Forbidden' },
    })
  ).status,
  403,
);
for (let i = 1; i < 5; i++) assert.equal((await api('/rooms')).status, 201);
assert.equal((await api('/rooms')).status, 429);
assert.equal((await api('/rooms', { deviceId: randomUUID() })).status, 201);
assert.equal(
  (
    await api('/auth/signup', {
      data: { email: 'unused@example.test', password: 'unused-password' },
    })
  ).status,
  404,
);
console.log(
  'PASS: account-free creation, private ownership, invitation permissions, device limits, and removed signup endpoint',
);
