# Contributing Historical Content via Pull Requests (EN / ID)

Chronos uses **Git-as-CMS**: every topic, event, long story, biography, place, and book reference lives as small, human-readable files in `content/`. All changes go through **Pull Requests** with automated validation in GitHub Actions so historical data stays transparent, traceable, and peer-reviewed.

---

## Folder Structure (`content/`)

```text
content/
├── places/<place-id>.json              # Shared canonical coordinates & EN/ID names
├── sources/<source-id>.json            # Shared books, scripture portals, & archives
├── people/<person-id>.json             # Dedicated EN/ID biography, relations, & references
└── topics/
    └── <topic-id>/
        ├── topic.json                  # Title, chapters, confidence levels, disclaimer
        ├── links.json                  # Cause & effect links + supporting sources
        └── events/
            ├── 01-<event-id>.json      # Structured metadata (short summary + citations)
            ├── 01-<event-id>.en.md     # Optional long multi-paragraph story (English)
            └── 01-<event-id>.id.md     # Optional long multi-paragraph story (Indonesian)
```

---

## Fast Way: Author via AI Agent (`AGENTS.md` + Skill)

Chronos does not include a manual in-page form editor—content additions and edits are authored by your AI agent using the repository guidelines and skill:

1. Point your AI coding agent at [AGENTS.md](../AGENTS.md) and [.agents/skills/chronos-content/SKILL.md](../.agents/skills/chronos-content/SKILL.md).
2. Ask it to create a new historical topic or update an existing event, biography, place, or book reference in `content/`.
3. The agent validates schemas, EN/ID parity, and referential integrity with `npm run check`, compiles `public/data/`, and prepares a clean Pull Request.
4. You can also click any `✎` icon in the Chronos web UI to jump straight to that entity's source file on GitHub.

---

## Git CLI Workflow (Local Authoring)

```bash
# 1. Create a feature branch (never commit directly to main)
git checkout -b content/add-khaybar-event

# 2. Add or edit files under content/
#    - New place?  content/places/khaybar.json
#    - New person? content/people/<slug>.json
#    - New event?  content/topics/<topic>/events/24-khaybar.json (+ .en.md / .id.md)

# 3. Validate all schemas, IDs, coordinates, links, and EN/ID fields, then compile
npm run check

# 4. Commit both content/ and compiled public/data/
git add content/ public/data/
git commit -m "feat(content): add Khaybar event to muhammad-sirah"
git push -u origin content/add-khaybar-event
```

Then open a Pull Request against `main`. GitHub Actions (`pr-validate.yml`) will automatically verify:
- JSON syntax & kebab-case filename-to-ID matching
- Valid latitude (`-90..90`) & longitude (`-180..180`)
- Referential integrity (`placeId`, `peopleIds[]`, `sourceId`, `relations[].personId`, `links[].from/to`, `storyFiles`)
- Complete English (`en`) and Indonesian (`id`) fields
- Every contested event (`confidence: 2`) provides a clear `disputed` reason
- Compiled `public/data/` is freshly synced with `content/`

---

## Editorial & Content Standards (Aturan Konten)

1. **Respectful Tone:** Preserve traditional honorifics (e.g., `ﷺ`) and neutral, respectful language across all traditions and eras.
2. **Never Invent Citations:** Never fabricate hadith numbers, verse quotes, or page numbers. Cite the work and general section and append `(verify)` until reviewed by a qualified specialist.
3. **Approximate Dates:** Clearly mark approximate calendar conversions (e.g., `c. 622 CE (1 AH, approximate)` / `sek. 622 M (1 H, perkiraan)`).
4. **Confidence Levels Are Editorial:**
   - `0` — Well-attested / *Terkonfirmasi kuat*
   - `1` — Traditional account / *Riwayat tradisional*
   - `2` — Contested / *Diperdebatkan* (MUST fill in `disputed` explaining classical & modern academic viewpoints)
5. **Keep Timelines Short, Put Detail in `.md`:** Keep `summary` to 1–2 concise sentences for scannable map & timeline views; write full multi-paragraph historical narratives in `<file>.en.md` and `<file>.id.md`.
