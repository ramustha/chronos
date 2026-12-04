## Summary of Historical / Content Changes
<!-- Describe the topic, event, biography, place, or source added or updated. -->

## Content Type
- [ ] New or updated Event (`content/topics/<topic>/events/`)
- [ ] Long Story Markdown (`*.en.md` / `*.id.md`)
- [ ] Person Biography (`content/people/`)
- [ ] Place or Source (`content/places/`, `content/sources/`)
- [ ] New Topic (`content/topics/<new-topic>/`)
- [ ] App / UI Code

## Editorial & Verification Checklist
- [ ] `npm run check` passes locally (`validate`, `build`, and JS syntax checks).
- [ ] Compiled `public/data/` updated via `npm run build`.
- [ ] Both English (`en`) and Indonesian (`id`) fields are filled in accurately.
- [ ] Every event cites at least one real primary or scholarly source (no invented hadith numbers, quotes, or page numbers; use `(verify)` when section needs scholarly review).
- [ ] Historical dates clearly note approximate conversions where applicable.
- [ ] Disputed / contested items (`confidence: 2`) explain *why* they are contested in `disputed`.
- [ ] Respectful tone preserved (e.g., honorifics such as ﷺ where appropriate) and editorial disclaimer remains intact.
