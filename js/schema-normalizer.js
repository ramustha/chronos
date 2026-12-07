const DEFAULT_CONFIDENCE_LEVELS = [
  {
    level: 0,
    label: "Well-attested",
    description: "Broadly corroborated across multiple independent sources."
  },
  {
    level: 1,
    label: "Traditional account",
    description: "Preserved in primary traditional or narrative sources; some details may vary."
  },
  {
    level: 2,
    label: "Contested",
    description: "Dating, authenticity, or key details are disputed across sources or scholarship."
  }
];

export function formatYear(year) {
  if (typeof year !== "number" || Number.isNaN(year)) return "";
  if (year < 0) return `${Math.abs(year)} BCE`;
  return `${year} CE`;
}

function normalizeSource(src) {
  if (Array.isArray(src)) {
    return {
      kind: String(src[0] || "Source"),
      name: String(src[1] || "Unnamed source"),
      url: null,
      publisher: null,
      century: null,
      reliabilityNote: null
    };
  }
  return {
    sourceId: src?.sourceId || null,
    editUrl: src?.editUrl || null,
    kind: String(src?.kind || src?.type || "Source"),
    name: String(src?.name || src?.title || "Unnamed source"),
    locator: src?.locator || null,
    edition: src?.edition || null,
    verified: src?.verified !== undefined ? Boolean(src.verified) : null,
    url: src?.url || null,
    publisher: src?.publisher || null,
    century: src?.century || null,
    reliabilityNote: src?.reliabilityNote || src?.note || null
  };
}

function normalizeEvent(raw, index) {
  const lat = Number(raw.lat ?? raw.la);
  const lng = Number(raw.lng ?? raw.ln);
  const year = Number(raw.year ?? raw.y);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new Error(`Event "${raw.id || index}" has invalid coordinates.`);
  }
  if (!Number.isFinite(year)) {
    throw new Error(`Event "${raw.id || index}" has invalid year.`);
  }

  const confidence = Number(raw.confidence ?? raw.c ?? 1);
  const clampedConfidence = [0, 1, 2].includes(confidence) ? confidence : 1;

  return {
    id: String(raw.id || `evt-${index + 1}`),
    sourceFile: raw.sourceFile || null,
    editUrl: raw.editUrl || null,
    placeEditUrl: raw.placeEditUrl || null,
    storyEditUrls: raw.storyEditUrls || null,
    year,
    endYear: raw.endYear != null && Number.isFinite(Number(raw.endYear)) ? Number(raw.endYear) : null,
    placeId: raw.placeId || null,
    peopleIds: Array.isArray(raw.peopleIds) ? raw.peopleIds.map(String) : [],
    displayDate: String(raw.displayDate ?? raw.d ?? formatYear(year)),
    title: String(raw.title ?? raw.t ?? `Event ${index + 1}`),
    place: String(raw.place ?? raw.w ?? "Unknown location"),
    origLat: lat,
    origLng: lng,
    lat,
    lng,
    who: Array.isArray(raw.who) ? raw.who.map(String).filter(Boolean) : [],
    summary: String(raw.summary ?? raw.s ?? ""),
    longStory: Array.isArray(raw.longStory)
      ? raw.longStory.map(String).filter(Boolean)
      : raw.longStory
        ? [String(raw.longStory)]
        : [],
    confidence: clampedConfidence,
    disputed: raw.disputed ? String(raw.disputed) : null,
    historiographyNote: raw.historiographyNote ? String(raw.historiographyNote) : null,
    sources: Array.isArray(raw.sources ?? raw.src)
      ? (raw.sources ?? raw.src).map(normalizeSource)
      : []
  };
}

// Spread co-located events in a 0.04° spiral so stacked markers stay individually clickable
function applySpiralNudge(events, stepDeg = 0.04) {
  const buckets = new Map();
  for (const ev of events) {
    const key = `${ev.origLat.toFixed(2)},${ev.origLng.toFixed(2)}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(ev);
  }

  for (const group of buckets.values()) {
    if (group.length <= 1) continue;
    group.forEach((ev, idx) => {
      if (idx === 0) return;
      const angle = idx * 2.399963229728653; // golden angle in radians
      const radius = stepDeg * Math.sqrt(idx);
      ev.lat = Number((ev.origLat + radius * Math.cos(angle)).toFixed(4));
      ev.lng = Number((ev.origLng + radius * Math.sin(angle)).toFixed(4));
    });
  }
}

export function normalizeDataset(raw) {
  if (!raw || typeof raw !== "object") {
    throw new Error("Dataset must be a JSON object.");
  }

  const rawEvents = Array.isArray(raw) ? raw : raw.events;
  if (!Array.isArray(rawEvents) || rawEvents.length === 0) {
    throw new Error("Dataset must include a non-empty 'events' array.");
  }

  const events = rawEvents.map(normalizeEvent);
  events.sort((a, b) => a.year - b.year);
  events.forEach((ev, i) => {
    ev.order = i;
    ev.placeKey = `${ev.origLat.toFixed(2)},${ev.origLng.toFixed(2)}`;
  });
  applySpiralNudge(events, 0.09);

  const minYear = events[0].year;
  const maxYear = events[events.length - 1].year;

  const chapters = Array.isArray(raw.chapters) && raw.chapters.length > 0
    ? raw.chapters.map((ch, idx) => ({
        id: String(ch.id || `ch-${idx + 1}`),
        title: String(ch.title || `Chapter ${idx + 1}`),
        subtitle: String(ch.subtitle || ""),
        startYear: Number(ch.startYear ?? minYear),
        endYear: Number(ch.endYear ?? maxYear)
      }))
    : [
        {
          id: "ch-all",
          title: String(raw.title || "Chronological Overview"),
          subtitle: String(raw.subtitle || ""),
          startYear: minYear,
          endYear: maxYear
        }
      ];

  for (const ev of events) {
    const match = chapters.find((ch) => ev.year >= ch.startYear && ev.year <= ch.endYear);
    ev.chapterId = (match || chapters[chapters.length - 1]).id;
  }

  const eventById = new Map(events.map((ev) => [ev.id, ev]));

  // Build explicit cause/related links and chronological sequence links
  const explicitLinks = Array.isArray(raw.links)
    ? raw.links
        .filter((l) => eventById.has(l.from) && eventById.has(l.to))
        .map((l) => ({
          from: l.from,
          to: l.to,
          type: l.type === "cause" || l.type === "related" ? l.type : "sequence",
          editUrl: l.editUrl || null,
          label: String(l.label || l.type || "linked to"),
          note: l.note ? String(l.note) : null,
          sources: Array.isArray(l.sources) ? l.sources.map(normalizeSource) : []
        }))
    : [];

  const sequenceLinks = [];
  for (let i = 0; i < events.length - 1; i++) {
    sequenceLinks.push({
      from: events[i].id,
      to: events[i + 1].id,
      type: "sequence",
      label: "next in timeline"
    });
  }

  const peopleCounts = new Map();
  const placeSet = new Set();
  const sourceKindSet = new Set();

  for (const ev of events) {
    placeSet.add(ev.place);
    for (const person of ev.who) {
      peopleCounts.set(person, (peopleCounts.get(person) || 0) + 1);
    }
    for (const src of ev.sources) {
      sourceKindSet.add(src.kind);
    }
  }

  const avgLat = events.reduce((s, e) => s + e.origLat, 0) / events.length;
  const avgLng = events.reduce((s, e) => s + e.origLng, 0) / events.length;

  const confidenceLevels = Array.isArray(raw.confidenceLevels) && raw.confidenceLevels.length === 3
    ? raw.confidenceLevels
    : DEFAULT_CONFIDENCE_LEVELS;

  const peopleProfiles = {};
  if (raw.people && typeof raw.people === "object") {
    for (const [name, p] of Object.entries(raw.people)) {
      if (!p || typeof p !== "object") continue;
      peopleProfiles[name] = {
        id: p.id ? String(p.id) : null,
        editUrl: p.editUrl ? String(p.editUrl) : null,
        role: p.role ? String(p.role) : "",
        lifespan: p.lifespan ? String(p.lifespan) : "",
        bio: p.bio ? String(p.bio) : "",
        relations: Array.isArray(p.relations)
          ? p.relations
              .filter((r) => r?.name)
              .map((r) => ({ name: String(r.name), relation: String(r.relation || "") }))
          : [],
        references: Array.isArray(p.references)
          ? p.references.map(normalizeSource)
          : []
      };
    }
  }

  return {
    id: String(raw.id || "custom-dataset"),
    editUrl: raw.editUrl || null,
    contributeUrl: raw.contributeUrl || null,
    title: String(raw.title || "Custom Historical Timeline"),
    subtitle: String(raw.subtitle || `${events.length} geo-located events`),
    category: String(raw.category || "Custom Dataset"),
    region: raw.region ? String(raw.region) : null,
    trackColor: raw.trackColor ? String(raw.trackColor) : null,
    startYear: raw.startYear != null ? Number(raw.startYear) : minYear,
    endYear: raw.endYear != null ? Number(raw.endYear) : maxYear,
    eraLabel: String(raw.eraLabel || `${formatYear(minYear)}–${formatYear(maxYear)}`),
    dateNote: String(raw.dateNote || "Verify historical dates against primary sources."),
    verificationMode: raw.verificationMode || "classical-historical",
    disclaimer: String(
      raw.disclaimer ||
        "Confidence ratings are editorial indicators for exploration and not a formal scholarly verdict."
    ),
    defaultView: raw.defaultView || {
      lat: Number(avgLat.toFixed(2)),
      lng: Number(avgLng.toFixed(2)),
      altitude: 1.7
    },
    chapters,
    peopleProfiles,
    familyTree: raw.familyTree
      ? {
          ...raw.familyTree,
          sources: Array.isArray(raw.familyTree.sources)
            ? raw.familyTree.sources.map(normalizeSource)
            : []
        }
      : null,
    confidenceLevels,
    i18n: raw.i18n && typeof raw.i18n === "object" ? raw.i18n : null,
    events,
    eventById,
    explicitLinks,
    sequenceLinks,
    allLinks: [...sequenceLinks, ...explicitLinks],
    facets: {
      minYear,
      maxYear,
      people: [...peopleCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
      peopleCounts,
      places: [...placeSet].sort((a, b) => a.localeCompare(b)),
      sourceKinds: [...sourceKindSet].sort((a, b) => a.localeCompare(b))
    }
  };
}

export function createStarterTemplate() {
  return {
    id: "my-topic-id",
    title: "My Historical Topic or Person",
    subtitle: "Short description of the geographic timeline",
    category: "Custom Topic",
    eraLabel: "1900–1950 CE",
    dateNote: "Dates are in the Gregorian calendar.",
    verificationMode: "mixed",
    disclaimer: "Confidence ratings are editorial indicators and not a formal scholarly verdict.",
    defaultView: { lat: 25, lng: 10, altitude: 2.0 },
    events: [
      {
        id: "evt-1",
        year: 1900,
        displayDate: "c. 1900 CE",
        title: "Opening Milestone",
        place: "London, UK",
        lat: 51.507,
        lng: -0.128,
        who: ["Key Figure A"],
        summary: "Describe what happened at this place and time.",
        confidence: 0,
        disputed: null,
        historiographyNote: null,
        sources: [
          {
            kind: "Archive",
            name: "Primary archival document or book",
            url: "https://example.org/source",
            publisher: "Publisher name",
            century: "20th c.",
            reliabilityNote: "Corroborated by contemporary records."
          }
        ]
      },
      {
        id: "evt-2",
        year: 1925,
        displayDate: "c. 1925 CE (date debated)",
        title: "Second Turning Point",
        place: "Cairo, Egypt",
        lat: 30.044,
        lng: 31.236,
        who: ["Key Figure A", "Collaborator B"],
        summary: "Describe the follow-up event and why it connects to the first.",
        confidence: 2,
        disputed: "Exact month and location details differ between two early accounts.",
        historiographyNote: "Later historians reconciled the two accounts using correspondence.",
        sources: [
          {
            kind: "Biography",
            name: "Biographical work — Chapter 3 (verify)",
            url: null,
            publisher: null,
            century: "20th c.",
            reliabilityNote: "Written two decades after the event."
          }
        ]
      }
    ],
    links: [
      {
        from: "evt-1",
        to: "evt-2",
        type: "cause",
        label: "directly led to"
      }
    ]
  };
}
