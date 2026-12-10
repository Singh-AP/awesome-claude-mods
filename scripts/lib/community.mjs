// The curated list's upkeep: which repo, folder and pinned commit each entry
// of data/community.json names, the GraphQL that reads them all at once, and
// what the answer changes (stars) or flags for a person (everything else).
// Pure: no network, no files.

const q = JSON.stringify

/** The repo, folder and pin an entry names; undefined for a URL that isn't a GitHub repo. */
export function sourceOf(entry) {
  const m = /^https:\/\/github\.com\/([^/]+)\/([^/]+)(?:\/tree\/[^/]+\/(.+))?$/.exec(entry.url.replace(/\/+$/, ''))
  if (m === null) return undefined
  const src = entry.marketplace?.source
  const pinRepo = src === undefined ? undefined : src.repo ?? src.url?.replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, '')
  return {
    repo: `${m[1]}/${m[2]}`,
    path: m[3] ?? '',
    pin: src?.sha === undefined ? undefined : { repo: pinRepo, path: src.path ?? '', sha: src.sha },
  }
}

/** Entries grouped by the repos to ask about: the listed repo, and a pin's repo when it differs. */
export function reposToRead(entries) {
  const repos = new Map()
  const want = (repo, check) => {
    if (!repos.has(repo)) repos.set(repo, [])
    if (!repos.get(repo).some(c => c.expression === check.expression)) repos.get(repo).push(check)
  }
  for (const entry of entries) {
    const s = sourceOf(entry)
    if (s === undefined) continue
    want(s.repo, { expression: s.path === '' ? 'HEAD' : `HEAD:${s.path}` })
    if (s.pin !== undefined) want(s.pin.repo, { expression: s.pin.path === '' ? s.pin.sha : `${s.pin.sha}:${s.pin.path}` })
  }
  return [...repos].map(([repo, checks]) => ({ repo, checks }))
}

/** One GraphQL query for a batch of repos: stars, archive state, and whether each folder or pin is there. */
export function queryFor(batch) {
  const parts = batch.map(({ repo, checks }, j) => {
    const [owner, name] = repo.split('/')
    const objects = checks.map((c, k) => `o${k}: object(expression: ${q(c.expression)}) { __typename }`).join(' ')
    return `r${j}: repository(owner: ${q(owner)}, name: ${q(name)}) { nameWithOwner stargazerCount isArchived ${objects} }`
  })
  return `query { ${parts.join('\n')} }`
}

/** What a batch's answer says per repo: null when GitHub says it's gone, absent when the read failed. */
export function readAnswer(batch, body) {
  const out = new Map()
  const notFound = new Set((body?.errors ?? []).filter(e => e.type === 'NOT_FOUND').map(e => e.path?.[0]))
  batch.forEach(({ repo, checks }, j) => {
    const r = body?.data?.[`r${j}`]
    if (r) {
      const present = new Map(checks.map((c, k) => [c.expression, r[`o${k}`] !== null && r[`o${k}`] !== undefined]))
      out.set(repo, { nameWithOwner: r.nameWithOwner, stars: r.stargazerCount, isArchived: r.isArchived, present })
    } else if (notFound.has(`r${j}`)) {
      out.set(repo, null)
    }
  })
  return out
}

/**
 * The list with fresh stars, kept in category order and by stars within a
 * category, and the problems a person should look at. Nothing is removed or
 * re-pointed here: a gone, moved or archived mod is only reported.
 */
export function refresh(entries, answers) {
  const problems = []
  const updated = entries.map(entry => {
    const s = sourceOf(entry)
    if (s === undefined) return entry
    const repo = answers.get(s.repo)
    if (repo === undefined) return entry
    if (repo === null) {
      problems.push({ name: entry.name, problem: 'repo is gone (or private)' })
      return entry
    }
    if (repo.nameWithOwner.toLowerCase() !== s.repo.toLowerCase()) problems.push({ name: entry.name, problem: `repo moved to ${repo.nameWithOwner}` })
    if (repo.isArchived) problems.push({ name: entry.name, problem: 'repo is archived' })
    if (repo.present.get(s.path === '' ? 'HEAD' : `HEAD:${s.path}`) === false) problems.push({ name: entry.name, problem: `folder ${s.path} is gone from the default branch` })
    if (s.pin !== undefined) {
      const pinRepo = answers.get(s.pin.repo)
      const expression = s.pin.path === '' ? s.pin.sha : `${s.pin.sha}:${s.pin.path}`
      if (pinRepo === null || pinRepo?.present.get(expression) === false) problems.push({ name: entry.name, problem: `pinned ${s.pin.sha.slice(0, 7)}${s.pin.path === '' ? '' : `:${s.pin.path}`} can't be installed` })
    }
    return repo.stars === entry.stars ? entry : { ...entry, stars: repo.stars }
  })
  return { entries: sortByCategory(updated), problems }
}

/** Categories in the order they first appear, stars descending within each; ties keep their order. */
export function sortByCategory(entries) {
  const order = []
  for (const e of entries) if (!order.includes(e.category)) order.push(e.category)
  return entries
    .map((e, i) => ({ e, i }))
    .sort((a, b) => order.indexOf(a.e.category) - order.indexOf(b.e.category) || b.e.stars - a.e.stars || a.i - b.i)
    .map(({ e }) => e)
}
