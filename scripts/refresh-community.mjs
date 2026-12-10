#!/usr/bin/env node
// Keeps data/community.json current: re-reads every listed mod's stars and
// re-sorts the list, and reports (never fixes) a listed mod whose repo is
// gone, moved or archived, whose folder left the default branch, or whose
// pinned commit can no longer be installed. In GitHub Actions the reports are
// warnings on the run.
//
//   GH_TOKEN=... node scripts/refresh-community.mjs [--dry-run]
//
// With no token it changes nothing and exits 0.

import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { queryFor, readAnswer, refresh, reposToRead } from './lib/community.mjs'

const root = join(import.meta.dirname, '..')
const file = join(root, 'data', 'community.json')
const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || ''
const isDryRun = process.argv.includes('--dry-run')

if (token === '') {
  console.log('refresh-community: no GH_TOKEN or GITHUB_TOKEN, so nothing was refreshed.')
  process.exit(0)
}

const entries = JSON.parse(readFileSync(file, 'utf8'))
const repos = reposToRead(entries)
const answers = new Map()
for (let i = 0; i < repos.length; i += 50) {
  const batch = repos.slice(i, i + 50)
  const body = await graphql(queryFor(batch))
  for (const [repo, answer] of readAnswer(batch, body)) answers.set(repo, answer)
}

const { entries: fresh, problems } = refresh(entries, answers)
const changed = fresh.filter((e, i) => e !== entries[i]).length
for (const { name, problem } of problems) {
  console.log(process.env.GITHUB_ACTIONS === 'true' ? `::warning title=community.json: ${name}::${problem}` : `refresh-community: ${name}: ${problem}`)
}
console.log(`refresh-community: read ${answers.size}/${repos.length} repos, ${changed} entries changed or moved, ${problems.length} to look at`)
if (!isDryRun) writeFileSync(file, `${JSON.stringify(fresh, null, 2)}\n`)

async function graphql(query, attempts = 3) {
  for (let i = 0; i < attempts; i++) {
    const response = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'awesome-claude-mods' },
      body: JSON.stringify({ query }),
    })
    const body = await response.json().catch(() => null)
    if (body?.data !== undefined && body.data !== null) return body
    console.log(`refresh-community: graphql retry ${i + 1}: ${response.status}`)
    await new Promise(resolve => setTimeout(resolve, 5000 * (i + 1)))
  }
  // Every repo in the batch is left as it was.
  return null
}
