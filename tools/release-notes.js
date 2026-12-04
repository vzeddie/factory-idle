// Collect the published notes and generate the current release's notes if its tag was just claimed.
const { execFileSync } = require('node:child_process');
const version = process.argv[2];
const repo = process.env.GITHUB_REPOSITORY || 'vzeddie/factory-idle';

function api(endpoint, ...args) {
  return JSON.parse(execFileSync('gh', ['api', `repos/${repo}/${endpoint}`, ...args], {
    encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
  }));
}

const parts = tag => /^v(\d+)\.(\d+)(?:\.(\d+))?$/.exec(tag)?.slice(1).map(n => Number(n || 0));
const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

function selectNotes(releases, version) {
  const limit = parts(version);
  const candidates = releases
    .filter(release => !release.draft && !release.prerelease)
    .map(release => ({ version: release.tag_name, numbers: parts(release.tag_name), body: release.body || '' }))
    .filter(release => release.numbers && (!limit || compare(release.numbers, limit) <= 0))
    .sort((a, b) => compare(b.numbers, a.numbers) || b.version.length - a.version.length);
  const latest = new Map();
  for (const { version, numbers: [, minor, patch], body } of candidates) {
    const kind = patch ? 'Patch' : minor ? 'Minor' : 'Major';
    if (!latest.has(kind)) latest.set(kind, { kind, version, body });
  }
  return ['Major', 'Minor', 'Patch'].flatMap(kind => latest.has(kind) ? [latest.get(kind)] : []);
}

if (require.main === module) {
  if (version !== 'dev' && !parts(version)) throw new Error('Expected dev or a release tag');
  const releases = api('releases?per_page=100', '--paginate', '--slurp').flat();
  if (version !== 'dev' && !releases.some(release => release.tag_name === version && !release.draft && !release.prerelease)) {
    const { body } = api('releases/generate-notes', '-f', `tag_name=${version}`);
    releases.push({ tag_name: version, body });
  }
  process.stdout.write(JSON.stringify(selectNotes(releases, version)) + '\n');
}

module.exports = { selectNotes };
