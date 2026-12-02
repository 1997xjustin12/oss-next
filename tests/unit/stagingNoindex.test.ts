// Staging and preview hostnames answer noindex (next.config.ts headers), and
// the live hostname never does. Next matches a `has` host value against the
// whole Host, so it is anchored here the same way.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

const { default: nextConfig } = await import('@/next.config')

type HeaderRule = { source: string; has?: { type: string; value?: string }[]; headers: { key: string; value: string }[] }

async function noindexHosts(): Promise<RegExp[]> {
  const rules = (await nextConfig.headers!()) as HeaderRule[]
  return rules
    .filter((r) => r.source === '/:path*' && r.headers.some((h) => h.key === 'X-Robots-Tag' && /noindex/.test(h.value)))
    .flatMap((r) => r.has ?? [])
    .filter((h) => h.type === 'host' && h.value)
    .map((h) => new RegExp(`^${h.value}$`))
}

const isNoindex = async (host: string) => (await noindexHosts()).some((rx) => rx.test(host))

describe('noindex by hostname', () => {
  it('staging and Vercel previews are kept out of search', async () => {
    assert.equal(await isNoindex('staging.onsitestorage.com'), true)
    assert.equal(await isNoindex('oss-next-git-develop-abc.vercel.app'), true)
  })

  it('the live site never is', async () => {
    for (const host of ['onsitestorage.com', 'www.onsitestorage.com']) assert.equal(await isNoindex(host), false, host)
  })

  it('a look-alike hostname is not matched by part', async () => {
    assert.equal(await isNoindex('staging.onsitestorage.com.evil.com'), false)
  })
})
