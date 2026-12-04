const assert = require('node:assert/strict');
const { selectNotes } = require('../tools/release-notes');

const release = (tag_name, extra) => ({ tag_name, body: `Changes in ${tag_name}`, ...extra });
const releases = [
  release('v5.1.4'), release('v5.0.0'), release('v5.2.0'), release('v5.1.10'),
  release('v5.3.0'), release('v5.2.1'), release('v5.1.12', { draft: true }),
  release('v5.1.11', { prerelease: true }), release('unversioned'),
];
const versions = (entries, version) => selectNotes(entries, version).map(note => note.version);
assert.deepEqual(versions(releases.filter(r => r.tag_name !== 'v5.1.10'), 'v5.2.0'), ['v5.0.0', 'v5.2.0', 'v5.1.4']);
assert.deepEqual(versions(releases, 'v5.2.0'), ['v5.0.0', 'v5.2.0', 'v5.1.10']);
assert.deepEqual(versions(releases, 'dev'), ['v5.0.0', 'v5.3.0', 'v5.2.1']);
assert.deepEqual(versions([release('v2.10'), release('v2.9')], 'v2.10.0'), ['v2.10']);
assert.deepEqual(selectNotes([release('v1.0.0')], 'v1.0.0'), [
  { kind: 'Major', version: 'v1.0.0', body: 'Changes in v1.0.0' },
]);
console.log('Release notes selection passed');
