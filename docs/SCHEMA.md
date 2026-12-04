# Chronos Flexible Content Schema Reference

Every entity in `content/` is validated against `schema/*.schema.json` by `npm run validate`.

## 1. Place (`content/places/<id>.json`)
Define each location once; reuse across any event or topic via `placeId`.
```json
{
  "id": "mecca",
  "lat": 21.42,
  "lng": 39.83,
  "names": { "en": "Mecca", "id": "Makkah" }
}
```

## 2. Source (`content/sources/<id>.json`)
Define books, primary texts, or archives once; cite via `sourceId` with per-event `section` and optional `url` override.
```json
{
  "id": "ibn-ishaq-sirah",
  "kind": "Early biography",
  "title": "Ibn Ishaq / Ibn Hisham, al-Sirah al-Nabawiyyah",
  "publisher": "trans. A. Guillaume, Oxford University Press (Book)",
  "century": "8th–9th c. CE",
  "url": "https://archive.org/details/TheLifeOfMohammedGuillaume"
}
```

## 3. Person Biography (`content/people/<id>.json`)
One dedicated file per historical figure, connected to other people via `relations[].personId`.
```json
{
  "id": "abu-bakr",
  "name": "Abu Bakr",
  "lifespan": { "en": "c. 573–634 CE", "id": "sek. 573–634 M" },
  "role": { "en": "Closest Companion & First Caliph", "id": "Sahabat Terdekat & Khalifah Pertama" },
  "bio": { "en": "Short biography...", "id": "Biografi singkat..." },
  "relations": [
    { "personId": "muhammad-pbuh", "relation": { "en": "Closest companion", "id": "Sahabat terdekat" } }
  ],
  "references": [
    {
      "sourceId": "sahih-bukhari",
      "section": "Book of Virtues of the Companions",
      "locator": "Sahih al-Bukhari #3654",
      "edition": "Sunnah.com",
      "verified": true,
      "url": "https://sunnah.com/bukhari:3654"
    }
  ]
}
```

## 4. Event (`content/topics/<topic>/events/<NN>-<id>.json` + `.en.md` / `.id.md`)
Keep `summary` crisp (1–2 sentences) for the timeline; place long multi-paragraph stories in Markdown files referenced via `storyFiles`.
```json
{
  "id": "hij",
  "year": 622,
  "placeId": "medina",
  "peopleIds": ["muhammad-pbuh", "abu-bakr", "ali-ibn-abi-talib"],
  "confidence": 0,
  "i18n": {
    "en": {
      "displayDate": "c. September 622 CE (1 AH, approximate)",
      "title": "The Hijrah (Migration to Medina)",
      "summary": "Short 1–2 sentence overview for timeline & map cards.",
      "disputed": null,
      "historiographyNote": "Optional academic/historiographical context."
    },
    "id": {
      "displayDate": "sek. September 622 M (1 H, perkiraan)",
      "title": "Hijrah ke Madinah",
      "summary": "Ringkasan 1–2 kalimat untuk kartu linimasa & peta.",
      "disputed": null,
      "historiographyNote": "Catatan historiografi opsional."
    }
  },
  "storyFiles": {
    "en": "14-hij.en.md",
    "id": "14-hij.id.md"
  },
  "sources": [
    {
      "sourceId": "quran",
      "section": "Surah al-Tawbah (reference to the Cave)",
      "locator": "QS 9:40",
      "edition": "Quran.com",
      "verified": true,
      "url": "https://quran.com/9/40",
      "reliabilityNote": "Direct contemporary scriptural allusion."
    }
  ]
}
```

## 5. Links (`content/topics/<topic>/links.json`)
Explicit cause-and-effect or thematic connections with supporting source citations.
```json
[
  {
    "from": "hud",
    "to": "mec",
    "type": "cause",
    "label": { "en": "truce broken, led to", "id": "gencatan dilanggar, memicu" },
    "note": { "en": "Violation of the truce triggered the march on Mecca.", "id": "Pelanggaran gencatan memicu pergerakan ke Makkah." },
    "sources": [
      {
        "sourceId": "sahih-bukhari",
        "section": "Book of Maghazi, Conquest of Mecca",
        "locator": "Sahih al-Bukhari #4276; #4280; #4287",
        "edition": "Sunnah.com",
        "verified": true,
        "url": "https://sunnah.com/bukhari:4276"
      }
    ]
  }
]
```

## 6. Optional Family Tree (`content/topics/<topic>/family-tree.json`)
Add an optional `family-tree.json` (validated against `schema/family-tree.schema.json`) with `generations`, `nodes` (`personId` or inline `name` + `role`), `edges` (`parent`, `spouse`, `foster`, `kin`), and `sources[]`. Chronos automatically enables the **Family Tree / Silsilah Keluarga** view for any topic that provides it.
