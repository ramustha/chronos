---
name: chronos-content
description: Create new Chronos historical topics/stories or edit existing events, biographies, places, sources, and cause links in content/ with bilingual EN/ID parity, schema validation, and compiled public/data/ output.
---

# Chronos Content Authoring Skill

Use this skill whenever the user asks to **add a new historical story/topic**, **add or edit events**, **update biographies (`people/`)**, **add places or books (`places/`, `sources/`)**, or **modify cause links (`links.json`)** in Chronos.

> **Core invariant:** Never hand-edit `public/data/*.json` or `dist/`. Always author in `content/`, then run `npm run check && npm run build:site`.

---

## Step 1: Inspect Existing Shared Entities First

Before creating any place, source, or person, check what already exists so IDs are reused cleanly:

```bash
ls content/places content/sources content/people content/topics
```

---

## Step 2: Author Modular Files in `content/`

### 1. Place (`content/places/<place-id>.json`)
```json
{
  "id": "khaybar",
  "lat": 25.699,
  "lng": 39.295,
  "names": {
    "en": "Khaybar",
    "id": "Khaibar"
  }
}
```

### 2. Source / Book (`content/sources/<source-id>.json`)
```json
{
  "id": "ibn-hajar-fath",
  "kind": "Hadith commentary",
  "title": "Ibn Hajar al-Asqalani, Fath al-Bari",
  "publisher": "Classical commentary tradition",
  "century": "15th c. CE",
  "url": null
}
```
*Rule:* Never invent specific hadith numbers, verse quotes, or page numbers. Cite work + section + `(verify)` if unverified.

### 3. Person Biography (`content/people/<person-id>.json`)
```json
{
  "id": "example-figure",
  "name": "Example Figure",
  "lifespan": {
    "en": "c. 580–640 CE (approximate)",
    "id": "sek. 580–640 M (perkiraan)"
  },
  "role": {
    "en": "Concise Role",
    "id": "Peran Singkat"
  },
  "bio": {
    "en": "2–4 sentence concise biography.",
    "id": "Biografi singkat 2–4 kalimat."
  },
  "relations": [
    {
      "personId": "muhammad-pbuh",
      "relation": { "en": "Companion", "id": "Sahabat" }
    }
  ],
  "references": [
    {
      "sourceId": "ibn-ishaq-sirah",
      "section": "al-Sirah al-Nabawiyyah",
      "locator": "pp. 69–689 (complete Sirah)",
      "edition": "Oxford trans. A. Guillaume (1955)",
      "verified": true
    }
  ]
}
```

### 4. Topic Metadata (`content/topics/<topic-id>/topic.json`)
Must include `id` (matching folder name), `order`, `defaultView`, `chapters[]`, and **exactly 3** `confidenceLevels` (`0`, `1`, `2`). Copy `content/topics/ibn-battuta/topic.json` or `content/topics/spaceflight-milestones/topic.json` as a starting template.

### 5. Event (`content/topics/<topic-id>/events/<NN>-<event-id>.json` + `.en.md` / `.id.md`)
- Keep `summary` to **1–2 concise sentences** so cards and timelines remain scannable.
- Put long multi-paragraph historical narratives in `<NN>-<event-id>.en.md` and `<NN>-<event-id>.id.md` (separated by blank lines between paragraphs).
- If `confidence` is `2` (Contested), `i18n.en.disputed` and `i18n.id.disputed` are **mandatory** and must explain both traditional and academic perspectives neutrally.

```json
{
  "id": "evt-slug",
  "year": 628,
  "placeId": "khaybar",
  "peopleIds": ["muhammad-pbuh", "ali-ibn-abi-talib"],
  "confidence": 0,
  "i18n": {
    "en": {
      "displayDate": "c. 628 CE (7 AH, approximate)",
      "title": "Event Title",
      "summary": "1–2 sentence scannable summary.",
      "disputed": null,
      "historiographyNote": null
    },
    "id": {
      "displayDate": "sek. 628 M (7 H, perkiraan)",
      "title": "Judul Peristiwa",
      "summary": "Ringkasan padat 1–2 kalimat.",
      "disputed": null,
      "historiographyNote": null
    }
  },
  "storyFiles": {
    "en": "24-evt-slug.en.md",
    "id": "24-evt-slug.id.md"
  },
  "sources": [
    {
      "sourceId": "sahih-bukhari",
      "section": "Book of Maghazi — Khaybar",
      "locator": "Sahih al-Bukhari #4210",
      "edition": "Sunnah.com",
      "verified": true,
      "url": "https://sunnah.com/bukhari:4210"
    }
  ]
}
```

### 6. Cause Links (`content/topics/<topic-id>/links.json`)
```json
[
  {
    "from": "prev-event-id",
    "to": "next-event-id",
    "type": "cause",
    "label": { "en": "led to", "id": "memicu" },
    "note": { "en": "Short explanation.", "id": "Penjelasan singkat." },
    "sources": [
      {
        "sourceId": "ibn-ishaq-sirah",
        "section": "Relevant chapter",
        "locator": "Chapter / section (verify edition page)",
        "edition": "Oxford trans. A. Guillaume (1955)",
        "verified": false
      }
    ]
  }
]
```

### 7. Optional Family / Relationship Tree (`content/topics/<topic-id>/family-tree.json`)
If a topic benefits from a genealogy or lineage view (validated against `schema/family-tree.schema.json`), add `family-tree.json` with `generations` (`"row"` or `"chain"`), `nodes` (referencing `personId` when in `content/people/` or inline `name` + `role`), `edges` (`parent`, `spouse`, `foster`, `kin`), and `sources[]` (`locator`, `verified`). Chronos automatically shows the **Family Tree / Silsilah Keluarga** view when present and hides it when absent.

---

## Step 3: Inline Tokoh Linking Check

Chronos automatically turns names from `peopleIds` inside event titles, summaries, and `.md` narratives into clickable Biography Popup links. If the prose uses a localized spelling different from `person.name` (e.g. `Ibnu Batutah` for `Ibn Battuta`), add the localized alias to `PERSON_TEXT_ALIASES` in `js/app.js`.

---

## Step 4: Validate, Compile, and Preview

Always run both validation/compilation and static-site build before finishing:

```bash
npm run check
npm run build:site
git diff --exit-code public/data/ || true   # confirm compiled bundles updated cleanly
```

For UI/map verification, serve `dist/` locally (`python3 -m http.server 8091 --directory dist`) and confirm:
- Event appears in the right chapter and map coordinate.
- Switching `ID ↔ EN` updates title, summary, long story, and person biographies cleanly.
- Zero console errors and zero broken source/bio links.

---

## Step 5: PR Checklist

- Work on a feature branch (never commit directly to `main`, `master`, `develop`, or `release/*`).
- Stage both `content/` changes and compiled `public/data/` changes (plus `js/app.js` if `PERSON_TEXT_ALIASES` was updated).
- Ask the user for explicit approval before pushing or opening/merging a Pull Request.
