import fs from "node:fs";
import path from "node:path";
import { UI_STRINGS } from "../js/i18n.js";
import { checkSchemaDocsSync } from "./sync-schema-docs.mjs";

const root = path.resolve(import.meta.dirname, "..");
const contentDir = path.join(root, "content");
const SLUG_RE = /^[a-z0-9-]+$/;

const errors = [];
function fail(file, msg) {
  errors.push(`${path.relative(root, file)}: ${msg}`);
}

function readJsonStrict(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (err) {
    fail(filePath, `Invalid JSON: ${err.message}`);
    return null;
  }
}

function listJson(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => path.join(dir, f));
}

function assertLangObj(file, obj, label) {
  if (!obj || typeof obj !== "object") {
    fail(file, `${label} must be an { en, id } object`);
    return;
  }
  if (!obj.en || typeof obj.en !== "string") fail(file, `${label}.en is required`);
  if (!obj.id || typeof obj.id !== "string") fail(file, `${label}.id is required`);
}

function validateSourceRef(file, ref, label) {
  if (!sources.has(ref.sourceId)) fail(file, `${label} unknown sourceId "${ref.sourceId}"`);
  if (!ref.section || typeof ref.section !== "string") fail(file, `${label}(${ref.sourceId}) missing section`);
  if (!ref.locator || typeof ref.locator !== "string" || !ref.locator.trim()) {
    fail(file, `${label}(${ref.sourceId}) missing locator (verse, hadith #, page, or sectionRef)`);
  }
  if (typeof ref.verified !== "boolean") {
    fail(file, `${label}(${ref.sourceId}) missing boolean verified flag`);
  }
  if (
    ref.verified === true &&
    ["quran", "sahih-bukhari", "jami-tirmidhi"].includes(ref.sourceId) &&
    !/\d/.test(ref.locator || "")
  ) {
    fail(file, `${label}(${ref.sourceId}) marked verified=true but locator "${ref.locator}" has no verse/hadith number`);
  }
}

// 1. Validate Places
const places = new Map();
for (const file of listJson(path.join(contentDir, "places"))) {
  const p = readJsonStrict(file);
  if (!p) continue;
  const expectedId = path.basename(file, ".json");
  if (p.id !== expectedId) fail(file, `id "${p.id}" must match filename "${expectedId}"`);
  if (!SLUG_RE.test(p.id || "")) fail(file, `id "${p.id}" must be kebab-case`);
  if (typeof p.lat !== "number" || p.lat < -90 || p.lat > 90) fail(file, `invalid lat ${p.lat}`);
  if (typeof p.lng !== "number" || p.lng < -180 || p.lng > 180) fail(file, `invalid lng ${p.lng}`);
  assertLangObj(file, p.names, "names");
  places.set(p.id, p);
}

// 2. Validate Sources
const sources = new Map();
for (const file of listJson(path.join(contentDir, "sources"))) {
  const s = readJsonStrict(file);
  if (!s) continue;
  const expectedId = path.basename(file, ".json");
  if (s.id !== expectedId) fail(file, `id "${s.id}" must match filename "${expectedId}"`);
  if (!SLUG_RE.test(s.id || "")) fail(file, `id "${s.id}" must be kebab-case`);
  if (!s.kind || typeof s.kind !== "string") fail(file, "kind is required");
  if (!s.title || typeof s.title !== "string") fail(file, "title is required");
  sources.set(s.id, s);
}

// 3. Validate People (two-pass for relation integrity)
const people = new Map();
const personFiles = listJson(path.join(contentDir, "people"));
for (const file of personFiles) {
  const p = readJsonStrict(file);
  if (!p) continue;
  const expectedId = path.basename(file, ".json");
  if (p.id !== expectedId) fail(file, `id "${p.id}" must match filename "${expectedId}"`);
  if (!SLUG_RE.test(p.id || "")) fail(file, `id "${p.id}" must be kebab-case`);
  if (!p.name || typeof p.name !== "string") fail(file, "name is required");
  assertLangObj(file, p.role, "role");
  assertLangObj(file, p.bio, "bio");
  people.set(p.id, { file, data: p });
}

for (const { file, data: p } of people.values()) {
  for (const rel of p.relations || []) {
    if (!people.has(rel.personId)) {
      fail(file, `relation references unknown personId "${rel.personId}"`);
    }
    assertLangObj(file, rel.relation, `relation(${rel.personId})`);
  }
  for (const ref of p.references || []) {
    validateSourceRef(file, ref, "reference");
  }
}

// 4. Validate Topics, Events, Markdown Stories & Links
const topicsDir = path.join(contentDir, "topics");
const topicIds = fs.existsSync(topicsDir)
  ? fs
      .readdirSync(topicsDir)
      .filter((d) => fs.statSync(path.join(topicsDir, d)).isDirectory())
      .sort()
  : [];

if (topicIds.length === 0) fail(topicsDir, "At least one topic directory is required");

let totalEvents = 0;
let totalLinks = 0;

for (const topicId of topicIds) {
  const tDir = path.join(topicsDir, topicId);
  const topicFile = path.join(tDir, "topic.json");
  const topic = readJsonStrict(topicFile);
  if (!topic) continue;

  if (topic.id !== topicId) fail(topicFile, `id "${topic.id}" must match folder "${topicId}"`);
  assertLangObj(topicFile, topic.title, "title");
  assertLangObj(topicFile, topic.subtitle, "subtitle");
  assertLangObj(topicFile, topic.disclaimer, "disclaimer");
  if (topic.region) assertLangObj(topicFile, topic.region, "region");
  if (topic.trackColor !== undefined && !/^#[0-9a-fA-F]{6}$/.test(String(topic.trackColor))) {
    fail(topicFile, `invalid trackColor "${topic.trackColor}" (expected #RRGGBB)`);
  }
  if (!Array.isArray(topic.chapters) || topic.chapters.length === 0) {
    fail(topicFile, "chapters must be a non-empty array");
  }
  if (!Array.isArray(topic.confidenceLevels) || topic.confidenceLevels.length !== 3) {
    fail(topicFile, "confidenceLevels must have exactly 3 levels (0, 1, 2)");
  }

  const eventsDir = path.join(tDir, "events");
  const eventIds = new Set();
  for (const evFile of listJson(eventsDir)) {
    const ev = readJsonStrict(evFile);
    if (!ev) continue;
    totalEvents += 1;

    if (!SLUG_RE.test(ev.id || "")) fail(evFile, `invalid event id "${ev.id}"`);
    if (eventIds.has(ev.id)) fail(evFile, `duplicate event id "${ev.id}" in topic "${topicId}"`);
    eventIds.add(ev.id);

    if (typeof ev.year !== "number" || Number.isNaN(ev.year)) fail(evFile, "year must be a number");
    if (ev.endYear !== undefined && ev.endYear !== null) {
      if (typeof ev.endYear !== "number" || Number.isNaN(ev.endYear)) {
        fail(evFile, "endYear must be a number or null");
      } else if (ev.endYear < ev.year) {
        fail(evFile, `endYear (${ev.endYear}) cannot be earlier than year (${ev.year})`);
      }
    }
    if (!places.has(ev.placeId)) fail(evFile, `unknown placeId "${ev.placeId}"`);
    if (![0, 1, 2].includes(ev.confidence)) fail(evFile, `confidence must be 0, 1, or 2`);

    for (const pid of ev.peopleIds || []) {
      if (!people.has(pid)) fail(evFile, `unknown personId "${pid}"`);
    }

    for (const lang of ["en", "id"]) {
      const loc = ev.i18n?.[lang];
      if (!loc) {
        fail(evFile, `missing i18n.${lang}`);
        continue;
      }
      if (!loc.displayDate) fail(evFile, `missing i18n.${lang}.displayDate`);
      if (!loc.title) fail(evFile, `missing i18n.${lang}.title`);
      if (!loc.summary) fail(evFile, `missing i18n.${lang}.summary`);
      if (ev.confidence === 2 && !loc.disputed) {
        fail(evFile, `contested event (confidence 2) must explain why in i18n.${lang}.disputed`);
      }
    }

    if (ev.storyFiles) {
      for (const [lang, relMd] of Object.entries(ev.storyFiles)) {
        const mdPath = path.join(eventsDir, relMd);
        if (!fs.existsSync(mdPath)) {
          fail(evFile, `storyFiles.${lang} references missing file "${relMd}"`);
        } else if (fs.readFileSync(mdPath, "utf8").trim().length === 0) {
          fail(evFile, `storyFiles.${lang} "${relMd}" is empty`);
        }
      }
    }

    if (!Array.isArray(ev.sources) || ev.sources.length === 0) {
      fail(evFile, "every event must cite at least one source");
    } else {
      for (const sRef of ev.sources) {
        validateSourceRef(evFile, sRef, "source");
      }
    }
  }

  const linksFile = path.join(tDir, "links.json");
  if (fs.existsSync(linksFile)) {
    const links = readJsonStrict(linksFile);
    if (Array.isArray(links)) {
      for (const l of links) {
        totalLinks += 1;
        if (!eventIds.has(l.from)) fail(linksFile, `link.from "${l.from}" not found in events`);
        if (!eventIds.has(l.to)) fail(linksFile, `link.to "${l.to}" not found in events`);
        assertLangObj(linksFile, l.label, `link(${l.from}->${l.to}).label`);
        for (const sRef of l.sources || []) {
          validateSourceRef(linksFile, sRef, "link source");
        }
      }
    }
  }

  // Optional topic family tree validation
  const ftFile = path.join(tDir, "family-tree.json");
  if (fs.existsSync(ftFile)) {
    const ft = readJsonStrict(ftFile);
    if (ft && typeof ft === "object") {
      assertLangObj(ftFile, ft.title, "title");
      assertLangObj(ftFile, ft.subtitle, "subtitle");
      if (ft.note) assertLangObj(ftFile, ft.note, "note");

      const genIds = new Set();
      if (!Array.isArray(ft.generations) || ft.generations.length === 0) {
        fail(ftFile, "generations must be a non-empty array");
      } else {
        for (const g of ft.generations) {
          if (!SLUG_RE.test(g.id || "")) fail(ftFile, `invalid generation id "${g.id}"`);
          if (genIds.has(g.id)) fail(ftFile, `duplicate generation id "${g.id}"`);
          genIds.add(g.id);
          assertLangObj(ftFile, g.label, `generation(${g.id}).label`);
          if (g.confidence !== undefined && g.confidence !== null && ![0, 1, 2].includes(g.confidence)) {
            fail(ftFile, `generation(${g.id}).confidence must be 0, 1, or 2`);
          }
          if (g.sourceNote) assertLangObj(ftFile, g.sourceNote, `generation(${g.id}).sourceNote`);
        }
      }

      const nodeIds = new Set();
      if (!Array.isArray(ft.nodes) || ft.nodes.length === 0) {
        fail(ftFile, "nodes must be a non-empty array");
      } else {
        for (const n of ft.nodes) {
          if (!SLUG_RE.test(n.id || "")) fail(ftFile, `invalid node id "${n.id}"`);
          if (nodeIds.has(n.id)) fail(ftFile, `duplicate node id "${n.id}"`);
          nodeIds.add(n.id);
          if (!genIds.has(n.generationId)) {
            fail(ftFile, `node(${n.id}) references unknown generationId "${n.generationId}"`);
          }
          if (n.personId) {
            if (!people.has(n.personId)) {
              fail(ftFile, `node(${n.id}) references unknown personId "${n.personId}"`);
            }
          } else {
            if (!n.name || typeof n.name !== "string") {
              fail(ftFile, `node(${n.id}) without personId must specify name`);
            }
            assertLangObj(ftFile, n.role, `node(${n.id}).role`);
          }
        }
      }

      if (ft.rootNodeId && !nodeIds.has(ft.rootNodeId)) {
        fail(ftFile, `rootNodeId "${ft.rootNodeId}" not found in nodes`);
      }

      const VALID_EDGE_TYPES = new Set(["parent", "spouse", "foster", "kin"]);
      for (const e of ft.edges || []) {
        if (!nodeIds.has(e.from)) fail(ftFile, `edge.from "${e.from}" not found in nodes`);
        if (!nodeIds.has(e.to)) fail(ftFile, `edge.to "${e.to}" not found in nodes`);
        if (!VALID_EDGE_TYPES.has(e.type)) fail(ftFile, `invalid edge type "${e.type}"`);
        if (e.label) assertLangObj(ftFile, e.label, `edge(${e.from}->${e.to}).label`);
      }

      if (!Array.isArray(ft.sources) || ft.sources.length === 0) {
        fail(ftFile, "family-tree.json must cite at least one source");
      } else {
        for (const sRef of ft.sources) {
          validateSourceRef(ftFile, sRef, "family-tree source");
        }
      }
    }
  }
}

// 5. Validate EN/ID UI String Parity
const enKeys = Object.keys(UI_STRINGS.en).sort();
const idKeys = Object.keys(UI_STRINGS.id).sort();
if (JSON.stringify(enKeys) !== JSON.stringify(idKeys)) {
  fail(path.join(root, "js/i18n.js"), "UI_STRINGS.en and UI_STRINGS.id keys do not match");
}

// 6. Validate AGENTS.md & SKILL.md schema sync
const schemaSync = checkSchemaDocsSync();
if (!schemaSync.ok) {
  for (const item of schemaSync.outOfSync) {
    fail(
      path.join(root, item.file),
      `SCHEMA SYNC REMINDER — ${item.reason}. Run \`npm run sync:docs\` and review prose examples.`
    );
  }
}

if (errors.length > 0) {
  console.error(`Validation failed with ${errors.length} error(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(
  `OK content valid: ${topicIds.length} topics, ${totalEvents} events, ${totalLinks} links, ${people.size} people, ${places.size} places, ${sources.size} sources.`
);
