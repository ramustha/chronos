import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const root = path.resolve(import.meta.dirname, "..");

function detectTargetBranch() {
  if (process.env.CHRONOS_BRANCH) return process.env.CHRONOS_BRANCH;
  if (process.env.GITHUB_BASE_REF) return process.env.GITHUB_BASE_REF;
  if (process.env.GITHUB_REF_NAME && process.env.GITHUB_REF_TYPE === "branch") {
    return process.env.GITHUB_REF_NAME;
  }
  try {
    const sym = execSync("git symbolic-ref --short refs/remotes/origin/HEAD", {
      cwd: root,
      stdio: ["ignore", "pipe", "ignore"]
    })
      .toString()
      .trim();
    if (sym.startsWith("origin/")) return sym.slice("origin/".length);
  } catch {
    // fallback to current local branch
  }
  try {
    const cur = execSync("git rev-parse --abbrev-ref HEAD", {
      cwd: root,
      stdio: ["ignore", "pipe", "ignore"]
    })
      .toString()
      .trim();
    if (cur && cur !== "HEAD") return cur;
  } catch {
    // ignore
  }
  return "main";
}
const contentDir = path.join(root, "content");
const outDir = path.join(root, "public", "data");
const REPO_NAME = "ramustha/chronos";
const TARGET_BRANCH = detectTargetBranch();

function githubEditUrl(relPath) {
  return `https://github.com/${REPO_NAME}/edit/${TARGET_BRANCH}/${relPath}`;
}

function githubTreeUrl(relPath) {
  return `https://github.com/${REPO_NAME}/tree/${TARGET_BRANCH}/${relPath}`;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function writeJson(rel, obj) {
  const full = path.join(outDir, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, JSON.stringify(obj, null, 2) + "\n", "utf8");
}

function loadMap(dir) {
  const map = new Map();
  if (!fs.existsSync(dir)) return map;
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".json")).sort()) {
    const data = readJson(path.join(dir, f));
    map.set(data.id, data);
  }
  return map;
}

function readMarkdownParagraphs(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return [];
  return fs
    .readFileSync(filePath, "utf8")
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.replace(/\r?\n/g, " ").trim())
    .filter(Boolean);
}

function hydrateSource(ref, sourcesMap) {
  const base = sourcesMap.get(ref.sourceId);
  return {
    sourceId: ref.sourceId,
    editUrl: ref.sourceId ? githubEditUrl(`content/sources/${ref.sourceId}.json`) : null,
    kind: base?.kind || "Source",
    name: ref.section || base?.title || ref.sourceId,
    locator: ref.locator || null,
    edition: ref.edition || null,
    verified: Boolean(ref.verified),
    url: ref.url !== undefined ? ref.url : (base?.url || null),
    publisher: base?.publisher || null,
    century: base?.century || null,
    reliabilityNote: ref.reliabilityNote || null
  };
}

const placesMap = loadMap(path.join(contentDir, "places"));
const sourcesMap = loadMap(path.join(contentDir, "sources"));
const peopleMap = loadMap(path.join(contentDir, "people"));

const topicsDir = path.join(contentDir, "topics");
const topicRecords = fs
  .readdirSync(topicsDir)
  .filter((d) => fs.statSync(path.join(topicsDir, d)).isDirectory())
  .map((id) => ({ id, dir: path.join(topicsDir, id), meta: readJson(path.join(topicsDir, id, "topic.json")) }))
  .sort((a, b) => (a.meta.order ?? 999) - (b.meta.order ?? 999) || a.id.localeCompare(b.id));

const manifestEntries = [];
const idBundle = {};

for (const { id: topicId, dir: tDir, meta } of topicRecords) {
  const eventsDir = path.join(tDir, "events");
  const eventFiles = fs
    .readdirSync(eventsDir)
    .filter((f) => f.endsWith(".json"))
    .sort();

  const enEvents = [];
  const idEvents = {};
  const topicPersonIds = new Set();

  for (const f of eventFiles) {
    const rawEv = readJson(path.join(eventsDir, f));
    const place = placesMap.get(rawEv.placeId);
    const enPeopleNames = (rawEv.peopleIds || []).map((pid) => {
      topicPersonIds.add(pid);
      return peopleMap.get(pid)?.name || pid;
    });

    const enLong = rawEv.storyFiles?.en
      ? readMarkdownParagraphs(path.join(eventsDir, rawEv.storyFiles.en))
      : [];
    const idLong = rawEv.storyFiles?.id
      ? readMarkdownParagraphs(path.join(eventsDir, rawEv.storyFiles.id))
      : [];

    const enEv = {
      id: rawEv.id,
      sourceFile: f,
      editUrl: githubEditUrl(`content/topics/${topicId}/events/${f}`),
      placeEditUrl: rawEv.placeId ? githubEditUrl(`content/places/${rawEv.placeId}.json`) : null,
      storyEditUrls: {
        en: rawEv.storyFiles?.en
          ? githubEditUrl(`content/topics/${topicId}/events/${rawEv.storyFiles.en}`)
          : null,
        id: rawEv.storyFiles?.id
          ? githubEditUrl(`content/topics/${topicId}/events/${rawEv.storyFiles.id}`)
          : null
      },
      year: rawEv.year,
      endYear: rawEv.endYear ?? null,
      placeId: rawEv.placeId,
      peopleIds: rawEv.peopleIds || [],
      displayDate: rawEv.i18n.en.displayDate,
      title: rawEv.i18n.en.title,
      place: place?.names?.en || rawEv.placeId,
      lat: place?.lat ?? 0,
      lng: place?.lng ?? 0,
      who: enPeopleNames,
      summary: rawEv.i18n.en.summary,
      confidence: rawEv.confidence,
      disputed: rawEv.i18n.en.disputed ?? null,
      historiographyNote: rawEv.i18n.en.historiographyNote ?? null,
      sources: (rawEv.sources || []).map((s) => hydrateSource(s, sourcesMap))
    };
    if (enLong.length > 0) enEv.longStory = enLong;
    enEvents.push(enEv);

    const idEv = {
      displayDate: rawEv.i18n.id.displayDate,
      title: rawEv.i18n.id.title,
      place: place?.names?.id || place?.names?.en || rawEv.placeId,
      summary: rawEv.i18n.id.summary,
      disputed: rawEv.i18n.id.disputed ?? null,
      historiographyNote: rawEv.i18n.id.historiographyNote ?? null
    };
    if (idLong.length > 0) idEv.longStory = idLong;
    idEvents[rawEv.id] = idEv;
  }

  // Hydrate people biographies referenced by this topic
  const enPeople = {};
  const idPeople = {};
  for (const pid of topicPersonIds) {
    const p = peopleMap.get(pid);
    if (!p) continue;
    enPeople[p.name] = {
      id: p.id,
      editUrl: githubEditUrl(`content/people/${p.id}.json`),
      role: p.role?.en || "",
      lifespan: p.lifespan?.en || "",
      bio: p.bio?.en || "",
      relations: (p.relations || []).map((r) => ({
        name: peopleMap.get(r.personId)?.name || r.personId,
        relation: r.relation?.en || ""
      })),
      references: (p.references || []).map((ref) => hydrateSource(ref, sourcesMap))
    };
    idPeople[p.name] = {
      role: p.role?.id || p.role?.en || "",
      lifespan: p.lifespan?.id || p.lifespan?.en || "",
      bio: p.bio?.id || p.bio?.en || "",
      relations: (p.relations || []).map((r) => ({
        name: peopleMap.get(r.personId)?.name || r.personId,
        relation: r.relation?.id || r.relation?.en || ""
      }))
    };
  }

  // Hydrate links
  const rawLinks = fs.existsSync(path.join(tDir, "links.json"))
    ? readJson(path.join(tDir, "links.json"))
    : [];
  const enLinks = [];
  const idLinks = {};
  for (const l of rawLinks) {
    enLinks.push({
      from: l.from,
      to: l.to,
      type: l.type || "cause",
      editUrl: githubEditUrl(`content/topics/${topicId}/links.json`),
      label: l.label?.en || "",
      note: l.note?.en || null,
      sources: (l.sources || []).map((s) => hydrateSource(s, sourcesMap))
    });
    idLinks[`${l.from}->${l.to}`] = {
      label: l.label?.id || l.label?.en || "",
      note: l.note?.id || l.note?.en || null
    };
  }

  // Optional family tree
  const ftPath = path.join(tDir, "family-tree.json");
  let enFamilyTree = null;
  let idFamilyTree = null;
  if (fs.existsSync(ftPath)) {
    const rawFt = readJson(ftPath);
    const ftEditUrl = githubEditUrl(`content/topics/${topicId}/family-tree.json`);
    enFamilyTree = {
      editUrl: ftEditUrl,
      rootNodeId: rawFt.rootNodeId || null,
      title: rawFt.title.en,
      subtitle: rawFt.subtitle.en,
      note: rawFt.note?.en || null,
      generations: rawFt.generations.map((g) => ({
        id: g.id,
        layout: g.layout || "row",
        confidence: g.confidence ?? null,
        sourceNote: g.sourceNote?.en || null,
        label: g.label.en
      })),
      nodes: rawFt.nodes.map((n) => {
        const p = n.personId ? peopleMap.get(n.personId) : null;
        return {
          id: n.id,
          generationId: n.generationId,
          personId: n.personId || null,
          personName: p?.name || null,
          name: n.name || p?.name || n.id,
          highlight: Boolean(n.highlight),
          role: n.role?.en || p?.role?.en || "",
          lifespan: n.lifespan?.en || p?.lifespan?.en || "",
          badge: n.badge?.en || null,
          note: n.note?.en || null
        };
      }),
      edges: (rawFt.edges || []).map((e) => ({
        from: e.from,
        to: e.to,
        type: e.type,
        label: e.label?.en || null
      })),
      sources: (rawFt.sources || []).map((s) => hydrateSource(s, sourcesMap))
    };

    idFamilyTree = {
      title: rawFt.title.id || rawFt.title.en,
      subtitle: rawFt.subtitle.id || rawFt.subtitle.en,
      note: rawFt.note?.id || rawFt.note?.en || null,
      generations: rawFt.generations.map((g) => ({
        id: g.id,
        layout: g.layout || "row",
        confidence: g.confidence ?? null,
        sourceNote: g.sourceNote?.id || g.sourceNote?.en || null,
        label: g.label.id || g.label.en
      })),
      nodes: Object.fromEntries(
        rawFt.nodes.map((n) => {
          const p = n.personId ? peopleMap.get(n.personId) : null;
          return [
            n.id,
            {
              role: n.role?.id || n.role?.en || p?.role?.id || p?.role?.en || "",
              lifespan: n.lifespan?.id || n.lifespan?.en || p?.lifespan?.id || p?.lifespan?.en || "",
              badge: n.badge?.id || n.badge?.en || null,
              note: n.note?.id || n.note?.en || null
            }
          ];
        })
      ),
      edges: (rawFt.edges || []).map((e) => e.label?.id || e.label?.en || null)
    };
  }

  const topicStartYear = enEvents.length ? Math.min(...enEvents.map((e) => e.year)) : null;
  const topicEndYear = enEvents.length
    ? Math.max(...enEvents.map((e) => (e.endYear != null ? e.endYear : e.year)))
    : null;

  const compiledTopic = {
    id: meta.id,
    editUrl: githubEditUrl(`content/topics/${topicId}/topic.json`),
    contributeUrl: githubTreeUrl(`content/topics/${topicId}`),
    title: meta.title.en,
    subtitle: meta.subtitle.en,
    category: meta.category.en,
    region: meta.region?.en || null,
    trackColor: meta.trackColor || null,
    startYear: topicStartYear,
    endYear: topicEndYear,
    eraLabel: meta.eraLabel.en,
    dateNote: meta.dateNote.en,
    verificationMode: meta.verificationMode || "classical-historical",
    disclaimer: meta.disclaimer.en,
    defaultView: meta.defaultView,
    chapters: meta.chapters.map((ch) => ({
      id: ch.id,
      title: ch.title.en,
      subtitle: ch.subtitle?.en || "",
      startYear: ch.startYear,
      endYear: ch.endYear
    })),
    confidenceLevels: meta.confidenceLevels.map((cl) => ({
      level: cl.level,
      label: cl.label.en,
      description: cl.description.en
    })),
    events: enEvents,
    links: enLinks,
    people: enPeople,
    familyTree: enFamilyTree
  };

  writeJson(`${topicId}.json`, compiledTopic);

  idBundle[topicId] = {
    title: meta.title.id,
    subtitle: meta.subtitle.id,
    category: meta.category.id,
    region: meta.region?.id || null,
    eraLabel: meta.eraLabel.id,
    dateNote: meta.dateNote.id,
    disclaimer: meta.disclaimer.id,
    chapters: meta.chapters.map((ch) => ({
      id: ch.id,
      title: ch.title.id,
      subtitle: ch.subtitle?.id || "",
      startYear: ch.startYear,
      endYear: ch.endYear
    })),
    confidenceLevels: meta.confidenceLevels.map((cl) => ({
      level: cl.level,
      label: cl.label.id,
      description: cl.description.id
    })),
    links: idLinks,
    events: idEvents,
    people: idPeople,
    familyTree: idFamilyTree
  };

  manifestEntries.push({
    id: meta.id,
    title: meta.title.en,
    subtitle: meta.subtitle.en,
    category: meta.category.en,
    region: meta.region || null,
    trackColor: meta.trackColor || null,
    startYear: topicStartYear,
    endYear: topicEndYear,
    eraLabel: meta.eraLabel.en,
    file: `public/data/${topicId}.json`
  });
}

// Also export shared registries + active GitHub repo/branch & direct edit URLs
writeJson("registry.json", {
  repo: {
    name: REPO_NAME,
    branch: TARGET_BRANCH,
    contentUrl: githubTreeUrl("content")
  },
  places: [...placesMap.values()].map((p) => ({
    ...p,
    editUrl: githubEditUrl(`content/places/${p.id}.json`)
  })),
  sources: [...sourcesMap.values()].map((s) => ({
    ...s,
    editUrl: githubEditUrl(`content/sources/${s.id}.json`)
  })),
  people: [...peopleMap.values()].map((p) => ({
    id: p.id,
    name: p.name,
    role: p.role,
    lifespan: p.lifespan,
    editUrl: githubEditUrl(`content/people/${p.id}.json`)
  }))
});

writeJson("manifest.json", {
  defaultDatasetId: manifestEntries[0]?.id || "muhammad-sirah",
  datasets: manifestEntries
});

writeJson("i18n/id.json", idBundle);
console.log(`Built ${manifestEntries.length} compiled topic bundles + registry.json + i18n/id.json into public/data/`);
