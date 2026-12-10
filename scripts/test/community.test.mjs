// node --test scripts/test/

import assert from 'node:assert/strict'
import { test } from 'node:test'

import { queryFor, readAnswer, refresh, reposToRead, sortByCategory, sourceOf } from '../lib/community.mjs'

const SUBDIR = {
  name: 'snip',
  url: 'https://github.com/acme/tools/tree/main/plugins/snip',
  category: 'cost',
  stars: 10,
  marketplace: { name: 'snip', source: { source: 'git-subdir', url: 'https://github.com/acme/tools.git', path: 'plugins/snip', sha: 'a'.repeat(40) } },
}
const ROOT = {
  name: 'pet',
  url: 'https://github.com/jo/pet',
  category: 'fun',
  stars: 3,
  marketplace: { name: 'pet', source: { source: 'github', repo: 'jo/pet', sha: 'b'.repeat(40) } },
}
const UNPINNED = { name: 'band', url: 'https://github.com/acme/tools/tree/main/plugins/band', category: 'cost', stars: 50 }

const answer = (stars, present = {}, extra = {}) => ({ nameWithOwner: extra.nameWithOwner, stars, isArchived: extra.isArchived ?? false, present: new Map(Object.entries(present)) })

test('sourceOf reads the repo, folder and pin of each source form', () => {
  assert.deepEqual(sourceOf(SUBDIR), { repo: 'acme/tools', path: 'plugins/snip', pin: { repo: 'acme/tools', path: 'plugins/snip', sha: 'a'.repeat(40) } })
  assert.deepEqual(sourceOf(ROOT), { repo: 'jo/pet', path: '', pin: { repo: 'jo/pet', path: '', sha: 'b'.repeat(40) } })
  assert.deepEqual(sourceOf(UNPINNED), { repo: 'acme/tools', path: 'plugins/band', pin: undefined })
  assert.equal(sourceOf({ url: 'https://example.com/x' }), undefined)
})

test('one repo is asked once, with every folder and pin its entries name', () => {
  const repos = reposToRead([SUBDIR, UNPINNED, ROOT])
  assert.deepEqual(repos.map(r => r.repo), ['acme/tools', 'jo/pet'])
  assert.deepEqual(repos[0].checks.map(c => c.expression), ['HEAD:plugins/snip', `${'a'.repeat(40)}:plugins/snip`, 'HEAD:plugins/band'])
  assert.deepEqual(repos[1].checks.map(c => c.expression), ['HEAD', 'b'.repeat(40)])
  const query = queryFor(repos)
  assert.match(query, /r0: repository\(owner: "acme", name: "tools"\)/)
  assert.match(query, /o1: object\(expression: "a{40}:plugins\/snip"\)/)
})

test('an answer marks gone repos null and leaves failed reads out', () => {
  const batch = reposToRead([SUBDIR, ROOT])
  const body = {
    data: { r0: { nameWithOwner: 'acme/tools', stargazerCount: 12, isArchived: false, o0: { __typename: 'Tree' }, o1: null }, r1: null },
    errors: [{ type: 'NOT_FOUND', path: ['r1'] }],
  }
  const out = readAnswer(batch, body)
  assert.equal(out.get('acme/tools').stars, 12)
  assert.equal(out.get('acme/tools').present.get(`${'a'.repeat(40)}:plugins/snip`), false)
  assert.equal(out.get('jo/pet'), null)
  assert.equal(readAnswer(batch, null).size, 0)
})

test('stars are refreshed and the list re-sorted; problems are reported, never fixed', () => {
  const answers = new Map([
    ['acme/tools', answer(80, { 'HEAD:plugins/snip': true, [`${'a'.repeat(40)}:plugins/snip`]: true, 'HEAD:plugins/band': false }, { nameWithOwner: 'acme/tools' })],
    ['jo/pet', answer(3, { HEAD: true, ['b'.repeat(40)]: false }, { nameWithOwner: 'jo2/pet', isArchived: true })],
  ])
  const { entries, problems } = refresh([UNPINNED, SUBDIR, ROOT], answers)
  // Stars belong to the repo, so both of acme/tools' mods get 80, and the tie keeps their order.
  assert.deepEqual(entries.map(e => [e.name, e.stars]), [['band', 80], ['snip', 80], ['pet', 3]])
  assert.equal(entries[2], ROOT, 'an unchanged entry is the same object')
  assert.deepEqual(problems, [
    { name: 'band', problem: 'folder plugins/band is gone from the default branch' },
    { name: 'pet', problem: 'repo moved to jo2/pet' },
    { name: 'pet', problem: 'repo is archived' },
    { name: 'pet', problem: `pinned ${'b'.repeat(7)} can't be installed` },
  ])
})

test('a gone repo is reported and its entry kept; a repo not read is left alone', () => {
  const { entries, problems } = refresh([SUBDIR, ROOT], new Map([['jo/pet', null]]))
  assert.deepEqual(entries, [SUBDIR, ROOT])
  assert.deepEqual(problems, [{ name: 'pet', problem: 'repo is gone (or private)' }])
})

test('categories keep their first-seen order; ties keep their order', () => {
  const list = [
    { name: 'a', category: 'safety', stars: 1 },
    { name: 'b', category: 'cost', stars: 5 },
    { name: 'c', category: 'safety', stars: 9 },
    { name: 'd', category: 'cost', stars: 5 },
  ]
  assert.deepEqual(sortByCategory(list).map(e => e.name), ['c', 'a', 'b', 'd'])
})
