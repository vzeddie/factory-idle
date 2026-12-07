import assert from 'node:assert/strict';

const worker = 'http://127.0.0.1:8790';
const origin = 'http://127.0.0.1:8791';
const save = money => JSON.stringify({ v: 5, rooms: [], money });

async function request(path, method, status, { token, data, site = origin } = {}) {
  const response = await fetch(worker + path, {
    method,
    headers: {
      Origin: site,
      ...(token && { Authorization: 'Bearer ' + token }),
      ...(data && { 'Content-Type': 'application/json' }),
    },
    body: data ? JSON.stringify(data) : undefined,
  });
  assert.equal(response.status, status, method + ' ' + path);
  return response.json();
}

await request('/slots', 'POST', 403, { site: 'https://example.net', data: { save: save(1) } });
const original = await request('/slots', 'POST', 201, { data: { save: save(1) } });
const path = '/slots/' + original.slot;
await request(path + '/save', 'GET', 401);
const { code } = await request(path + '/invite', 'POST', 200, { token: original.token });
const paired = await request(path + '/join', 'POST', 201, { data: { code } });
assert.notEqual(paired.token, original.token);
assert.equal(paired.save, save(1));
await request(path + '/join', 'POST', 404, { data: { code } });

const updated = await request(path + '/save', 'PUT', 200, {
  token: original.token, data: { revision: 1, save: save(2) },
});
assert.equal(updated.revision, 2);
const conflict = await request(path + '/save', 'PUT', 409, {
  token: paired.token, data: { revision: 1, save: save(3) },
});
assert.equal(conflict.save, save(2));
assert.equal(conflict.revision, 2);
await request(path + '/unlink', 'POST', 200, { token: paired.token });
await request(path + '/save', 'GET', 401, { token: paired.token });
assert.equal((await request(path + '/save', 'GET', 200, { token: original.token })).save, save(2));
await request(path + '/unlink', 'POST', 200, { token: original.token });
await request(path + '/save', 'GET', 401, { token: original.token });
console.log('Save sync pairing, stale-write protection and unlinking passed.');
