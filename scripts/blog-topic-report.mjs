// Prints what the merged blog list's filters catch (config/blogTopics.ts):
// posts per topic and city, how many posts have no topic, and a sample of
// them, so the keyword lists can be tuned before they ship.
// docs/reference/blog-list-merge.md §3.5.
//
// Old posts only (lib/data/wpBlogListArchive.ts); the backend adds a handful.
//
//   node --experimental-strip-types --import ./tests/unit/register.mjs scripts/blog-topic-report.mjs [topic-id]
//
// With a topic id, it lists every title in that topic instead.

const { WP_BLOG_LIST_ARCHIVE } = await import('@/lib/data/wpBlogListArchive')
const { BLOG_INDEX_HIDDEN } = await import('@/config/blogIndex')
const { BLOG_CITIES, BLOG_TOPICS } = await import('@/config/blogTopics')
const { citiesOf, mergeBlogIndex, topicsOf } = await import('@/lib/blogIndex')

const items = mergeBlogIndex(WP_BLOG_LIST_ARCHIVE, [], BLOG_INDEX_HIDDEN)
const only = process.argv[2]

if (only) {
  for (const item of items) if (topicsOf(item).includes(only)) console.log(item.date, item.title)
  process.exit(0)
}

const width = Math.max(...BLOG_TOPICS.map((t) => t.label.length))
console.log(`${items.length} posts\n\nTopics (a post can have several):`)
for (const topic of BLOG_TOPICS) {
  const n = items.filter((item) => topicsOf(item).includes(topic.id)).length
  console.log(`  ${topic.label.padEnd(width)}  ${String(n).padStart(4)}`)
}

const none = items.filter((item) => topicsOf(item).length === 0)
console.log(`  ${'(no topic)'.padEnd(width)}  ${String(none.length).padStart(4)}`)

console.log('\nCities:')
for (const city of BLOG_CITIES) {
  const n = items.filter((item) => citiesOf(item).includes(city.id)).length
  if (n) console.log(`  ${city.label.padEnd(width)}  ${String(n).padStart(4)}`)
}

console.log(`\nNo topic, first 40 of ${none.length}:`)
for (const item of none.slice(0, 40)) console.log(`  ${item.title}`)
