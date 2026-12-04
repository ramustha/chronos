import { normalizeDataset } from "./schema-normalizer.js";
import { Map2DView } from "./map-2d-view.js";
import { FamilyTreeView } from "./family-tree-view.js";
import { GuidedTour } from "./tour.js";
import {
  t,
  formatYearLocalized,
  getLocalizedDataset,
  SUPPORTED_LANGS
} from "./i18n.js";

const PLAY_INTERVAL_MS = 3400;

const state = {
  manifest: null,
  registry: null,
  i18nBundles: {},
  baseDataset: null,
  dataset: null,
  filteredEvents: [],
  selectedId: null,
  activeView: "story", // "story" | "timeline" | "people" | "event-detail" | "family-tree"
  returnTab: "story",
  detailEventId: null,
  selectedPersonName: null,
  selectedTreeNode: null,
  popupPersonName: null,
  popupTreeNode: null,
  popupPersonStack: [],
  peopleSearchQuery: "",
  theme: "dark",
  mapStyle: "satellite",
  showFullRoute: true,
  lang: "id",
  isPlaying: false,
  playTimer: null,
  filters: {
    query: "",
    confidence: 0,
    person: ""
  }
};

const els = {};
let map2DView = null;
let familyTreeView = null;
let guidedTour = null;
let scrollObserver = null;
let suppressScrollSyncUntil = 0;
let toastTimer = null;

function $(id) {
  return document.getElementById(id);
}

function cacheDom() {
  [
    "topic-select", "tab-story", "tab-timeline", "tab-people",
    "person-modal", "person-modal-back-btn", "person-modal-role",
    "person-modal-title", "person-modal-meta", "edit-person-modal-btn",
    "close-person-modal-btn", "person-modal-body", "person-modal-trace-btn",
    "person-modal-tree-btn", "person-modal-full-btn",
    "guide-btn", "guide-modal", "close-guide-btn", "replay-tour-btn",
    "lang-toggle-btn", "lang-label", "theme-toggle-btn", "theme-label",
    "map-style-btn",
    "view-story", "view-timeline", "view-people",
    "view-event-detail", "event-detail-article",
    "view-family-tree", "family-tree-back-btn", "family-tree-panel",
    "search-input", "confidence-pills", "who-banner", "who-banner-text",
    "clear-who-btn", "story-scroll", "topic-category", "era-badge",
    "edit-topic-btn", "topic-title", "topic-subtitle", "chapter-nav", "dataset-disclaimer",
    "dataset-date-note", "story-feed", "prev-btn", "play-btn", "play-icon",
    "pause-icon", "next-btn", "step-status", "progress-fill",
    "map2d-container", "map-loading", "route-toggle-btn",
    "reset-view-btn", "map-active-place", "edit-active-place-btn",
    "causes-section", "causes-grid", "timeline-chapters",
    "people-search-input", "people-list", "people-detail", "toast"
  ].forEach((id) => {
    els[id] = $(id);
  });
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add("hidden"), 3200);
}

const EDIT_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>`;

function makeEditIconLink(url, tooltip = "") {
  if (!url) return null;
  const a = document.createElement("a");
  a.className = "edit-icon-btn";
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  const label = tooltip || t(state.lang, "editItemTooltip");
  a.title = label;
  a.setAttribute("aria-label", label);
  a.innerHTML = EDIT_ICON_SVG;
  a.addEventListener("click", (e) => e.stopPropagation());
  return a;
}

function syncEditLink(el, url, tooltipKey = "editItemTooltip") {
  if (!el) return;
  const label = t(state.lang, tooltipKey);
  el.title = label;
  el.setAttribute("aria-label", label);
  if (url) {
    el.href = url;
    el.classList.remove("hidden");
  } else {
    el.removeAttribute("href");
    el.classList.add("hidden");
  }
}

function initPreferences() {
  const savedTheme =
    localStorage.getItem("chronos-theme") || localStorage.getItem("chronostory-theme");
  const prefersLight = window.matchMedia?.("(prefers-color-scheme: light)").matches;
  state.theme = savedTheme || (prefersLight ? "light" : "dark");

  const savedLang =
    localStorage.getItem("chronos-lang") || localStorage.getItem("chronostory-lang-v2");
  state.lang = SUPPORTED_LANGS.includes(savedLang) ? savedLang : "id";

  els["edit-topic-btn"].innerHTML = EDIT_ICON_SVG;
  els["edit-active-place-btn"].innerHTML = EDIT_ICON_SVG;
  els["edit-person-modal-btn"].innerHTML = EDIT_ICON_SVG;

  applyTheme(state.theme, false);
  applyStaticTranslations();
}

function applyTheme(theme, notifyMap = true) {
  state.theme = theme;
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("chronos-theme", theme);
  els["theme-label"].textContent = t(
    state.lang,
    theme === "dark" ? "btnLight" : "btnDark"
  );
  if (notifyMap) {
    requestAnimationFrame(() => map2DView?.setTheme(theme));
  }
}

function applyStaticTranslations() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    const key = node.getAttribute("data-i18n");
    node.textContent = t(state.lang, key);
  });

  els["search-input"].placeholder = t(state.lang, "searchPlaceholder");
  els["search-input"].setAttribute("aria-label", t(state.lang, "searchAria"));
  els["people-search-input"].placeholder = t(state.lang, "peopleSearchPlaceholder");
  els["lang-label"].textContent = state.lang === "id" ? "ID ▸ EN" : "EN ▸ ID";
  els["theme-label"].textContent = t(
    state.lang,
    state.theme === "dark" ? "btnLight" : "btnDark"
  );
  syncMapControlTooltips();
  els["prev-btn"].setAttribute("aria-label", t(state.lang, "btnPrev"));
  els["prev-btn"].title = `${t(state.lang, "btnPrev")} (←)`;
  els["next-btn"].setAttribute("aria-label", t(state.lang, "btnNext"));
  els["next-btn"].title = `${t(state.lang, "btnNext")} (→)`;
  syncPlaybackIcon();
}

function syncMapControlTooltips() {
  const routeLabel = t(state.lang, state.showFullRoute ? "fullRouteOn" : "fullRouteOff");
  els["route-toggle-btn"].classList.toggle("is-active", state.showFullRoute);
  els["route-toggle-btn"].setAttribute("aria-pressed", String(state.showFullRoute));
  els["route-toggle-btn"].title = routeLabel;
  els["route-toggle-btn"].setAttribute("aria-label", routeLabel);

  const isAtlas = state.mapStyle === "atlas";
  const styleLabel = t(state.lang, isAtlas ? "btnSatellite" : "btnAtlas");
  els["map-style-btn"].classList.toggle("is-active", isAtlas);
  els["map-style-btn"].setAttribute("aria-pressed", String(isAtlas));
  els["map-style-btn"].title = styleLabel;
  els["map-style-btn"].setAttribute("aria-label", styleLabel);

  const resetLabel = t(state.lang, "btnReset");
  els["reset-view-btn"].title = resetLabel;
  els["reset-view-btn"].setAttribute("aria-label", resetLabel);
}

function syncPlaybackIcon() {
  els["play-icon"].classList.toggle("hidden", state.isPlaying);
  els["pause-icon"].classList.toggle("hidden", !state.isPlaying);
  const label = t(state.lang, state.isPlaying ? "btnPause" : "btnPlay");
  els["play-btn"].setAttribute("aria-label", label);
  els["play-btn"].title = `${label} (Space)`;
}

function getSourceKindStyle(kind) {
  const k = String(kind || "").toLowerCase();
  if (k.includes("qur")) return { cls: "src-quran", glyph: "✦" };
  if (k.includes("hadith")) return { cls: "src-hadith", glyph: "◈" };
  if (k.includes("biograph") || k.includes("sirah")) return { cls: "src-bio", glyph: "■" };
  if (k.includes("chronicle")) return { cls: "src-chronicle", glyph: "●" };
  if (k.includes("travel")) return { cls: "src-travel", glyph: "▲" };
  if (k.includes("academic")) return { cls: "src-academic", glyph: "◆" };
  if (k.includes("archive") || k.includes("official")) return { cls: "src-archive", glyph: "▣" };
  return { cls: "src-default", glyph: "○" };
}

function buildSourceItemElement(src) {
  const srcStyle = getSourceKindStyle(src.kind);
  const item = document.createElement("div");
  item.className = `source-item ${srcStyle.cls}`;

  const top = document.createElement("div");
  top.className = "source-item-top";
  const leftMeta = document.createElement("div");
  leftMeta.className = "card-top-right";
  const kind = document.createElement("span");
  kind.className = `source-kind-badge ${srcStyle.cls}`;
  kind.textContent = `${srcStyle.glyph} ${src.kind}`;
  leftMeta.appendChild(kind);
  if (src.locator) {
    const loc = document.createElement("span");
    loc.className = "source-locator-badge";
    loc.textContent = src.locator;
    leftMeta.appendChild(loc);
  }

  const rightMeta = document.createElement("div");
  rightMeta.className = "card-top-right";
  if (src.verified === false) {
    const verifyTag = document.createElement("span");
    verifyTag.className = "source-verify-tag";
    verifyTag.textContent = t(state.lang, "sourceNeedsVerify");
    rightMeta.appendChild(verifyTag);
  }
  const century = document.createElement("span");
  century.className = "source-century";
  century.textContent = src.century || "";
  rightMeta.appendChild(century);
  const editSourceLink = makeEditIconLink(src.editUrl);
  if (editSourceLink) rightMeta.appendChild(editSourceLink);
  top.append(leftMeta, rightMeta);

  const name = document.createElement("div");
  name.className = "source-name";
  name.appendChild(document.createTextNode(src.name));
  if (src.url) {
    const a = document.createElement("a");
    a.className = "source-open-link";
    a.href = src.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = t(state.lang, "openSourceLabel");
    name.appendChild(a);
  }

  item.append(top, name);
  const metaParts = [];
  if (src.edition && (!src.publisher || !src.publisher.includes(src.edition))) {
    metaParts.push(src.edition);
  }
  if (src.publisher) metaParts.push(src.publisher);
  if (src.reliabilityNote) metaParts.push(src.reliabilityNote);
  if (metaParts.length > 0) {
    const note = document.createElement("div");
    note.className = "source-note";
    note.textContent = metaParts.join(" — ");
    item.appendChild(note);
  }
  return item;
}

function buildInlineSourceChip(src) {
  const srcStyle = getSourceKindStyle(src.kind);
  const shortLabel = `${srcStyle.glyph} ${src.kind}${src.url ? " ↗" : ""}`;
  const tooltip = `${src.name}${src.locator ? ` [${src.locator}]` : ""}${src.publisher ? ` — ${src.publisher}` : ""}`;
  if (src.url) {
    const a = document.createElement("a");
    a.className = `inline-source-chip ${srcStyle.cls}`;
    a.href = src.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.title = tooltip;
    a.textContent = shortLabel;
    a.addEventListener("click", (e) => e.stopPropagation());
    return a;
  }
  const span = document.createElement("span");
  span.className = `inline-source-chip ${srcStyle.cls}`;
  span.title = tooltip;
  span.textContent = shortLabel;
  return span;
}

function dedupeSourcesByKind(sources) {
  const byKind = new Map();
  for (const s of sources || []) {
    const key = String(s.kind || "").trim().toLowerCase();
    const existing = byKind.get(key);
    if (!existing) {
      byKind.set(key, {
        ...s,
        _names: s.name ? [s.name] : [],
        _locators: s.locator ? [s.locator] : []
      });
      continue;
    }
    if (s.name && !existing._names.includes(s.name)) {
      existing._names.push(s.name);
      existing.name = existing._names.join(" · ");
    }
    if (s.locator && !existing._locators.includes(s.locator)) {
      existing._locators.push(s.locator);
      existing.locator = existing._locators.join("; ");
    }
    if (!existing.url && s.url) {
      existing.url = s.url;
      existing.publisher = s.publisher || existing.publisher;
    }
  }
  return [...byKind.values()];
}

const PERSON_TEXT_ALIASES = {
  "Muhammad ﷺ": ["Nabi Muhammad ﷺ", "Rasulullah ﷺ", "Muhammad ﷺ"],
  "Abu Bakr": ["Abu Bakr as-Siddiq", "Abu Bakar ash-Shiddiq", "Abu Bakar", "Abu Bakr"],
  "Uthman ibn Affan": ["Utsman bin Affan", "Uthman ibn Affan", "Utsman", "Uthman"],
  "Umar ibn al-Khattab": ["Umar bin Khattab", "Umar ibn al-Khattab", "Umar"],
  "Ali ibn Abi Talib": ["Ali bin Abi Thalib", "Ali ibn Abi Talib", "Ali"],
  "Aishah bint Abi Bakr": ["Aisyah bint Abi Bakar", "Aisyah", "Aishah"],
  "Abd al-Muttalib": ["Abdul Muthalib", "Abd al-Muttalib"],
  "Abu Talib": ["Abu Thalib", "Abu Talib"],
  "Aminah bint Wahb": ["Aminah bint Wahb", "Aminah"],
  "Halimah al-Sa'diyyah": ["Halimah as-Sa'diyyah", "Halimah al-Sa'diyyah", "Halimah"],
  "Khadijah bint Khuwaylid": ["Khadijah bint Khuwaylid", "Khadijah"],
  "Waraqah ibn Nawfal": ["Waraqah bin Naufal", "Waraqah ibn Nawfal", "Waraqah"],
  "Hamzah ibn Abd al-Muttalib": ["Hamzah bin Abdul Muthalib", "Hamzah ibn Abd al-Muttalib", "Hamzah"],
  "Ja'far ibn Abi Talib": ["Ja'far bin Abi Thalib", "Ja'far ibn Abi Talib", "Ja'far", "Jafar"],
  "Bilal ibn Rabah": ["Bilal bin Rabah", "Bilal ibn Rabah", "Bilal"],
  "Salman al-Farisi": ["Salman al-Farisi", "Salman"],
  "Fatimah bint Muhammad": ["Fatimah bint Muhammad", "Fatimah"],
  "Ruqayyah bint Muhammad": ["Ruqayyah bint Muhammad", "Ruqayyah"],
  "Khalid ibn al-Walid": ["Khalid bin Walid", "Khalid ibn al-Walid", "Khalid"],
  "Suhayl ibn Amr": ["Suhail bin Amr", "Suhayl ibn Amr", "Suhail", "Suhayl"],
  "Zayd ibn Harithah": ["Zaid bin Haritsah", "Zayd ibn Harithah", "Zayd", "Zaid"],
  "al-Najashi (Negus)": ["Raja Najasyi", "Najasyi", "al-Najashi", "Negus"],
  "Ibn Battuta": ["Ibnu Batutah", "Ibn Battuta"],
  "Ibn Juzayy": ["Ibnu Juzayy", "Ibn Juzayy"],
  "Ansar of Yathrib": ["Kaum Anshar", "Anshar", "Ansar"],
  "Muhajirun": ["Kaum Muhajirin", "Muhajirin", "Muhajirun"],
  "Quraysh clans": ["Quraisy", "Quraysh"],
  "Banu Hashim": ["Bani Hasyim", "Banu Hashim"]
};

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getPersonAliases(personName) {
  const set = new Set([personName]);
  const preset = PERSON_TEXT_ALIASES[personName];
  if (preset) preset.forEach((a) => set.add(a));
  const parts = personName.split(/\s+(?:ibn|bint|bin)\s+/i);
  if (parts.length > 1 && parts[0].length >= 4) set.add(parts[0]);
  return [...set].filter((s) => s.length >= 3);
}

function appendLinkedProse(container, text, candidatePeople = []) {
  const str = String(text || "");
  if (!str) return;
  const validPeople = (candidatePeople || []).filter((p) =>
    state.dataset?.facets?.peopleCounts?.has(p)
  );
  if (validPeople.length === 0) {
    container.textContent = str;
    return;
  }

  const aliasToPerson = new Map();
  for (const person of validPeople) {
    for (const alias of getPersonAliases(person)) {
      if (!aliasToPerson.has(alias)) aliasToPerson.set(alias, person);
    }
  }
  const patterns = [...aliasToPerson.keys()].sort((a, b) => b.length - a.length);
  if (patterns.length === 0) {
    container.textContent = str;
    return;
  }

  const union = patterns.map((p) => escapeRegExp(p)).join("|");
  // Match whole tokens so short names like "Ali" never match inside words like "kembali"
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(${union})(?![\\p{L}\\p{N}])`, "gu");

  let lastIdx = 0;
  let match;
  while ((match = re.exec(str)) !== null) {
    if (match.index > lastIdx) {
      container.appendChild(document.createTextNode(str.slice(lastIdx, match.index)));
    }
    const matchedText = match[1];
    const person = aliasToPerson.get(matchedText);
    if (person) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "inline-person-link";
      btn.textContent = matchedText;
      btn.title = `${person} — ${t(state.lang, "openBioTooltip")}`;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        openPersonPopup(person);
      });
      container.appendChild(btn);
    } else {
      container.appendChild(document.createTextNode(matchedText));
    }
    lastIdx = match.index + matchedText.length;
  }
  if (lastIdx < str.length) {
    container.appendChild(document.createTextNode(str.slice(lastIdx)));
  }
}

function buildExternalBioUrl(personName, lang) {
  const cleanQuery = String(personName || "").replace(/ﷺ/g, "").trim();
  const host = lang === "id" ? "id.wikipedia.org" : "en.wikipedia.org";
  return `https://${host}/wiki/Special:Search?search=${encodeURIComponent(cleanQuery)}`;
}

function buildExternalBioBar(personName) {
  const bar = document.createElement("div");
  bar.className = "ext-bio-bar";

  const link = document.createElement("a");
  link.className = "ext-bio-link";
  link.href = buildExternalBioUrl(personName, state.lang);
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = t(state.lang, "extBioLinkLabel");

  const note = document.createElement("span");
  note.className = "ext-bio-note";
  note.textContent = t(state.lang, "extBioNote");

  bar.append(link, note);
  return bar;
}

async function loadI18nBundles() {
  try {
    const [idRes, regRes] = await Promise.all([
      fetch("public/data/i18n/id.json"),
      fetch("public/data/registry.json")
    ]);
    if (idRes.ok) state.i18nBundles.id = await idRes.json();
    if (regRes.ok) state.registry = await regRes.json();
  } catch (err) {
    console.warn("Optional bundles unavailable:", err);
  }
}

async function loadManifest() {
  const res = await fetch("public/data/manifest.json");
  if (!res.ok) throw new Error(`Could not load public/data/manifest.json (${res.status})`);
  state.manifest = await res.json();
  renderTopicSelector();
}

function renderTopicSelector() {
  if (!state.manifest) return;
  const select = els["topic-select"];
  select.innerHTML = "";
  const idBundle = state.lang === "id" ? state.i18nBundles.id : null;

  for (const item of state.manifest.datasets) {
    const opt = document.createElement("option");
    opt.value = item.id;
    const loc = idBundle?.[item.id];
    opt.textContent = loc?.title || item.title;
    select.appendChild(opt);
  }

  if (state.dataset) select.value = state.dataset.id;
}

async function loadTopicById(id) {
  stopPlayback();
  const entry = state.manifest.datasets.find((d) => d.id === id) || state.manifest.datasets[0];
  const res = await fetch(entry.file);
  if (!res.ok) throw new Error(`Failed to fetch ${entry.file}`);
  const raw = await res.json();
  const normalized = normalizeDataset(raw);
  activateDataset(normalized, { resetFiltersState: true });
}

function activateDataset(baseDataset, { resetFiltersState = true } = {}) {
  state.baseDataset = baseDataset;
  const prevSelectedId = state.selectedId;

  state.dataset = getLocalizedDataset(
    baseDataset,
    state.lang,
    state.i18nBundles[state.lang]
  );

  if (resetFiltersState) {
    const hasWellAttested = state.dataset.events.some((e) => e.confidence === 0);
    state.filters = {
      query: "",
      confidence: hasWellAttested ? 0 : "all",
      person: ""
    };
    state.peopleSearchQuery = "";
    els["search-input"].value = "";
    els["people-search-input"].value = "";
    if (state.activeView === "event-detail" || state.activeView === "family-tree") {
      showView("story", { pushHash: true });
    }
    state.selectedPersonName = null;
    state.selectedTreeNode = null;
  }

  renderTopicSelector();
  els["topic-select"].value = state.dataset.id;
  els["topic-category"].textContent = state.dataset.category;
  els["era-badge"].textContent = state.dataset.eraLabel;
  els["topic-title"].textContent = state.dataset.title;
  els["topic-subtitle"].textContent = state.dataset.subtitle;
  els["dataset-disclaimer"].textContent = state.dataset.disclaimer;
  els["dataset-date-note"].textContent = state.dataset.dateNote;
  syncEditLink(els["edit-topic-btn"], state.dataset.editUrl);

  renderConfidencePills();
  renderChapterNav();
  applyFilters({
    preserveSelectedId: resetFiltersState ? null : prevSelectedId,
    fitMap: resetFiltersState
  });
  renderTimelineBoard();
  renderPeopleDirectory();
  syncFamilyTreeAvailability();

  // Keep dedicated open page, People detail pane, & open popup refreshed on language switch
  if (state.activeView === "event-detail" && state.detailEventId) {
    renderEventDetailPage(state.detailEventId);
  } else if (state.activeView === "people") {
    if (state.selectedTreeNode && state.dataset.familyTree) {
      const latestNode = state.dataset.familyTree.nodes.find((n) => n.id === state.selectedTreeNode.id);
      if (latestNode) {
        state.selectedTreeNode = latestNode;
        renderTreeNodeDetailPane(latestNode);
      }
    } else {
      renderPeopleDetailPane();
    }
  }
  if (!els["person-modal"].classList.contains("hidden")) {
    if (state.popupPersonName) {
      renderPersonPopup();
    } else if (state.popupTreeNode && state.dataset.familyTree) {
      const latestNode = state.dataset.familyTree.nodes.find((n) => n.id === state.popupTreeNode.id);
      if (latestNode) {
        state.popupTreeNode = latestNode;
        renderTreeNodePopup();
      }
    }
  }
}

/* NAVIGATION & HASH ROUTING */
function showView(viewName, { pushHash = false, hashValue = null } = {}) {
  state.activeView = viewName;
  const allViews = ["story", "timeline", "people", "event-detail", "family-tree"];
  for (const v of allViews) {
    els[`view-${v}`].classList.toggle("hidden", v !== viewName);
  }

  const activeTabHighlight =
    viewName === "family-tree"
      ? "people"
      : viewName === "event-detail"
        ? state.returnTab
        : viewName;

  ["story", "timeline", "people"].forEach((tab) => {
    const btn = els[`tab-${tab}`];
    const isActive = tab === activeTabHighlight;
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-selected", String(isActive));
  });

  if (viewName === "story") {
    requestAnimationFrame(() => map2DView?.invalidate());
  } else if (viewName === "family-tree") {
    els["view-family-tree"].scrollTop = 0;
    requestAnimationFrame(() => familyTreeView?.drawEdges());
  } else if (viewName === "event-detail") {
    els["view-event-detail"].scrollTop = 0;
  }

  if (pushHash) {
    const nextHash = hashValue || `#${viewName}`;
    if (window.location.hash !== nextHash) {
      history.pushState(null, "", nextHash);
    }
  }
}

function openEventDetail(eventId, { pushHash = true } = {}) {
  if (!state.dataset?.eventById.has(eventId)) return;
  stopPlayback();
  if (["story", "timeline", "people"].includes(state.activeView)) {
    state.returnTab = state.activeView;
  }
  state.detailEventId = eventId;
  renderEventDetailPage(eventId);
  showView("event-detail", { pushHash, hashValue: `#event/${encodeURIComponent(eventId)}` });
}

function openPersonProfile(personName, { pushHash = true } = {}) {
  if (!state.dataset?.facets.peopleCounts.has(personName)) return;
  stopPlayback();
  if (!els["person-modal"].classList.contains("hidden")) {
    closePersonPopup();
  }
  selectPersonInDirectory(personName, { pushHash: false });
  showView("people", { pushHash, hashValue: `#person/${encodeURIComponent(personName)}` });
}

function applyHashRoute() {
  if (!state.dataset) return;
  const h = window.location.hash || "#story";
  if (h.startsWith("#event/")) {
    const id = decodeURIComponent(h.slice(7));
    if (state.dataset.eventById.has(id)) {
      openEventDetail(id, { pushHash: false });
      return;
    }
  } else if (h.startsWith("#person/")) {
    const name = decodeURIComponent(h.slice(8));
    if (state.dataset.facets.peopleCounts.has(name)) {
      openPersonProfile(name, { pushHash: false });
      return;
    }
  } else if (h === "#timeline") {
    showView("timeline", { pushHash: false });
    return;
  } else if (h === "#people") {
    showView("people", { pushHash: false });
    return;
  } else if (h === "#family" && state.dataset.familyTree) {
    openFamilyTreeForNode(null, { pushHash: false });
    return;
  } else if (h.startsWith("#family/") && state.dataset.familyTree) {
    const nodeId = decodeURIComponent(h.slice(8));
    openFamilyTreeForNode(nodeId, { pushHash: false });
    return;
  }
  showView("story", { pushHash: false });
}

function findTreeNodeForPerson(personName) {
  const tree = state.dataset?.familyTree;
  if (!tree || !personName) return null;
  const profile = state.dataset.peopleProfiles?.[personName];
  return (
    (tree.nodes || []).find(
      (n) => n.personName === personName || (profile?.id && n.personId === profile.id)
    ) || null
  );
}

function openFamilyTreeForNode(nodeId = null, { pushHash = true } = {}) {
  if (!state.dataset?.familyTree) return;
  if (["story", "timeline", "people"].includes(state.activeView)) {
    state.returnTab = state.activeView;
  }
  if (!els["person-modal"].classList.contains("hidden")) {
    closePersonPopup();
  }
  const hashValue = nodeId ? `#family/${encodeURIComponent(nodeId)}` : "#family";
  showView("family-tree", { pushHash, hashValue });
  requestAnimationFrame(() => familyTreeView?.focusNode(nodeId, { scroll: Boolean(nodeId) }));
}

function formatTreeEdgeLabel(edge, isOutgoing) {
  if (edge.label) return edge.label;
  if (edge.type === "parent") return t(state.lang, isOutgoing ? "ftRelChild" : "ftRelParent");
  if (edge.type === "spouse") return t(state.lang, "ftRelSpouse");
  if (edge.type === "foster") return t(state.lang, "ftRelFoster");
  return t(state.lang, "ftRelKin");
}

function getConnectedRelations(personName) {
  const results = [];
  const seenKeys = new Set();
  const addRel = ({ personName: targetPerson = null, treeNode = null, displayName, relation }) => {
    const key = (targetPerson || treeNode?.id || displayName || "").toLowerCase();
    if (!key || key === personName.toLowerCase() || seenKeys.has(key)) return;
    seenKeys.add(key);
    results.push({ personName: targetPerson, treeNode, displayName, relation });
  };

  const profile = state.dataset?.peopleProfiles?.[personName] || null;
  for (const r of profile?.relations || []) {
    if (state.dataset.facets.peopleCounts.has(r.name)) {
      addRel({ personName: r.name, displayName: r.name, relation: r.relation });
    }
  }

  // Reverse relations across peopleProfiles so links are always bidirectional
  for (const [otherName, otherProf] of Object.entries(state.dataset?.peopleProfiles || {})) {
    if (otherName === personName || !state.dataset.facets.peopleCounts.has(otherName)) continue;
    const back = (otherProf?.relations || []).find((r) => r.name === personName);
    if (back) {
      addRel({ personName: otherName, displayName: otherName, relation: back.relation });
    }
  }

  // Merge direct familyTree links (including tree-only relatives like parents/children)
  const tree = state.dataset?.familyTree;
  const selfNode = findTreeNodeForPerson(personName);
  if (tree && selfNode) {
    const nodeById = new Map((tree.nodes || []).map((n) => [n.id, n]));
    for (const edge of tree.edges || []) {
      const isOut = edge.from === selfNode.id;
      const isIn = edge.to === selfNode.id;
      if (!isOut && !isIn) continue;
      const other = nodeById.get(isOut ? edge.to : edge.from);
      if (!other) continue;
      addRel({
        personName: other.personName && state.dataset.facets.peopleCounts.has(other.personName) ? other.personName : null,
        treeNode: other,
        displayName: other.name,
        relation: formatTreeEdgeLabel(edge, isOut)
      });
    }
  }

  return results;
}

function syncFamilyTreeAvailability() {
  const hasTree = Boolean(state.dataset?.familyTree);
  if (hasTree) {
    if (!familyTreeView) {
      familyTreeView = new FamilyTreeView(els["family-tree-panel"], {
        onOpenPerson: (personName) => openPersonPopup(personName),
        onOpenTreeNode: (node) => openTreeNodePopup(node),
        buildSourceItem: buildSourceItemElement,
        makeEditIconLink
      });
    }
    familyTreeView.render(state.dataset.familyTree, state.lang, state.dataset.confidenceLevels);
  } else {
    els["family-tree-panel"].innerHTML = "";
    if (state.activeView === "family-tree") {
      showView("story", { pushHash: true });
    }
  }
}

/* CONFIDENCE PILLS & CHAPTER JUMP */
function renderConfidencePills() {
  const container = els["confidence-pills"];
  container.innerHTML = "";
  const cssVars = ["--conf-0", "--conf-1", "--conf-2"];

  const counts = { all: state.dataset.events.length, 0: 0, 1: 0, 2: 0 };
  for (const ev of state.dataset.events) {
    if (counts[ev.confidence] !== undefined) counts[ev.confidence] += 1;
  }

  const makePill = (value, label, count, dotVar = null, shapeClass = "") => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "filter-pill";
    if (state.filters.confidence === value) btn.classList.add("is-active");
    if (dotVar) {
      const dot = document.createElement("span");
      dot.className = `pill-shape ${shapeClass}`;
      dot.style.setProperty("--shape-color", `var(${dotVar})`);
      btn.appendChild(dot);
    }
    const span = document.createElement("span");
    span.textContent = label;
    const countSpan = document.createElement("span");
    countSpan.className = "pill-count";
    countSpan.textContent = `(${count})`;
    btn.append(span, countSpan);
    btn.addEventListener("click", () => {
      state.filters.confidence = value;
      renderConfidencePills();
      applyFilters({ fitMap: true });
    });
    return btn;
  };

  container.appendChild(makePill("all", t(state.lang, "allConfidence"), counts.all));
  state.dataset.confidenceLevels.forEach((cl) => {
    container.appendChild(
      makePill(
        cl.level,
        cl.label,
        counts[cl.level] ?? 0,
        cssVars[cl.level],
        `shape-conf-${cl.level}`
      )
    );
  });
}

function renderChapterNav() {
  const nav = els["chapter-nav"];
  nav.innerHTML = "";
  if (!state.dataset.chapters || state.dataset.chapters.length <= 1) {
    nav.classList.add("hidden");
    return;
  }
  nav.classList.remove("hidden");

  state.dataset.chapters.forEach((ch, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chapter-chip";
    btn.textContent = `${idx + 1}. ${ch.title}`;
    btn.addEventListener("click", () => {
      let targetEl = document.getElementById(`chapter-${ch.id}`);
      if (!targetEl && state.filters.confidence !== "all") {
        state.filters.confidence = "all";
        renderConfidencePills();
        applyFilters({ fitMap: false });
        targetEl = document.getElementById(`chapter-${ch.id}`);
      }
      if (targetEl) targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
      const firstEv = state.filteredEvents.find((e) => e.chapterId === ch.id);
      if (firstEv) selectEvent(firstEv.id, { fly: true, scrollCard: false });
    });
    nav.appendChild(btn);
  });
}

function applyFilters({ preserveSelectedId = null, fitMap = false } = {}) {
  const q = state.filters.query.trim().toLowerCase();
  const { confidence, person } = state.filters;

  state.filteredEvents = state.dataset.events.filter((ev) => {
    if (confidence !== "all" && ev.confidence !== confidence) return false;
    if (person && !ev.who.includes(person)) return false;
    if (q) {
      const hay = [
        ev.title,
        ev.place,
        ev.displayDate,
        ev.summary,
        ...(ev.longStory || []),
        ev.disputed || "",
        ...ev.who,
        ...ev.sources.map((s) => `${s.kind} ${s.name}`)
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (person) {
    els["who-banner"].classList.remove("hidden");
    const noun = t(
      state.lang,
      state.filteredEvents.length === 1 ? "eventSingular" : "eventPlural"
    );
    els["who-banner-text"].textContent = t(state.lang, "whoViewBanner", {
      person,
      count: state.filteredEvents.length,
      noun
    });
  } else {
    els["who-banner"].classList.add("hidden");
  }

  renderStoryFeed();

  if (state.filteredEvents.length === 0) {
    state.selectedId = null;
    syncFooterAndCaption();
    syncMapView();
    return;
  }

  const nextId =
    preserveSelectedId && state.filteredEvents.some((e) => e.id === preserveSelectedId)
      ? preserveSelectedId
      : state.filteredEvents[0].id;

  selectEvent(nextId, { fly: !fitMap, scrollCard: false });

  if (fitMap) {
    map2DView?.flyToView(state.dataset.defaultView, state.filteredEvents);
  }
}

/* VIEW 1: SHORT, SCANNABLE STORY CARDS + SYNCHRONIZED 2D MAP */
function renderStoryFeed() {
  const feed = els["story-feed"];
  feed.innerHTML = "";
  if (scrollObserver) {
    scrollObserver.disconnect();
    scrollObserver = null;
  }

  if (state.filteredEvents.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-card";
    empty.innerHTML = `<strong>${t(state.lang, "noMatchTitle")}</strong><p>${t(
      state.lang,
      "noMatchSummary"
    )}</p>`;
    feed.appendChild(empty);
    return;
  }

  const cssVars = ["--conf-0", "--conf-1", "--conf-2"];
  let globalStep = 0;

  state.dataset.chapters.forEach((chapter, chIdx) => {
    const chapterEvents = state.filteredEvents.filter((e) => e.chapterId === chapter.id);
    if (chapterEvents.length === 0) return;

    const block = document.createElement("section");
    block.className = "chapter-block";
    block.id = `chapter-${chapter.id}`;

    const head = document.createElement("div");
    head.className = "chapter-header";
    const eyebrow = document.createElement("div");
    eyebrow.className = "chapter-eyebrow";
    eyebrow.textContent = `${t(state.lang, "chapterPrefix")} ${chIdx + 1} · ${formatYearLocalized(
      chapter.startYear,
      state.lang
    )}–${formatYearLocalized(chapter.endYear, state.lang)}`;
    const title = document.createElement("h2");
    title.className = "chapter-title";
    title.textContent = chapter.title;
    head.append(eyebrow, title);
    block.appendChild(head);

    const cardsWrap = document.createElement("div");
    cardsWrap.className = "chapter-cards";

    for (const ev of chapterEvents) {
      globalStep += 1;
      cardsWrap.appendChild(buildStoryCard(ev, globalStep, cssVars));
    }

    block.appendChild(cardsWrap);
    feed.appendChild(block);
  });

  setupScrollSync();
}

function buildStoryCard(ev, stepNum, cssVars) {
  const card = document.createElement("article");
  card.className = `story-card card-conf-${ev.confidence}`;
  card.dataset.eventId = ev.id;
  card.style.setProperty("--card-dot", `var(${cssVars[ev.confidence]})`);
  if (ev.id === state.selectedId) card.classList.add("is-active");

  const topRow = document.createElement("div");
  topRow.className = "card-top-row";

  const stepDate = document.createElement("div");
  stepDate.className = "card-step-date";
  const numPill = document.createElement("span");
  numPill.className = "step-num-pill";
  numPill.textContent = String(stepNum);
  const dateSpan = document.createElement("span");
  dateSpan.className = "card-date";
  dateSpan.textContent = ev.displayDate;
  stepDate.append(numPill, dateSpan);

  const confMeta = state.dataset.confidenceLevels[ev.confidence] || { label: "" };
  const confBadge = document.createElement("span");
  confBadge.className = `confidence-badge conf-${ev.confidence}`;
  confBadge.textContent = confMeta.label;

  const topRight = document.createElement("div");
  topRight.className = "card-top-right";
  topRight.appendChild(confBadge);
  const editEventLink = makeEditIconLink(ev.editUrl);
  if (editEventLink) topRight.appendChild(editEventLink);

  topRow.append(stepDate, topRight);

  const titleEl = document.createElement("h3");
  titleEl.className = "card-title";
  appendLinkedProse(titleEl, ev.title, ev.who);

  const placeRow = document.createElement("div");
  placeRow.className = "card-place-row";
  placeRow.textContent = `⌖ ${ev.place}`;

  // Kept short (2-line clamp via CSS) — tokoh mentions open in-page biography popup
  const summaryEl = document.createElement("p");
  summaryEl.className = "card-summary";
  appendLinkedProse(summaryEl, ev.summary, ev.who);

  card.append(topRow, titleEl, placeRow, summaryEl);

  // Compact footer: quick source chips + dedicated "Read full detail →" button
  const footer = document.createElement("div");
  footer.className = "card-footer-bar";

  const srcPills = document.createElement("div");
  srcPills.className = "card-source-pills";
  for (const s of dedupeSourcesByKind(ev.sources).slice(0, 2)) {
    srcPills.appendChild(buildInlineSourceChip(s));
  }

  const detailBtn = document.createElement("button");
  detailBtn.type = "button";
  detailBtn.className = "detail-open-btn";
  detailBtn.textContent = t(state.lang, "readDetailBtn");
  detailBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    openEventDetail(ev.id);
  });

  footer.append(srcPills, detailBtn);
  card.appendChild(footer);

  card.addEventListener("click", () => {
    stopPlayback();
    selectEvent(ev.id, { fly: true, scrollCard: false });
  });

  return card;
}

function setupScrollSync() {
  const cards = els["story-feed"].querySelectorAll(".story-card");
  if (cards.length === 0) return;

  scrollObserver = new IntersectionObserver(
    (entries) => {
      if (Date.now() < suppressScrollSyncUntil || state.isPlaying) return;
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible.length === 0) return;
      const id = visible[0].target.dataset.eventId;
      if (id && id !== state.selectedId) {
        selectEvent(id, { fly: true, scrollCard: false });
      }
    },
    {
      root: els["story-scroll"],
      rootMargin: "-14% 0px -58% 0px",
      threshold: 0.05
    }
  );

  cards.forEach((c) => scrollObserver.observe(c));
}

function selectEvent(id, { fly = true, scrollCard = true } = {}) {
  const idx = state.filteredEvents.findIndex((e) => e.id === id);
  if (idx === -1) return;

  state.selectedId = id;
  const ev = state.filteredEvents[idx];

  els["story-feed"].querySelectorAll(".story-card").forEach((card) => {
    card.classList.toggle("is-active", card.dataset.eventId === id);
  });

  if (scrollCard) {
    const target = els["story-feed"].querySelector(`.story-card[data-event-id="${id}"]`);
    if (target) {
      suppressScrollSyncUntil = Date.now() + 750;
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  syncFooterAndCaption();
  syncMapView();

  if (fly) {
    const prevEv = idx > 0 ? state.filteredEvents[idx - 1] : null;
    map2DView?.flyToEvent(ev, prevEv);
  }
}

function jumpToEventOnMap(eventId) {
  showView("story", { pushHash: true });
  if (!state.filteredEvents.some((e) => e.id === eventId)) {
    state.filters = { query: "", confidence: "all", person: "" };
    els["search-input"].value = "";
    renderConfidencePills();
    applyFilters({ preserveSelectedId: eventId, fitMap: false });
  }
  selectEvent(eventId, { fly: true, scrollCard: true });
}

function syncFooterAndCaption() {
  const list = state.filteredEvents;
  if (list.length === 0) {
    els["step-status"].textContent = "0 / 0";
    els["progress-fill"].style.width = "0%";
    els["map-active-place"].textContent = "";
    syncEditLink(els["edit-active-place-btn"], null);
    return;
  }

  const idx = Math.max(0, list.findIndex((e) => e.id === state.selectedId));
  const ev = list[idx];
  els["step-status"].textContent = t(state.lang, "stepStatus", {
    current: idx + 1,
    total: list.length
  });
  const pct = list.length === 1 ? 100 : (idx / (list.length - 1)) * 100;
  els["progress-fill"].style.width = `${pct.toFixed(1)}%`;

  els["map-active-place"].textContent = `${formatYearLocalized(
    ev.year,
    state.lang
  )} · ${ev.place} (${ev.origLat.toFixed(2)}°, ${ev.origLng.toFixed(2)}°)`;
  syncEditLink(els["edit-active-place-btn"], ev.placeEditUrl);
}

function syncMapView() {
  if (!state.dataset) return;
  const selected = state.dataset.eventById.get(state.selectedId);
  const activeOrder = selected ? selected.order : -1;
  map2DView?.update({
    dataset: state.dataset,
    visibleEvents: state.filteredEvents,
    selectedId: state.selectedId,
    activeOrder,
    whoPerson: state.filters.person || null
  });
}

/* VIEW 2: ULTRA-SHORT COMPACT TIMELINE & CAUSES (LINKS TO DEDICATED DETAIL PAGE) */
function renderTimelineBoard() {
  const causesGrid = els["causes-grid"];
  causesGrid.innerHTML = "";
  const cssVars = ["--conf-0", "--conf-1", "--conf-2"];

  if (state.dataset.explicitLinks.length === 0) {
    els["causes-section"].classList.add("hidden");
  } else {
    els["causes-section"].classList.remove("hidden");
    for (const link of state.dataset.explicitLinks) {
      const fromEv = state.dataset.eventById.get(link.from);
      const toEv = state.dataset.eventById.get(link.to);
      if (!fromEv || !toEv) continue;

      const card = document.createElement("div");
      card.className = "cause-chain-card";

      const nodes = document.createElement("div");
      nodes.className = "cause-chain-nodes";

      const btnFrom = document.createElement("button");
      btnFrom.type = "button";
      btnFrom.className = "chain-node-btn";
      btnFrom.textContent = `${formatYearLocalized(fromEv.year, state.lang)} · ${fromEv.title}`;
      btnFrom.addEventListener("click", () => openEventDetail(fromEv.id));

      const arrow = document.createElement("span");
      arrow.className = "chain-arrow";
      arrow.textContent = `${link.label} →`;

      const btnTo = document.createElement("button");
      btnTo.type = "button";
      btnTo.className = "chain-node-btn";
      btnTo.textContent = `${formatYearLocalized(toEv.year, state.lang)} · ${toEv.title}`;
      btnTo.addEventListener("click", () => openEventDetail(toEv.id));

      nodes.append(btnFrom, arrow, btnTo);
      const editLink = makeEditIconLink(link.editUrl);
      if (editLink) nodes.appendChild(editLink);
      card.appendChild(nodes);

      const linkSources =
        link.sources && link.sources.length > 0
          ? link.sources
          : [...fromEv.sources.slice(0, 1), ...toEv.sources.slice(0, 1)];

      if (link.note || linkSources.length > 0) {
        const metaRow = document.createElement("div");
        metaRow.className = "cause-chain-meta";
        const noteSpan = document.createElement("span");
        noteSpan.textContent = link.note || "";
        const srcWrap = document.createElement("div");
        srcWrap.className = "cause-chain-sources";
        for (const s of dedupeSourcesByKind(linkSources)) srcWrap.appendChild(buildInlineSourceChip(s));
        metaRow.append(noteSpan, srcWrap);
        card.appendChild(metaRow);
      }

      causesGrid.appendChild(card);
    }
  }

  const chaptersWrap = els["timeline-chapters"];
  chaptersWrap.innerHTML = "";

  state.dataset.chapters.forEach((ch, idx) => {
    const chEvents = state.dataset.events.filter((e) => e.chapterId === ch.id);
    if (chEvents.length === 0) return;

    const card = document.createElement("div");
    card.className = "tl-chapter-card";

    const head = document.createElement("div");
    head.className = "tl-chapter-head";
    const h3 = document.createElement("h3");
    h3.textContent = `${t(state.lang, "chapterPrefix")} ${idx + 1}: ${ch.title}`;
    const span = document.createElement("span");
    span.className = "era-tag";
    span.textContent = `${formatYearLocalized(ch.startYear, state.lang)}–${formatYearLocalized(
      ch.endYear,
      state.lang
    )}`;
    head.append(h3, span);

    const list = document.createElement("div");
    list.className = "tl-compact-list";

    // Ultra-short single-row timeline format — click title or "Detail" for full long narrative
    for (const ev of chEvents) {
      const row = document.createElement("div");
      row.className = "tl-row";

      const main = document.createElement("div");
      main.className = "tl-row-main";

      const yr = document.createElement("span");
      yr.className = "tl-row-year";
      yr.textContent = formatYearLocalized(ev.year, state.lang);

      const shapeWrap = document.createElement("span");
      shapeWrap.className = "tl-row-shape";
      const shape = document.createElement("span");
      shape.className = `pill-shape shape-conf-${ev.confidence}`;
      shape.style.setProperty("--shape-color", `var(${cssVars[ev.confidence]})`);
      shape.title = state.dataset.confidenceLevels[ev.confidence]?.label || "";
      shapeWrap.appendChild(shape);

      const body = document.createElement("div");
      body.className = "tl-row-body";
      const titleLine = document.createElement("div");
      titleLine.className = "tl-row-title-line";
      const titleBtn = document.createElement("button");
      titleBtn.type = "button";
      titleBtn.className = "tl-row-title-btn";
      titleBtn.textContent = ev.title;
      titleBtn.addEventListener("click", () => openEventDetail(ev.id));

      const placeSpan = document.createElement("span");
      placeSpan.className = "tl-row-place";
      placeSpan.textContent = `⌖ ${ev.place}`;
      titleLine.append(titleBtn, placeSpan);
      body.appendChild(titleLine);

      const actions = document.createElement("div");
      actions.className = "tl-row-actions";
      for (const s of dedupeSourcesByKind(ev.sources).slice(0, 2)) {
        actions.appendChild(buildInlineSourceChip(s));
      }

      const detBtn = document.createElement("button");
      detBtn.type = "button";
      detBtn.className = "tl-mini-btn tl-mini-btn-accent";
      detBtn.textContent = t(state.lang, "tlReadDetail");
      detBtn.addEventListener("click", () => openEventDetail(ev.id));

      const mapBtn = document.createElement("button");
      mapBtn.type = "button";
      mapBtn.className = "tl-mini-btn";
      mapBtn.textContent = t(state.lang, "tlJumpMap");
      mapBtn.addEventListener("click", () => jumpToEventOnMap(ev.id));

      actions.append(detBtn, mapBtn);
      const editRowLink = makeEditIconLink(ev.editUrl);
      if (editRowLink) actions.appendChild(editRowLink);
      main.append(yr, shapeWrap, body, actions);
      row.appendChild(main);
      list.appendChild(row);
    }

    card.append(head, list);
    chaptersWrap.appendChild(card);
  });
}

/* VIEW 3: 2-COLUMN SIDEBAR PEOPLE DIRECTORY (CONTENT IN-PLACE, NO POPUP) */
function selectPersonInDirectory(personName, { pushHash = false } = {}) {
  state.selectedTreeNode = null;
  state.selectedPersonName = personName;
  renderPeopleDirectory();
  renderPeopleDetailPane();
  if (pushHash && personName) {
    const nextHash = `#person/${encodeURIComponent(personName)}`;
    if (window.location.hash !== nextHash) history.pushState(null, "", nextHash);
  }
}

function renderPeopleDirectory() {
  const listEl = els["people-list"];
  listEl.innerHTML = "";

  const q = state.peopleSearchQuery.trim().toLowerCase();
  const allPeople = state.dataset.facets.people;
  const filtered = q
    ? allPeople.filter(([name]) => {
        const prof = state.dataset.peopleProfiles?.[name];
        const hay = `${name} ${prof?.role || ""} ${prof?.bio || ""}`.toLowerCase();
        return hay.includes(q);
      })
    : allPeople;

  if (
    !state.selectedTreeNode &&
    (!state.selectedPersonName || !state.dataset.facets.peopleCounts.has(state.selectedPersonName))
  ) {
    state.selectedPersonName = allPeople[0]?.[0] || null;
  }

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="empty-card"><strong>${t(state.lang, "noMatchTitle")}</strong></div>`;
    if (!state.selectedTreeNode) renderPeopleDetailPane();
    return;
  }

  for (const [person, count] of filtered) {
    const profile = state.dataset.peopleProfiles?.[person];
    const evs = state.dataset.events.filter((e) => e.who.includes(person));
    const minY = evs[0]?.year;
    const maxY = evs[evs.length - 1]?.year;
    const span =
      profile?.lifespan ||
      (minY === maxY
        ? formatYearLocalized(minY, state.lang)
        : `${formatYearLocalized(minY, state.lang)}–${formatYearLocalized(maxY, state.lang)}`);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `person-row-btn ${!state.selectedTreeNode && state.selectedPersonName === person ? "is-active" : ""}`;

    const main = document.createElement("div");
    main.className = "person-row-main";
    const nameEl = document.createElement("span");
    nameEl.className = "person-row-name";
    nameEl.textContent = person;
    const spanEl = document.createElement("span");
    spanEl.className = "person-row-span";
    spanEl.textContent = profile?.role ? `${span} · ${profile.role}` : span;
    main.append(nameEl, spanEl);

    const badge = document.createElement("span");
    badge.className = "person-count-badge";
    badge.textContent = String(count);

    btn.append(main, badge);
    btn.addEventListener("click", () => selectPersonInDirectory(person, { pushHash: true }));
    listEl.appendChild(btn);
  }

  if (!state.selectedTreeNode) renderPeopleDetailPane();
}

function renderTreeNodeDetailPane(node) {
  const detail = els["people-detail"];
  const tree = state.dataset?.familyTree;
  detail.innerHTML = "";
  if (!node || !tree) return;

  const head = document.createElement("div");
  head.className = "people-detail-head";
  const headLeft = document.createElement("div");
  if (node.role) {
    const roleEl = document.createElement("span");
    roleEl.className = "people-role-badge";
    roleEl.textContent = node.role;
    headLeft.appendChild(roleEl);
  }
  const h3 = document.createElement("h3");
  h3.textContent = node.name;
  const meta = document.createElement("div");
  meta.className = "people-detail-meta";
  meta.textContent = node.lifespan || tree.title;
  headLeft.append(h3, meta);

  const headRight = document.createElement("div");
  headRight.className = "card-top-right";
  const editLink = makeEditIconLink(tree.editUrl, t(state.lang, "ftEditTooltip"));
  if (editLink) headRight.appendChild(editLink);
  const treeBtn = document.createElement("button");
  treeBtn.type = "button";
  treeBtn.className = "step-btn step-btn-primary";
  treeBtn.textContent = t(state.lang, "viewInFamilyTreeBtn");
  treeBtn.addEventListener("click", () => openFamilyTreeForNode(node.id));
  headRight.appendChild(treeBtn);

  head.append(headLeft, headRight);
  detail.appendChild(head);

  const bioBox = document.createElement("div");
  bioBox.className = "person-bio-box";
  if (node.note) {
    const bioP = document.createElement("p");
    bioP.className = "person-bio-text";
    bioP.textContent = node.note;
    bioBox.appendChild(bioP);
  }

  const nodeById = new Map((tree.nodes || []).map((n) => [n.id, n]));
  const relItems = [];
  for (const e of tree.edges || []) {
    if (e.from === node.id && nodeById.has(e.to)) {
      relItems.push({ other: nodeById.get(e.to), label: formatTreeEdgeLabel(e, true) });
    } else if (e.to === node.id && nodeById.has(e.from)) {
      relItems.push({ other: nodeById.get(e.from), label: formatTreeEdgeLabel(e, false) });
    }
  }
  if (relItems.length > 0) {
    const relRow = document.createElement("div");
    relRow.className = "person-co-row";
    const lbl = document.createElement("span");
    lbl.textContent = t(state.lang, "bioRelationsHeading");
    relRow.appendChild(lbl);
    for (const { other, label } of relItems) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "relation-chip";
      const nSpan = document.createElement("span");
      nSpan.textContent = other.name;
      const rSpan = document.createElement("span");
      rSpan.className = "relation-tag";
      rSpan.textContent = `· ${label}`;
      chip.append(nSpan, rSpan);
      chip.addEventListener("click", () => {
        if (other.personName && state.dataset.facets.peopleCounts.has(other.personName)) {
          selectPersonInDirectory(other.personName, { pushHash: true });
        } else {
          state.selectedTreeNode = other;
          state.selectedPersonName = null;
          renderPeopleDirectory();
          renderTreeNodeDetailPane(other);
        }
      });
      relRow.appendChild(chip);
    }
    bioBox.appendChild(relRow);
  }
  detail.appendChild(bioBox);
  detail.appendChild(buildExternalBioBar(node.name));
}

/* VIEW 4: DEDICATED FULL-PAGE HISTORY DETAIL READER (FOR LONG PARAGRAPHS & FULL REFERENCES) */
function renderEventDetailPage(eventId) {
  const ev = state.dataset?.eventById.get(eventId);
  const article = els["event-detail-article"];
  article.innerHTML = "";
  if (!ev) return;

  const chIdx = state.dataset.chapters.findIndex((c) => c.id === ev.chapterId);
  const chapter = state.dataset.chapters[chIdx];
  const evIndex = state.dataset.events.findIndex((e) => e.id === ev.id);
  const prevEv = evIndex > 0 ? state.dataset.events[evIndex - 1] : null;
  const nextEv = evIndex < state.dataset.events.length - 1 ? state.dataset.events[evIndex + 1] : null;

  // Top Back / Map bar
  const navBar = document.createElement("div");
  navBar.className = "reader-nav-bar";

  const crumb = document.createElement("div");
  crumb.className = "reader-breadcrumb";
  const backBtn = document.createElement("button");
  backBtn.type = "button";
  backBtn.className = "bar-btn";
  backBtn.textContent = t(state.lang, "backBtn");
  backBtn.addEventListener("click", () => showView(state.returnTab || "story", { pushHash: true }));
  crumb.appendChild(backBtn);

  if (chapter) {
    const chTag = document.createElement("span");
    chTag.className = "era-tag";
    chTag.textContent = `${t(state.lang, "chapterPrefix")} ${chIdx + 1} · ${chapter.title}`;
    crumb.appendChild(chTag);
  }

  const navRight = document.createElement("div");
  navRight.className = "card-top-right";
  const mapBtn = document.createElement("button");
  mapBtn.type = "button";
  mapBtn.className = "step-btn step-btn-primary";
  mapBtn.textContent = t(state.lang, "viewOnMapBtn");
  mapBtn.addEventListener("click", () => jumpToEventOnMap(ev.id));
  const editDetailEventLink = makeEditIconLink(ev.editUrl);
  if (editDetailEventLink) navRight.appendChild(editDetailEventLink);
  navRight.appendChild(mapBtn);

  navBar.append(crumb, navRight);
  article.appendChild(navBar);

  // Header
  const header = document.createElement("header");
  header.className = "reader-header";

  const eyebrow = document.createElement("div");
  eyebrow.className = "reader-eyebrow";
  const confMeta = state.dataset.confidenceLevels[ev.confidence] || { label: "" };
  const confBadge = document.createElement("span");
  confBadge.className = `confidence-badge conf-${ev.confidence}`;
  confBadge.textContent = confMeta.label;
  const dateTag = document.createElement("span");
  dateTag.className = "card-date";
  dateTag.textContent = ev.displayDate;
  eyebrow.append(confBadge, dateTag);

  const title = document.createElement("h1");
  title.className = "reader-title";
  title.textContent = ev.title;

  const facts = document.createElement("div");
  facts.className = "reader-facts";
  facts.appendChild(
    document.createTextNode(
      `⌖ ${ev.place} (${ev.origLat.toFixed(2)}°, ${ev.origLng.toFixed(2)}°)`
    )
  );
  const editPlaceLink = makeEditIconLink(ev.placeEditUrl);
  if (editPlaceLink) facts.appendChild(editPlaceLink);

  header.append(eyebrow, title, facts);
  article.appendChild(header);

  // Disputed callout (prominent if contested)
  if (ev.disputed) {
    const disp = document.createElement("div");
    disp.className = "disputed-note";
    const strong = document.createElement("strong");
    strong.textContent = t(state.lang, "contestedHeading");
    disp.append(strong, document.createTextNode(ev.disputed));
    article.appendChild(disp);
  }

  // Dedicated Long-Form Editorial Prose Box
  const prose = document.createElement("section");
  prose.className = "reader-prose";

  const storyEditLink = makeEditIconLink(
    ev.storyEditUrls?.[state.lang],
    t(state.lang, "editStoryTooltip")
  );
  if (storyEditLink) {
    const proseBar = document.createElement("div");
    proseBar.className = "reader-prose-toolbar";
    proseBar.appendChild(storyEditLink);
    prose.appendChild(proseBar);
  }

  const lead = document.createElement("p");
  lead.className = "reader-lead";
  appendLinkedProse(lead, ev.summary, ev.who);
  prose.appendChild(lead);

  if (ev.longStory && ev.longStory.length > 0) {
    for (const para of ev.longStory) {
      const p = document.createElement("p");
      p.className = "reader-paragraph";
      appendLinkedProse(p, para, ev.who);
      prose.appendChild(p);
    }
  }

  if (ev.historiographyNote) {
    const hist = document.createElement("div");
    hist.className = "hist-note";
    hist.style.margin = "4px 0 0";
    hist.textContent = `${t(state.lang, "historiographyPrefix")} ${ev.historiographyNote}`;
    prose.appendChild(hist);
  }

  article.appendChild(prose);

  // Cause & Effect Connections
  const relatedLinks = state.dataset.explicitLinks.filter(
    (l) => l.from === ev.id || l.to === ev.id
  );
  if (relatedLinks.length > 0) {
    const sec = document.createElement("section");
    sec.className = "reader-section";
    const h2 = document.createElement("h2");
    h2.className = "reader-section-title";
    h2.textContent = t(state.lang, "detailCausesHeading");
    sec.appendChild(h2);

    for (const l of relatedLinks) {
      const isOut = l.from === ev.id;
      const other = state.dataset.eventById.get(isOut ? l.to : l.from);
      if (!other) continue;
      const row = document.createElement("div");
      row.className = "cause-chain-card";

      const nodes = document.createElement("div");
      nodes.className = "cause-chain-nodes";
      const tag = document.createElement("span");
      tag.className = "chain-arrow";
      tag.textContent = isOut ? `${l.label} →` : `← ${l.label}`;
      const jumpBtn = document.createElement("button");
      jumpBtn.type = "button";
      jumpBtn.className = "chain-node-btn";
      jumpBtn.textContent = `${formatYearLocalized(other.year, state.lang)} · ${other.title}`;
      jumpBtn.addEventListener("click", () => openEventDetail(other.id));
      nodes.append(tag, jumpBtn);
      const editRelLink = makeEditIconLink(l.editUrl);
      if (editRelLink) nodes.appendChild(editRelLink);
      row.appendChild(nodes);

      if (l.note) {
        const note = document.createElement("div");
        note.className = "cause-chain-meta";
        note.textContent = l.note;
        row.appendChild(note);
      }
      sec.appendChild(row);
    }
    article.appendChild(sec);
  }

  // People Involved (clicks into each person's dedicated Biography Profile!)
  if (ev.who.length > 0) {
    const sec = document.createElement("section");
    sec.className = "reader-section";
    const h2 = document.createElement("h2");
    h2.className = "reader-section-title";
    h2.textContent = t(state.lang, "detailPeopleHeading");
    sec.appendChild(h2);

    const pGrid = document.createElement("div");
    pGrid.className = "reader-people-grid";
    for (const person of ev.who) {
      const prof = state.dataset.peopleProfiles?.[person];
      const pCard = document.createElement("button");
      pCard.type = "button";
      pCard.className = "reader-person-card";
      const pName = document.createElement("span");
      pName.className = "reader-person-name";
      pName.textContent = person;
      const pRole = document.createElement("span");
      pRole.className = "reader-person-role";
      pRole.textContent = prof?.role || t(state.lang, "openProfileBtn");
      pCard.append(pName, pRole);
      pCard.addEventListener("click", () => openPersonPopup(person));
      pGrid.appendChild(pCard);
    }
    sec.appendChild(pGrid);
    article.appendChild(sec);
  }

  // Full Sources & Book References
  if (ev.sources.length > 0) {
    const sec = document.createElement("section");
    sec.className = "reader-section";
    const h2 = document.createElement("h2");
    h2.className = "reader-section-title";
    h2.textContent = `${t(state.lang, "detailSourcesHeading")} (${ev.sources.length})`;
    sec.appendChild(h2);

    const list = document.createElement("div");
    list.className = "sources-list";
    for (const src of ev.sources) {
      list.appendChild(buildSourceItemElement(src));
    }
    sec.appendChild(list);
    article.appendChild(sec);
  }

  // Disclaimer
  const disc = document.createElement("div");
  disc.className = "disclaimer-box";
  disc.innerHTML = `<p></p><p class="disclaimer-sub"></p>`;
  disc.children[0].textContent = state.dataset.disclaimer;
  disc.children[1].textContent = state.dataset.dateNote;
  article.appendChild(disc);

  // Prev / Next Event Book Navigation
  const pager = document.createElement("nav");
  pager.className = "reader-pager";
  if (prevEv) {
    const pBtn = document.createElement("button");
    pBtn.type = "button";
    pBtn.className = "reader-pager-btn";
    pBtn.innerHTML = `<span class="reader-pager-hint"></span><span class="reader-pager-title"></span>`;
    pBtn.children[0].textContent = t(state.lang, "detailPrevEvent");
    pBtn.children[1].textContent = `${formatYearLocalized(prevEv.year, state.lang)} · ${prevEv.title}`;
    pBtn.addEventListener("click", () => openEventDetail(prevEv.id));
    pager.appendChild(pBtn);
  }
  if (nextEv) {
    const nBtn = document.createElement("button");
    nBtn.type = "button";
    nBtn.className = "reader-pager-btn align-right";
    nBtn.innerHTML = `<span class="reader-pager-hint"></span><span class="reader-pager-title"></span>`;
    nBtn.children[0].textContent = t(state.lang, "detailNextEvent");
    nBtn.children[1].textContent = `${formatYearLocalized(nextEv.year, state.lang)} · ${nextEv.title}`;
    nBtn.addEventListener("click", () => openEventDetail(nextEv.id));
    pager.appendChild(nBtn);
  }
  article.appendChild(pager);
}

/* RENDER SELECTED PERSON BIOGRAPHY INSIDE #people-detail (NO POPUP) */
function renderPeopleDetailPane() {
  const personName = state.selectedPersonName;
  const detail = els["people-detail"];
  detail.innerHTML = "";
  if (!personName || !state.dataset) return;

  const profile = state.dataset.peopleProfiles?.[personName] || null;
  const personEvents = state.dataset.events.filter((e) => e.who.includes(personName));
  const uniquePlaces = new Set(personEvents.map((e) => e.place));
  const firstYear = personEvents[0]?.year;
  const lastYear = personEvents[personEvents.length - 1]?.year;
  const spanStr =
    profile?.lifespan ||
    (firstYear === lastYear
      ? formatYearLocalized(firstYear, state.lang)
      : `${formatYearLocalized(firstYear, state.lang)}–${formatYearLocalized(lastYear, state.lang)}`);
  const cssVars = ["--conf-0", "--conf-1", "--conf-2"];

  const head = document.createElement("div");
  head.className = "people-detail-head";

  const headLeft = document.createElement("div");
  if (profile?.role) {
    const roleEl = document.createElement("span");
    roleEl.className = "people-role-badge";
    roleEl.textContent = profile.role;
    headLeft.appendChild(roleEl);
  }
  const h3 = document.createElement("h3");
  h3.textContent = personName;
  const meta = document.createElement("div");
  meta.className = "people-detail-meta";
  meta.textContent = t(state.lang, "personSpanLabel", {
    span: spanStr,
    count: personEvents.length,
    eventNoun: t(state.lang, personEvents.length === 1 ? "eventSingular" : "eventPlural"),
    places: uniquePlaces.size,
    placeNoun: t(state.lang, uniquePlaces.size === 1 ? "placeSingular" : "placePlural")
  });
  headLeft.append(h3, meta);

  const headRight = document.createElement("div");
  headRight.className = "card-top-right";
  const editProfileLink = makeEditIconLink(profile?.editUrl);
  if (editProfileLink) headRight.appendChild(editProfileLink);

  const treeNode = findTreeNodeForPerson(personName);
  if (treeNode) {
    const treeBtn = document.createElement("button");
    treeBtn.type = "button";
    treeBtn.className = "step-btn";
    treeBtn.textContent = t(state.lang, "viewInFamilyTreeBtn");
    treeBtn.addEventListener("click", () => openFamilyTreeForNode(treeNode.id));
    headRight.appendChild(treeBtn);
  }

  const traceBtn = document.createElement("button");
  traceBtn.type = "button";
  traceBtn.className = "step-btn step-btn-primary";
  traceBtn.textContent = t(state.lang, "studyOnMapBtn");
  traceBtn.addEventListener("click", () => {
    state.filters.person = personName;
    state.filters.confidence = "all";
    renderConfidencePills();
    showView("story", { pushHash: true });
    applyFilters({ fitMap: true });
  });
  headRight.appendChild(traceBtn);

  head.append(headLeft, headRight);
  detail.appendChild(head);

  const bioBox = document.createElement("section");
  bioBox.className = "person-bio-box";
  const bioLbl = document.createElement("div");
  bioLbl.className = "reader-section-title";
  bioLbl.textContent = t(state.lang, "bioHeading");
  const bioP = document.createElement("p");
  bioP.className = "person-bio-text";
  bioP.textContent =
    profile?.bio ||
    t(state.lang, "bioFallbackText", {
      count: personEvents.length,
      eventNoun: t(state.lang, personEvents.length === 1 ? "eventSingular" : "eventPlural"),
      span: spanStr
    });
  bioBox.append(bioLbl, bioP);

  const connectedRelations = getConnectedRelations(personName);
  if (connectedRelations.length > 0) {
    const relRow = document.createElement("div");
    relRow.className = "person-co-row";
    const lbl = document.createElement("span");
    lbl.textContent = t(state.lang, "bioRelationsHeading");
    relRow.appendChild(lbl);
    for (const rel of connectedRelations) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "relation-chip";
      const nSpan = document.createElement("span");
      nSpan.textContent = rel.displayName;
      if (rel.relation) {
        const rSpan = document.createElement("span");
        rSpan.className = "relation-tag";
        rSpan.textContent = `· ${rel.relation}`;
        chip.append(nSpan, rSpan);
      } else {
        chip.appendChild(nSpan);
      }
      chip.addEventListener("click", () => {
        if (rel.personName) {
          selectPersonInDirectory(rel.personName, { pushHash: true });
        } else if (rel.treeNode) {
          state.selectedTreeNode = rel.treeNode;
          state.selectedPersonName = null;
          renderPeopleDirectory();
          renderTreeNodeDetailPane(rel.treeNode);
        }
      });
      relRow.appendChild(chip);
    }
    bioBox.appendChild(relRow);
  }
  detail.appendChild(bioBox);

  const refSec = document.createElement("section");
  refSec.className = "person-popup-section";
  const refCount = profile?.references?.length || 0;
  const h2 = document.createElement("h4");
  h2.className = "reader-section-title";
  h2.textContent = refCount > 0
    ? `${t(state.lang, "bioReferencesHeading")} (${refCount})`
    : t(state.lang, "bioReferencesHeading");
  refSec.appendChild(h2);

  if (refCount > 0) {
    const refList = document.createElement("div");
    refList.className = "sources-list";
    for (const ref of profile.references) {
      refList.appendChild(buildSourceItemElement(ref));
    }
    refSec.appendChild(refList);
  }
  refSec.appendChild(buildExternalBioBar(personName));
  detail.appendChild(refSec);

  const chronSec = document.createElement("section");
  chronSec.className = "person-popup-section";
  const cHead = document.createElement("h4");
  cHead.className = "reader-section-title";
  cHead.textContent = `${t(state.lang, "bioChronologyHeading")} (${personEvents.length})`;
  chronSec.appendChild(cHead);

  const list = document.createElement("div");
  list.className = "tl-compact-list";
  for (const ev of personEvents) {
    const row = document.createElement("div");
    row.className = "tl-row";

    const main = document.createElement("div");
    main.className = "tl-row-main";

    const yr = document.createElement("span");
    yr.className = "tl-row-year";
    yr.textContent = formatYearLocalized(ev.year, state.lang);

    const shapeWrap = document.createElement("span");
    shapeWrap.className = "tl-row-shape";
    const shape = document.createElement("span");
    shape.className = `pill-shape shape-conf-${ev.confidence}`;
    shape.style.setProperty("--shape-color", `var(${cssVars[ev.confidence]})`);
    shapeWrap.appendChild(shape);

    const body = document.createElement("div");
    body.className = "tl-row-body";
    const titleLine = document.createElement("div");
    titleLine.className = "tl-row-title-line";
    const titleBtn = document.createElement("button");
    titleBtn.type = "button";
    titleBtn.className = "tl-row-title-btn";
    titleBtn.textContent = ev.title;
    titleBtn.addEventListener("click", () => openEventDetail(ev.id));
    const placeSpan = document.createElement("span");
    placeSpan.className = "tl-row-place";
    placeSpan.textContent = `⌖ ${ev.place}`;
    titleLine.append(titleBtn, placeSpan);
    body.appendChild(titleLine);

    const actions = document.createElement("div");
    actions.className = "tl-row-actions";
    const detBtn = document.createElement("button");
    detBtn.type = "button";
    detBtn.className = "tl-mini-btn tl-mini-btn-accent";
    detBtn.textContent = t(state.lang, "tlReadDetail");
    detBtn.addEventListener("click", () => openEventDetail(ev.id));
    const mapBtn = document.createElement("button");
    mapBtn.type = "button";
    mapBtn.className = "tl-mini-btn";
    mapBtn.textContent = t(state.lang, "tlJumpMap");
    mapBtn.addEventListener("click", () => jumpToEventOnMap(ev.id));
    actions.append(detBtn, mapBtn);

    main.append(yr, shapeWrap, body, actions);
    row.appendChild(main);
    list.appendChild(row);
  }

  chronSec.appendChild(list);
  detail.appendChild(chronSec);
}

/* PLAYBACK, LANGUAGE & EVENTS */
function setLanguage(lang) {
  if (!SUPPORTED_LANGS.includes(lang)) return;
  state.lang = lang;
  localStorage.setItem("chronos-lang", lang);

  applyStaticTranslations();
  map2DView?.setLang(lang);
  guidedTour?.refreshLang();

  if (state.baseDataset) {
    activateDataset(state.baseDataset, { resetFiltersState: false });
  }
}

function stepStory(delta) {
  if (state.filteredEvents.length === 0) return;
  const cur = state.filteredEvents.findIndex((e) => e.id === state.selectedId);
  const next = (cur + delta + state.filteredEvents.length) % state.filteredEvents.length;
  selectEvent(state.filteredEvents[next].id, { fly: true, scrollCard: true });
}

function startPlayback() {
  if (state.filteredEvents.length <= 1) return;
  state.isPlaying = true;
  syncPlaybackIcon();
  clearInterval(state.playTimer);
  state.playTimer = setInterval(() => {
    const cur = state.filteredEvents.findIndex((e) => e.id === state.selectedId);
    if (cur >= state.filteredEvents.length - 1) {
      stopPlayback();
      return;
    }
    selectEvent(state.filteredEvents[cur + 1].id, { fly: true, scrollCard: true });
  }, PLAY_INTERVAL_MS);
}

function stopPlayback() {
  state.isPlaying = false;
  clearInterval(state.playTimer);
  state.playTimer = null;
  syncPlaybackIcon();
}

function togglePlayback() {
  if (state.isPlaying) {
    stopPlayback();
  } else {
    const idx = state.filteredEvents.findIndex((e) => e.id === state.selectedId);
    if (idx >= state.filteredEvents.length - 1 && state.filteredEvents.length > 0) {
      selectEvent(state.filteredEvents[0].id, { fly: true, scrollCard: true });
    }
    startPlayback();
  }
}

function openGuideModal() {
  els["guide-modal"].classList.remove("hidden");
  els["close-guide-btn"].focus();
}

function closeGuideModal() {
  els["guide-modal"].classList.add("hidden");
}

function openPersonPopup(personName, { pushStack = false } = {}) {
  if (!personName || !state.dataset?.facets?.peopleCounts?.has(personName)) return;
  if (pushStack && state.popupPersonName && state.popupPersonName !== personName) {
    state.popupPersonStack.push({ type: "person", value: state.popupPersonName });
  } else if (pushStack && state.popupTreeNode) {
    state.popupPersonStack.push({ type: "tree", value: state.popupTreeNode });
  } else if (!pushStack) {
    state.popupPersonStack = [];
  }
  state.popupTreeNode = null;
  state.popupPersonName = personName;
  renderPersonPopup();
  const treeNode = findTreeNodeForPerson(personName);
  els["person-modal-tree-btn"].dataset.nodeId = treeNode?.id || "";
  els["person-modal-tree-btn"].classList.toggle("hidden", !treeNode);
  els["person-modal-trace-btn"].classList.remove("hidden");
  els["person-modal-full-btn"].classList.remove("hidden");
  els["person-modal"].classList.remove("hidden");
  els["person-modal-body"].scrollTop = 0;
  els["close-person-modal-btn"].focus();
}

function openTreeNodePopup(node, { pushStack = false } = {}) {
  if (!node || !state.dataset?.familyTree) return;
  if (pushStack && state.popupPersonName) {
    state.popupPersonStack.push({ type: "person", value: state.popupPersonName });
  } else if (pushStack && state.popupTreeNode && state.popupTreeNode.id !== node.id) {
    state.popupPersonStack.push({ type: "tree", value: state.popupTreeNode });
  } else if (!pushStack) {
    state.popupPersonStack = [];
  }
  state.popupPersonName = null;
  state.popupTreeNode = node;
  renderTreeNodePopup();
  els["person-modal-tree-btn"].dataset.nodeId = node.id;
  els["person-modal-tree-btn"].classList.remove("hidden");
  els["person-modal-trace-btn"].classList.add("hidden");
  els["person-modal-full-btn"].classList.add("hidden");
  els["person-modal"].classList.remove("hidden");
  els["person-modal-body"].scrollTop = 0;
  els["close-person-modal-btn"].focus();
}

function closePersonPopup() {
  els["person-modal"].classList.add("hidden");
  state.popupPersonName = null;
  state.popupTreeNode = null;
  state.popupPersonStack = [];
}

function renderTreeNodePopup() {
  const node = state.popupTreeNode;
  const tree = state.dataset?.familyTree;
  if (!node || !tree) return;

  els["person-modal-back-btn"].classList.toggle("hidden", state.popupPersonStack.length === 0);
  if (node.role) {
    els["person-modal-role"].textContent = node.role;
    els["person-modal-role"].classList.remove("hidden");
  } else {
    els["person-modal-role"].classList.add("hidden");
  }
  els["person-modal-title"].textContent = node.name;
  syncEditLink(els["edit-person-modal-btn"], tree.editUrl, "ftEditTooltip");
  els["person-modal-meta"].textContent = node.lifespan || tree.title;

  const body = els["person-modal-body"];
  body.innerHTML = "";

  if (node.note) {
    const bioSec = document.createElement("section");
    bioSec.className = "person-popup-section";
    const bioLbl = document.createElement("h3");
    bioLbl.className = "person-popup-section-title";
    bioLbl.textContent = t(state.lang, "bioHeading");
    const bioP = document.createElement("p");
    bioP.className = "person-popup-bio";
    bioP.textContent = node.note;
    bioSec.append(bioLbl, bioP);
    body.appendChild(bioSec);
  }

  // Connected relatives in the family tree (localized directional labels)
  const nodeById = new Map((tree.nodes || []).map((n) => [n.id, n]));
  const relItems = [];
  for (const e of tree.edges || []) {
    if (e.from === node.id && nodeById.has(e.to)) {
      relItems.push({ other: nodeById.get(e.to), label: formatTreeEdgeLabel(e, true) });
    } else if (e.to === node.id && nodeById.has(e.from)) {
      relItems.push({ other: nodeById.get(e.from), label: formatTreeEdgeLabel(e, false) });
    }
  }
  if (relItems.length > 0) {
    const relRow = document.createElement("div");
    relRow.className = "person-co-row";
    const lbl = document.createElement("span");
    lbl.textContent = t(state.lang, "bioRelationsHeading");
    relRow.appendChild(lbl);
    for (const { other, label } of relItems) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "relation-chip";
      const nSpan = document.createElement("span");
      nSpan.textContent = other.name;
      const rSpan = document.createElement("span");
      rSpan.className = "relation-tag";
      rSpan.textContent = `· ${label}`;
      chip.append(nSpan, rSpan);
      chip.addEventListener("click", () => {
        if (other.personName) openPersonPopup(other.personName, { pushStack: true });
        else openTreeNodePopup(other, { pushStack: true });
      });
      relRow.appendChild(chip);
    }
    body.appendChild(relRow);
  }

  const refSec = document.createElement("section");
  refSec.className = "person-popup-section";
  refSec.appendChild(buildExternalBioBar(node.name));
  body.appendChild(refSec);
}

function renderPersonPopup() {
  const personName = state.popupPersonName;
  if (!personName || !state.dataset) return;

  const profile = state.dataset.peopleProfiles?.[personName] || null;
  const personEvents = state.dataset.events.filter((e) => e.who.includes(personName));
  const uniquePlaces = new Set(personEvents.map((e) => e.place));
  const firstYear = personEvents[0]?.year;
  const lastYear = personEvents[personEvents.length - 1]?.year;
  const spanStr =
    profile?.lifespan ||
    (firstYear === lastYear
      ? formatYearLocalized(firstYear, state.lang)
      : `${formatYearLocalized(firstYear, state.lang)}–${formatYearLocalized(lastYear, state.lang)}`);
  const cssVars = ["--conf-0", "--conf-1", "--conf-2"];

  els["person-modal-back-btn"].classList.toggle("hidden", state.popupPersonStack.length === 0);
  if (profile?.role) {
    els["person-modal-role"].textContent = profile.role;
    els["person-modal-role"].classList.remove("hidden");
  } else {
    els["person-modal-role"].classList.add("hidden");
  }
  els["person-modal-title"].textContent = personName;
  syncEditLink(els["edit-person-modal-btn"], profile?.editUrl);
  els["person-modal-meta"].textContent = t(state.lang, "personSpanLabel", {
    span: spanStr,
    count: personEvents.length,
    eventNoun: t(state.lang, personEvents.length === 1 ? "eventSingular" : "eventPlural"),
    places: uniquePlaces.size,
    placeNoun: t(state.lang, uniquePlaces.size === 1 ? "placeSingular" : "placePlural")
  });

  const body = els["person-modal-body"];
  body.innerHTML = "";

  // Biography prose
  const bioSec = document.createElement("section");
  bioSec.className = "person-popup-section";
  const bioLbl = document.createElement("h3");
  bioLbl.className = "person-popup-section-title";
  bioLbl.textContent = t(state.lang, "bioHeading");
  const bioP = document.createElement("p");
  bioP.className = "person-popup-bio";
  bioP.textContent =
    profile?.bio ||
    t(state.lang, "bioFallbackText", {
      count: personEvents.length,
      eventNoun: t(state.lang, personEvents.length === 1 ? "eventSingular" : "eventPlural"),
      span: spanStr
    });
  bioSec.append(bioLbl, bioP);

  // Connected people (merged from profile relations, reverse links, and family tree)
  const connectedRelations = getConnectedRelations(personName);
  if (connectedRelations.length > 0) {
    const relRow = document.createElement("div");
    relRow.className = "person-co-row";
    const lbl = document.createElement("span");
    lbl.textContent = t(state.lang, "bioRelationsHeading");
    relRow.appendChild(lbl);
    for (const rel of connectedRelations) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "relation-chip";
      const nSpan = document.createElement("span");
      nSpan.textContent = rel.displayName;
      if (rel.relation) {
        const rSpan = document.createElement("span");
        rSpan.className = "relation-tag";
        rSpan.textContent = `· ${rel.relation}`;
        chip.append(nSpan, rSpan);
      } else {
        chip.appendChild(nSpan);
      }
      chip.addEventListener("click", () => {
        if (rel.personName) openPersonPopup(rel.personName, { pushStack: true });
        else if (rel.treeNode) openTreeNodePopup(rel.treeNode, { pushStack: true });
      });
      relRow.appendChild(chip);
    }
    bioSec.appendChild(relRow);
  }
  body.appendChild(bioSec);

  // Biographical sources & external biography link
  const refSec = document.createElement("section");
  refSec.className = "person-popup-section";
  const refCount = profile?.references?.length || 0;
  const refHead = document.createElement("h3");
  refHead.className = "person-popup-section-title";
  refHead.textContent = refCount > 0
    ? `${t(state.lang, "bioReferencesHeading")} (${refCount})`
    : t(state.lang, "bioReferencesHeading");
  refSec.appendChild(refHead);

  if (refCount > 0) {
    const refList = document.createElement("div");
    refList.className = "sources-list";
    for (const ref of profile.references) {
      refList.appendChild(buildSourceItemElement(ref));
    }
    refSec.appendChild(refList);
  }
  refSec.appendChild(buildExternalBioBar(personName));
  body.appendChild(refSec);

  // Chronological appearances (jump to detail or map right from popup)
  if (personEvents.length > 0) {
    const chronSec = document.createElement("section");
    chronSec.className = "person-popup-section";
    const cHead = document.createElement("h3");
    cHead.className = "person-popup-section-title";
    cHead.textContent = `${t(state.lang, "bioChronologyHeading")} (${personEvents.length})`;
    chronSec.appendChild(cHead);

    const list = document.createElement("div");
    list.className = "tl-compact-list";
    for (const ev of personEvents) {
      const row = document.createElement("div");
      row.className = "tl-row";
      const main = document.createElement("div");
      main.className = "tl-row-main";

      const yr = document.createElement("span");
      yr.className = "tl-row-year";
      yr.textContent = formatYearLocalized(ev.year, state.lang);

      const shapeWrap = document.createElement("span");
      shapeWrap.className = "tl-row-shape";
      const shape = document.createElement("span");
      shape.className = `pill-shape shape-conf-${ev.confidence}`;
      shape.style.setProperty("--shape-color", `var(${cssVars[ev.confidence]})`);
      shapeWrap.appendChild(shape);

      const rowBody = document.createElement("div");
      rowBody.className = "tl-row-body";
      const titleLine = document.createElement("div");
      titleLine.className = "tl-row-title-line";
      const titleBtn = document.createElement("button");
      titleBtn.type = "button";
      titleBtn.className = "tl-row-title-btn";
      titleBtn.textContent = ev.title;
      titleBtn.addEventListener("click", () => {
        closePersonPopup();
        openEventDetail(ev.id);
      });
      const placeSpan = document.createElement("span");
      placeSpan.className = "tl-row-place";
      placeSpan.textContent = `⌖ ${ev.place}`;
      titleLine.append(titleBtn, placeSpan);
      rowBody.appendChild(titleLine);

      const actions = document.createElement("div");
      actions.className = "tl-row-actions";
      const detBtn = document.createElement("button");
      detBtn.type = "button";
      detBtn.className = "tl-mini-btn tl-mini-btn-accent";
      detBtn.textContent = t(state.lang, "tlReadDetail");
      detBtn.addEventListener("click", () => {
        closePersonPopup();
        openEventDetail(ev.id);
      });
      const mapBtn = document.createElement("button");
      mapBtn.type = "button";
      mapBtn.className = "tl-mini-btn";
      mapBtn.textContent = t(state.lang, "tlJumpMap");
      mapBtn.addEventListener("click", () => {
        closePersonPopup();
        jumpToEventOnMap(ev.id);
      });
      actions.append(detBtn, mapBtn);

      main.append(yr, shapeWrap, rowBody, actions);
      row.appendChild(main);
      list.appendChild(row);
    }
    chronSec.appendChild(list);
    body.appendChild(chronSec);
  }
}

function bindEvents() {
  els["topic-select"].addEventListener("change", (e) => {
    loadTopicById(e.target.value).catch((err) => showToast(err.message));
  });

  ["story", "timeline", "people"].forEach((tab) => {
    els[`tab-${tab}`].addEventListener("click", () => showView(tab, { pushHash: true }));
  });

  els["family-tree-back-btn"].addEventListener("click", () => {
    showView(state.returnTab || "people", { pushHash: true });
  });

  els["person-modal-tree-btn"].addEventListener("click", () => {
    const nodeId = els["person-modal-tree-btn"].dataset.nodeId || null;
    openFamilyTreeForNode(nodeId);
  });

  els["close-person-modal-btn"].addEventListener("click", closePersonPopup);
  els["person-modal"].addEventListener("click", (e) => {
    if (e.target === els["person-modal"]) closePersonPopup();
  });
  els["person-modal-back-btn"].addEventListener("click", () => {
    const prev = state.popupPersonStack.pop();
    if (!prev) return;
    if (prev.type === "tree") {
      state.popupPersonName = null;
      state.popupTreeNode = prev.value;
      els["person-modal-trace-btn"].classList.add("hidden");
      els["person-modal-full-btn"].classList.add("hidden");
      renderTreeNodePopup();
    } else {
      state.popupTreeNode = null;
      state.popupPersonName = prev.value;
      els["person-modal-trace-btn"].classList.remove("hidden");
      els["person-modal-full-btn"].classList.remove("hidden");
      renderPersonPopup();
    }
    els["person-modal-body"].scrollTop = 0;
  });
  els["person-modal-trace-btn"].addEventListener("click", () => {
    const name = state.popupPersonName;
    if (!name) return;
    closePersonPopup();
    state.filters.person = name;
    state.filters.confidence = "all";
    renderConfidencePills();
    showView("story", { pushHash: true });
    applyFilters({ fitMap: true });
  });
  els["person-modal-full-btn"].addEventListener("click", () => {
    const name = state.popupPersonName;
    if (!name) return;
    closePersonPopup();
    openPersonProfile(name);
  });

  els["guide-btn"].addEventListener("click", openGuideModal);
  els["close-guide-btn"].addEventListener("click", closeGuideModal);
  els["replay-tour-btn"].addEventListener("click", () => {
    closeGuideModal();
    guidedTour?.start();
  });
  els["guide-modal"].addEventListener("click", (e) => {
    if (e.target === els["guide-modal"]) closeGuideModal();
  });

  els["lang-toggle-btn"].addEventListener("click", () => {
    setLanguage(state.lang === "en" ? "id" : "en");
  });

  els["theme-toggle-btn"].addEventListener("click", () => {
    applyTheme(state.theme === "dark" ? "light" : "dark", true);
  });

  els["map-style-btn"].addEventListener("click", () => {
    state.mapStyle = state.mapStyle === "satellite" ? "atlas" : "satellite";
    syncMapControlTooltips();
    map2DView?.setMapStyle(state.mapStyle);
  });

  els["search-input"].addEventListener("input", (e) => {
    state.filters.query = e.target.value;
    applyFilters({ fitMap: false });
  });

  els["people-search-input"].addEventListener("input", (e) => {
    state.peopleSearchQuery = e.target.value;
    renderPeopleDirectory();
  });

  els["clear-who-btn"].addEventListener("click", () => {
    state.filters.person = "";
    applyFilters({ fitMap: true });
  });

  els["prev-btn"].addEventListener("click", () => {
    stopPlayback();
    stepStory(-1);
  });
  els["next-btn"].addEventListener("click", () => {
    stopPlayback();
    stepStory(1);
  });
  els["play-btn"].addEventListener("click", togglePlayback);

  els["route-toggle-btn"].addEventListener("click", () => {
    state.showFullRoute = !state.showFullRoute;
    syncMapControlTooltips();
    map2DView?.setShowFullRoute(state.showFullRoute);
  });

  els["reset-view-btn"].addEventListener("click", () => {
    if (state.dataset) {
      map2DView?.flyToView(state.dataset.defaultView, state.filteredEvents);
    }
  });

  window.addEventListener("popstate", applyHashRoute);
  window.addEventListener("hashchange", applyHashRoute);

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!els["person-modal"].classList.contains("hidden")) {
        closePersonPopup();
        return;
      }
      if (!els["guide-modal"].classList.contains("hidden")) {
        closeGuideModal();
        return;
      }
    }
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key === "/") {
      e.preventDefault();
      showView("story", { pushHash: true });
      els["search-input"].focus();
    } else if (state.activeView === "story" && e.key === "ArrowRight") {
      e.preventDefault();
      stopPlayback();
      stepStory(1);
    } else if (state.activeView === "story" && e.key === "ArrowLeft") {
      e.preventDefault();
      stopPlayback();
      stepStory(-1);
    } else if (state.activeView === "story" && e.key === " ") {
      e.preventDefault();
      togglePlayback();
    }
  });
}

async function boot() {
  cacheDom();
  initPreferences();
  bindEvents();

  try {
    await loadI18nBundles();

    map2DView = new Map2DView(els["map2d-container"], {
      onSelectEvent: (id) => {
        stopPlayback();
        selectEvent(id, { fly: true, scrollCard: true });
      }
    });
    await map2DView.init();
    map2DView.setTheme(state.theme);
    map2DView.setLang(state.lang);

    await loadManifest();
    await loadTopicById(state.manifest.defaultDatasetId);
    applyHashRoute();

    els["map-loading"].classList.add("hidden");

    guidedTour = new GuidedTour({
      getLang: () => state.lang,
      onEnsureStoryView: () => showView("story", { pushHash: false })
    });
    if (guidedTour.shouldAutoStart() && state.activeView === "story") {
      setTimeout(() => guidedTour.start(), 450);
    }
  } catch (err) {
    console.error(err);
    els["map-loading"].textContent = `Error: ${err.message}`;
  }
}

window.addEventListener("DOMContentLoaded", boot);
