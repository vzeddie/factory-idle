import assert from 'node:assert/strict';

const worker = 'http://127.0.0.1:' + (process.env.WORKER_TEST_PORT || '8790');
const checkCap = process.argv.includes('--signup-cap');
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
  if (Array.isArray(status)) assert.ok(status.includes(response.status), method + ' ' + path + ' returned ' + response.status);
  else assert.equal(response.status, status, method + ' ' + path);
  return response.json();
}

await request('/slots', 'POST', 403, { site: 'https://example.net', data: { save: save(1) } });
async function createSlot() {
  if (!checkCap) return request('/slots', 'POST', 201, { data: { save: save(1) } });
  await request('/slots', 'POST', 400, { data: { save: 'invalid' } });
  const attempts = await Promise.all(Array.from({ length: 3 }, () =>
    request('/slots', 'POST', [201, 429], { data: { save: save(1) } })));
  const accepted = attempts.filter(result => result.token);
  assert.equal(accepted.length, 1);
  assert.equal(attempts.filter(result => result.code === 'signup_cap').length, 2);
  return accepted[0];
}
const original = await createSlot();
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
const linkAnother = async () => {
  const { code } = await request(path + '/invite', 'POST', 200, { token: original.token });
  return request(path + '/join', 'POST', 201, { data: { code } });
};
const otherDevices = [await linkAnother(), await linkAnother()];
const { code: pending } = await request(path + '/invite', 'POST', 200, { token: original.token });
await request(path + '/revoke-others', 'POST', 401, { token: paired.token });
await request(path + '/revoke-others', 'POST', 200, { token: original.token });
for (const other of otherDevices) {
  await request(path + '/save', 'GET', 401, { token: other.token });
}
await request(path + '/join', 'POST', 404, { data: { code: pending } });
assert.equal((await request(path + '/save', 'GET', 200, { token: original.token })).save, save(2));
assert.equal((await linkAnother()).save, save(2));
await request(path + '/revoke-others', 'POST', 200, { token: original.token });
await request(path + '/unlink', 'POST', 200, { token: original.token });
await request(path + '/save', 'GET', 401, { token: original.token });
console.log('Save sync pairing, stale-write protection, unlinking and device revocation passed.');
if (checkCap) console.log('The last signup slot was granted once and linked devices still worked at the cap.');
