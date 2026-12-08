// Who may use the store admin (/admin). Read only by server code: lib/admin.ts
// (the login), lib/adminAccess.ts (the live list) and their tests. Never import
// it from a Client Component or from config/admin.ts (the admin nav, a client
// component, imports that one), or the usernames ship in the site's JavaScript.

/**
 * The owners: always admins, whatever the live list says, and the only ones
 * who may change it (Admin → Admin Access). They are also the fallback: if
 * Redis is unreachable, they still get in.
 *
 * Changing this list takes a code change and a release, on purpose: it is the
 * one list nobody can edit from the admin screen. (Decided 2026-12-08.)
 *
 * Entries are usernames or email addresses, compared case-insensitively against
 * the identity the backend returns after it has checked the password.
 */
export const ADMIN_OWNERS: readonly string[] = ['denver_admin', 'onsite_justin', 'gregg_os', 'onsite_jhie'];

/**
 * The editable list's first contents: what Admin → Admin Access shows until an
 * owner saves it for the first time (the record is then in Redis, and this
 * seed is no longer read). (Set 2026-12-08.)
 */
export const ADMIN_ACCESS_SEED: readonly string[] = ['oss_aira', 'gab_onsite', 'rene_os', 'genesis_onsite'];
