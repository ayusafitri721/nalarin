const memory = new Map()

export async function cachedJson(url, ttlMs, timeoutMs = 10000) {
  const hit = memory.get(url)
  if (hit && Date.now() - hit.at < ttlMs) return hit.data

  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!response.ok) throw new Error(`Upstream responded ${response.status}`)
  const data = await response.json()
  memory.set(url, { at: Date.now(), data })
  return data
}

export function queryOf(req) {
  if (req.query && typeof req.query === 'object') return req.query
  return Object.fromEntries(new URL(req.url || '/', 'http://localhost').searchParams)
}

export function sendJson(res, status, body, maxAge = 0) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader(
    'Cache-Control',
    maxAge > 0
      ? `public, max-age=${Math.min(maxAge, 60)}, s-maxage=${maxAge}, stale-while-revalidate=86400`
      : 'no-store',
  )
  res.end(JSON.stringify(body))
}
