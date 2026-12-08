// The store admin access list: who may use /admin, kept in Redis so owners can
// change it from Admin → Admin Access without a release.
//
//   owners (config/adminAccess.ts)   always admins; the only ones who may edit
//                                     the list; still admins if Redis is down
//   the list (Redis)                 everyone else; added and removed by owners
//
// Every admin request checks the list again (lib/adminGuard.ts), so removing
// someone takes effect on their next click, and an open admin tab notices
// within 30 seconds (app/admin/_components/AdminSessionWatch.tsx). Without
// that, the 7-day admin cookie kept a removed person in until it expired.
//
// Records:
//   oss-next:<store>:admin:access     JSON  { users, history, updatedAt, updatedBy }
//   oss-next:<store>:admin:accounts   hash  username -> { id, username, email, seenAt }
//
// `accounts` is learnt at each admin login (the backend's id, username and
// email for that person), so the password pages can recognise an admin who
// types their email address, or opens a reset link (which names the account
// by id), although the list itself holds usernames.

import { STORE_KEY } from '@/config/store'
import { ADMIN_ACCESS_SEED, ADMIN_OWNERS } from '@/config/adminAccess'
import { getRedisClient } from '@/lib/redis'

const ACCESS_KEY = `oss-next:${STORE_KEY}:admin:access`
const ACCOUNTS_KEY = `oss-next:${STORE_KEY}:admin:accounts`

/** How many changes the record remembers (newest first). */
const HISTORY_LIMIT = 50

export type AdminAccessEntry = { identity: string; addedBy: string; addedAt: string }
export type AdminAccessChange = { at: string; by: string; action: 'add' | 'remove'; identity: string }
export type AdminAccessRecord = {
  users: AdminAccessEntry[]
  history: AdminAccessChange[]
  updatedAt: string | null
  updatedBy: string | null
}

/** What an identity is: an owner, on the list, neither, or not known right now (Redis unreachable). */
export type AdminStatus = 'owner' | 'admin' | 'none' | 'unknown'

/** The account the backend returned at an admin login. */
export type AdminAccount = { id: string; username: string; email: string; seenAt: string }

export function normalizeIdentity(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase()
}

/** Usernames and email addresses as the backend allows them. */
const IDENTITY = /^[a-z0-9_.+@-]{2,150}$/

const OWNERS = ADMIN_OWNERS.map(normalizeIdentity)

/** Is any of these identities an owner? No network: owners are in the code. */
export function isOwnerIdentity(...identities: (string | null | undefined)[]): boolean {
  return identities.some((id) => {
    const value = normalizeIdentity(id)
    return !!value && OWNERS.includes(value)
  })
}

/** The list as an owner last saved it, or the seed when nobody has yet. Throws when Redis can't be read. */
export async function readAdminAccess(): Promise<AdminAccessRecord> {
  const stored = await getRedisClient().get<AdminAccessRecord>(ACCESS_KEY)
  if (stored && Array.isArray(stored.users)) {
    return {
      users: stored.users.filter((u) => u && typeof u.identity === 'string'),
      history: Array.isArray(stored.history) ? stored.history : [],
      updatedAt: stored.updatedAt ?? null,
      updatedBy: stored.updatedBy ?? null,
    }
  }
  return {
    users: ADMIN_ACCESS_SEED.map((identity) => ({ identity: normalizeIdentity(identity), addedBy: 'initial list', addedAt: '2026-12-08' })),
    history: [],
    updatedAt: null,
    updatedBy: null,
  }
}

/**
 * Is any of these identities an owner or on the list? Pass every identity the
 * backend gave for the person (username and email). `unknown` when the list
 * can't be read: callers refuse (fail closed) but must not treat it as "removed".
 */
export async function adminStatus(...identities: (string | null | undefined)[]): Promise<AdminStatus> {
  if (isOwnerIdentity(...identities)) return 'owner'
  const wanted = identities.map(normalizeIdentity).filter(Boolean)
  if (!wanted.length) return 'none'
  try {
    const { users } = await readAdminAccess()
    return users.some((u) => wanted.includes(normalizeIdentity(u.identity))) ? 'admin' : 'none'
  } catch (error) {
    console.error('[adminAccess] could not read the access list', error)
    return 'unknown'
  }
}

export type AccessChangeResult = { ok: true } | { ok: false; error: string }

async function write(record: AdminAccessRecord): Promise<void> {
  await getRedisClient().set(ACCESS_KEY, record)
}

/** Adds someone to the list. `by` is the owner doing it (the caller has checked that). */
export async function addAdminUser(raw: string, by: string): Promise<AccessChangeResult> {
  const identity = normalizeIdentity(raw)
  if (!IDENTITY.test(identity)) return { ok: false, error: 'Enter a username or an email address (letters, numbers, . _ - + @).' }
  if (isOwnerIdentity(identity)) return { ok: false, error: `${identity} is an owner already.` }
  const record = await readAdminAccess()
  if (record.users.some((u) => normalizeIdentity(u.identity) === identity)) return { ok: false, error: `${identity} is on the list already.` }
  const at = new Date().toISOString()
  await write({
    users: [...record.users, { identity, addedBy: by, addedAt: at }],
    history: [{ at, by, action: 'add' as const, identity }, ...record.history].slice(0, HISTORY_LIMIT),
    updatedAt: at,
    updatedBy: by,
  })
  return { ok: true }
}

/** Removes someone from the list. Owners can't be removed (they aren't on it). */
export async function removeAdminUser(raw: string, by: string): Promise<AccessChangeResult> {
  const identity = normalizeIdentity(raw)
  if (isOwnerIdentity(identity)) return { ok: false, error: `${identity} is an owner and can only be changed in the code.` }
  const record = await readAdminAccess()
  if (!record.users.some((u) => normalizeIdentity(u.identity) === identity)) return { ok: false, error: `${identity} is not on the list.` }
  const at = new Date().toISOString()
  await write({
    users: record.users.filter((u) => normalizeIdentity(u.identity) !== identity),
    history: [{ at, by, action: 'remove' as const, identity }, ...record.history].slice(0, HISTORY_LIMIT),
    updatedAt: at,
    updatedBy: by,
  })
  return { ok: true }
}

// ── Admin accounts, for the password pages ───────────────────────────────────

/** Remembers an admin's backend account at login. Best effort: a failure never blocks the login. */
export async function rememberAdminAccount(user: { id?: string | number | null; username?: string | null; email?: string | null }): Promise<void> {
  const username = normalizeIdentity(user.username)
  if (!username) return
  const account: AdminAccount = { id: String(user.id ?? ''), username, email: normalizeIdentity(user.email), seenAt: new Date().toISOString() }
  try {
    await getRedisClient().hset(ACCOUNTS_KEY, { [username]: account })
  } catch (error) {
    console.error('[adminAccess] could not remember the admin account', error)
  }
}

async function knownAccounts(): Promise<AdminAccount[]> {
  const all = await getRedisClient().hgetall<Record<string, AdminAccount>>(ACCOUNTS_KEY)
  return Object.values(all ?? {}).filter((a) => a && typeof a.username === 'string')
}

/**
 * Is this email address a store admin's (owner or on the list)? From the list
 * itself (an entry may be an email) and from the accounts learnt at login.
 * When Redis can't be read, only the owners in the code are recognised.
 */
export async function isAdminEmail(email: string): Promise<boolean> {
  const value = normalizeIdentity(email)
  if (!value) return false
  const direct = await adminStatus(value)
  if (direct === 'owner' || direct === 'admin') return true
  try {
    for (const account of await knownAccounts()) {
      if (account.email !== value) continue
      const status = await adminStatus(account.username, account.email)
      if (status === 'owner' || status === 'admin') return true
    }
  } catch (error) {
    console.error('[adminAccess] could not read the admin accounts', error)
  }
  return false
}

/** Is this backend account id a store admin's? (A reset link names the account by id.) */
export async function isAdminAccountId(id: string): Promise<boolean> {
  if (!id) return false
  try {
    for (const account of await knownAccounts()) {
      if (account.id !== id) continue
      const status = await adminStatus(account.username, account.email)
      if (status === 'owner' || status === 'admin') return true
    }
  } catch (error) {
    console.error('[adminAccess] could not read the admin accounts', error)
  }
  return false
}

/** What the password pages say to a store admin. */
export const ADMIN_PASSWORD_MESSAGE =
  'This is a store admin account. Its password can’t be reset or changed here: please contact your administrator for anything to do with your password.'
