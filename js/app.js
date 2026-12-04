import {
  normalizeDataset,
  createStarterTemplate
} from "./schema-normalizer.js";
import { Map2DView } from "./map-2d-view.js";
import { StudioController } from "./studio.js";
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
  customDatasets: new Map(),
  baseDataset: null,
  dataset: null,
  filteredEvents: [],
  selectedId: null,
  activeView: "story", // "story" | "timeline" | "people" | "event-detail" | "person-profile"
  returnTab: "story",
  detailEventId: null,
  profilePersonName: null,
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
let studioCtrl = null;
let scrollObserver = null;
let suppressScrollSyncUntil = 0;
let toastTimer = null;

function $(id) {
  return document.getElementById(id);
}

function cacheDom() {
  [
    "topic-select", "tab-story", "tab-timeline", "tab-people",
    "studio-btn", "studio-modal", "close-studio-btn", "studio-modal-body",
    "guide-btn", "guide-modal", "close-guide-btn",
    "lang-toggle-btn", "lang-label", "theme-toggle-btn", "theme-label",
    "map-style-btn", "map-style-label",
    "import-json-btn", "import-json-input", "download-template-btn",
    "view-story", "view-timeline", "view-people",
    "view-event-detail", "event-detail-article",
    "view-person-profile", "person-profile-article",
    "search-input", "confidence-pills", "who-banner", "who-banner-text",
    "clear-who-btn", "story-scroll", "topic-category", "era-badge",
    "edit-topic-btn", "topic-title", "topic-subtitle", "chapter-nav", "dataset-disclaimer",
    "dataset-date-note", "story-feed", "prev-btn", "play-btn", "play-icon",
    "pause-icon", "next-btn", "step-status", "progress-fill",
    "map2d-container", "map-loading", "route-toggle-btn", "route-toggle-label",
    "reset-view-btn", "map-active-place", "edit-active-place-btn",
    "causes-section", "causes-grid", "timeline-chapters",
    "people-search-input", "people-grid", "toast"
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

function makeEditIconBtn(onClick, tooltip = "") {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "edit-icon-btn";
  const label = tooltip || t(state.lang, "editItemTooltip");
  btn.title = label;
  btn.setAttribute("aria-label", label);
  btn.innerHTML = EDIT_ICON_SVG;
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    onClick();
  });
  return btn;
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
  els["map-style-label"].textContent = t(
    state.lang,
    state.mapStyle === "satellite" ? "btnAtlas" : "btnSatellite"
  );
  els["route-toggle-btn"].classList.toggle("is-active", state.showFullRoute);
  els["route-toggle-label"].textContent = t(
    state.lang,
    state.showFullRoute ? "fullRouteOn" : "fullRouteOff"
  );
  els["prev-btn"].setAttribute("aria-label", t(state.lang, "btnPrev"));
  els["prev-btn"].title = `${t(state.lang, "btnPrev")} (←)`;
  els["next-btn"].setAttribute("aria-label", t(state.lang, "btnNext"));
  els["next-btn"].title = `${t(state.lang, "btnNext")} (→)`;
  syncPlaybackIcon();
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
  const kind = document.createElement("span");
  kind.className = `source-kind-badge ${srcStyle.cls}`;
  kind.textContent = `${srcStyle.glyph} ${src.kind}`;
  const rightMeta = document.createElement("div");
  rightMeta.className = "card-top-right";
  const century = document.createElement("span");
  century.className = "source-century";
  century.textContent = src.century || "";
  rightMeta.appendChild(century);
  if (src.sourceId) {
    rightMeta.appendChild(
      makeEditIconBtn(() => openStudioModal({ type: "source", id: src.sourceId }))
    );
  }
  top.append(kind, rightMeta);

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
  if (src.url) {
    const a = document.createElement("a");
    a.className = `inline-source-chip ${srcStyle.cls}`;
    a.href = src.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.title = `${src.name}${src.publisher ? ` — ${src.publisher}` : ""}`;
    a.textContent = shortLabel;
    a.addEventListener("click", (e) => e.stopPropagation());
    return a;
  }
  const span = document.createElement("span");
  span.className = `inline-source-chip ${srcStyle.cls}`;
  span.title = `${src.name}${src.publisher ? ` — ${src.publisher}` : ""}`;
  span.textContent = shortLabel;
  return span;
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

  for (const [id, ds] of state.customDatasets.entries()) {
    const opt = document.createElement("option");
    opt.value = id;
    const localized = getLocalizedDataset(ds, state.lang, state.i18nBundles[state.lang]);
    opt.textContent = `${t(state.lang, "customPrefix")} ${localized.title}`;
    select.appendChild(opt);
  }

  if (state.dataset) select.value = state.dataset.id;
}

async function loadTopicById(id) {
  stopPlayback();
  if (state.customDatasets.has(id)) {
    activateDataset(state.customDatasets.get(id), { resetFiltersState: true });
    return;
  }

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
    if (state.activeView === "event-detail" || state.activeView === "person-profile") {
      showView("story", { pushHash: true });
    }
  }

  renderTopicSelector();
  els["topic-select"].value = state.dataset.id;
  els["topic-category"].textContent = state.dataset.category;
  els["era-badge"].textContent = state.dataset.eraLabel;
  els["topic-title"].textContent = state.dataset.title;
  els["topic-subtitle"].textContent = state.dataset.subtitle;
  els["dataset-disclaimer"].textContent = state.dataset.disclaimer;
  els["dataset-date-note"].textContent = state.dataset.dateNote;

  renderConfidencePills();
  renderChapterNav();
  applyFilters({
    preserveSelectedId: resetFiltersState ? null : prevSelectedId,
    fitMap: resetFiltersState
  });
  renderTimelineBoard();
  renderPeopleDirectory();

  // Keep dedicated open page refreshed on language switch
  if (state.activeView === "event-detail" && state.detailEventId) {
    renderEventDetailPage(state.detailEventId);
  } else if (state.activeView === "person-profile" && state.profilePersonName) {
    renderPersonProfilePage(state.profilePersonName);
  }
}

/* NAVIGATION & HASH ROUTING */
function showView(viewName, { pushHash = false, hashValue = null } = {}) {
  state.activeView = viewName;
  const allViews = ["story", "timeline", "people", "event-detail", "person-profile"];
  for (const v of allViews) {
    els[`view-${v}`].classList.toggle("hidden", v !== viewName);
  }

  const activeTabHighlight =
    viewName === "person-profile"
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
  } else if (viewName === "event-detail") {
    els["view-event-detail"].scrollTop = 0;
  } else if (viewName === "person-profile") {
    els["view-person-profile"].scrollTop = 0;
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
  if (["story", "timeline", "people"].includes(state.activeView)) {
    state.returnTab = state.activeView;
  }
  state.profilePersonName = personName;
  renderPersonProfilePage(personName);
  showView("person-profile", { pushHash, hashValue: `#person/${encodeURIComponent(personName)}` });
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
  }
  showView("story", { pushHash: false });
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
  topRight.append(
    confBadge,
    makeEditIconBtn(() => openStudioModal({ type: "event", id: ev.id }))
  );

  topRow.append(stepDate, topRight);

  const titleEl = document.createElement("h3");
  titleEl.className = "card-title";
  titleEl.textContent = ev.title;

  const placeRow = document.createElement("div");
  placeRow.className = "card-place-row";
  placeRow.textContent = `⌖ ${ev.place}`;

  // Kept short (2-line clamp via CSS) — long paragraphs live in the dedicated Detail Reader
  const summaryEl = document.createElement("p");
  summaryEl.className = "card-summary";
  summaryEl.textContent = ev.summary;

  card.append(topRow, titleEl, placeRow, summaryEl);

  // Compact top people chips (click opens dedicated biography profile)
  if (ev.who.length > 0) {
    const whoRow = document.createElement("div");
    whoRow.className = "card-who-row";
    for (const person of ev.who.slice(0, 4)) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "person-chip";
      chip.textContent = person;
      chip.title = t(state.lang, "openBioTooltip");
      chip.addEventListener("click", (e) => {
        e.stopPropagation();
        openPersonProfile(person);
      });
      whoRow.appendChild(chip);
    }
    card.appendChild(whoRow);
  }

  // Compact footer: quick source chips + dedicated "Read full detail →" button
  const footer = document.createElement("div");
  footer.className = "card-footer-bar";

  const srcPills = document.createElement("div");
  srcPills.className = "card-source-pills";
  for (const s of ev.sources.slice(0, 2)) {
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

      nodes.append(
        btnFrom,
        arrow,
        btnTo,
        makeEditIconBtn(() => openStudioModal({ type: "link", id: `${link.from}->${link.to}` }))
      );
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
        for (const s of linkSources) srcWrap.appendChild(buildInlineSourceChip(s));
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
      for (const s of ev.sources.slice(0, 2)) {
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

      actions.append(
        detBtn,
        mapBtn,
        makeEditIconBtn(() => openStudioModal({ type: "event", id: ev.id }))
      );
      main.append(yr, shapeWrap, body, actions);
      row.appendChild(main);
      list.appendChild(row);
    }

    card.append(head, list);
    chaptersWrap.appendChild(card);
  });
}

/* VIEW 3: SEARCHABLE PEOPLE DIRECTORY (CLICKS INTO DEDICATED BIOGRAPHY PROFILE PAGE) */
function renderPeopleDirectory() {
  const grid = els["people-grid"];
  grid.innerHTML = "";

  const q = state.peopleSearchQuery.trim().toLowerCase();
  const allPeople = state.dataset.facets.people;
  const filtered = q
    ? allPeople.filter(([name]) => {
        const prof = state.dataset.peopleProfiles?.[name];
        const hay = `${name} ${prof?.role || ""} ${prof?.bio || ""}`.toLowerCase();
        return hay.includes(q);
      })
    : allPeople;

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-card"><strong>${t(state.lang, "noMatchTitle")}</strong></div>`;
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

    const card = document.createElement("button");
    card.type = "button";
    card.className = "person-dir-card";

    const top = document.createElement("div");
    top.className = "person-dir-top";
    const name = document.createElement("h3");
    name.className = "person-dir-name";
    name.textContent = person;
    const rightTop = document.createElement("div");
    rightTop.className = "card-top-right";
    const countBadge = document.createElement("span");
    countBadge.className = "person-count-badge";
    countBadge.textContent = `${count} ${t(
      state.lang,
      count === 1 ? "eventSingular" : "eventPlural"
    )}`;
    rightTop.append(
      countBadge,
      makeEditIconBtn(() => openStudioModal({ type: "person", id: person }))
    );
    top.append(name, rightTop);

    card.appendChild(top);

    if (profile?.role) {
      const role = document.createElement("div");
      role.className = "person-dir-role";
      role.textContent = profile.role;
      card.appendChild(role);
    }

    const snippet = document.createElement("p");
    snippet.className = "person-dir-snippet";
    snippet.textContent =
      profile?.bio ||
      t(state.lang, "bioFallbackText", {
        count,
        eventNoun: t(state.lang, count === 1 ? "eventSingular" : "eventPlural"),
        span
      });
    card.appendChild(snippet);

    const foot = document.createElement("div");
    foot.className = "person-dir-foot";
    const spanEl = document.createElement("span");
    spanEl.textContent = span;
    const openLbl = document.createElement("span");
    openLbl.style.color = "var(--accent)";
    openLbl.style.fontWeight = "700";
    openLbl.textContent = t(state.lang, "openProfileBtn");
    foot.append(spanEl, openLbl);
    card.appendChild(foot);

    card.addEventListener("click", () => openPersonProfile(person));
    grid.appendChild(card);
  }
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
  navRight.append(
    makeEditIconBtn(() => openStudioModal({ type: "event", id: ev.id })),
    mapBtn
  );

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
  if (ev.placeId) {
    facts.appendChild(
      makeEditIconBtn(() => openStudioModal({ type: "place", id: ev.placeId }))
    );
  }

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

  const lead = document.createElement("p");
  lead.className = "reader-lead";
  lead.textContent = ev.summary;
  prose.appendChild(lead);

  if (ev.longStory && ev.longStory.length > 0) {
    for (const para of ev.longStory) {
      const p = document.createElement("p");
      p.className = "reader-paragraph";
      p.textContent = para;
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
      pCard.addEventListener("click", () => openPersonProfile(person));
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

/* VIEW 5: DEDICATED FULL-PAGE PERSON BIOGRAPHY PROFILE */
function renderPersonProfilePage(personName) {
  const article = els["person-profile-article"];
  article.innerHTML = "";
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

  // Top Back / Trace on Map bar
  const navBar = document.createElement("div");
  navBar.className = "reader-nav-bar";

  const backBtn = document.createElement("button");
  backBtn.type = "button";
  backBtn.className = "bar-btn";
  backBtn.textContent = t(state.lang, "backToPeopleBtn");
  backBtn.addEventListener("click", () => showView("people", { pushHash: true }));

  const navRight = document.createElement("div");
  navRight.className = "card-top-right";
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
  navRight.append(
    makeEditIconBtn(() => openStudioModal({ type: "person", id: personName })),
    traceBtn
  );

  navBar.append(backBtn, navRight);
  article.appendChild(navBar);

  // Profile Header
  const header = document.createElement("header");
  header.className = "reader-header";

  if (profile?.role) {
    const roleEl = document.createElement("span");
    roleEl.className = "people-role-badge";
    roleEl.style.alignSelf = "flex-start";
    roleEl.textContent = profile.role;
    header.appendChild(roleEl);
  }

  const title = document.createElement("h1");
  title.className = "reader-title";
  title.textContent = personName;

  const meta = document.createElement("div");
  meta.className = "reader-facts";
  meta.textContent = t(state.lang, "personSpanLabel", {
    span: spanStr,
    count: personEvents.length,
    eventNoun: t(state.lang, personEvents.length === 1 ? "eventSingular" : "eventPlural"),
    places: uniquePlaces.size,
    placeNoun: t(state.lang, uniquePlaces.size === 1 ? "placeSingular" : "placePlural")
  });

  header.append(title, meta);
  article.appendChild(header);

  // Dedicated Biography Prose + Connected Relations
  const bioSec = document.createElement("section");
  bioSec.className = "reader-prose";
  const bioLbl = document.createElement("div");
  bioLbl.className = "reader-section-title";
  bioLbl.textContent = t(state.lang, "bioHeading");
  const bioP = document.createElement("p");
  bioP.className = "reader-lead";
  bioP.textContent =
    profile?.bio ||
    t(state.lang, "bioFallbackText", {
      count: personEvents.length,
      eventNoun: t(state.lang, personEvents.length === 1 ? "eventSingular" : "eventPlural"),
      span: spanStr
    });
  bioSec.append(bioLbl, bioP);

  const explicitRelations = (profile?.relations || []).filter((r) =>
    state.dataset.facets.peopleCounts.has(r.name)
  );
  if (explicitRelations.length > 0) {
    const relRow = document.createElement("div");
    relRow.className = "person-co-row";
    const lbl = document.createElement("span");
    lbl.textContent = t(state.lang, "bioRelationsHeading");
    relRow.appendChild(lbl);
    for (const rel of explicitRelations) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "relation-chip";
      const nSpan = document.createElement("span");
      nSpan.textContent = rel.name;
      const rSpan = document.createElement("span");
      rSpan.className = "relation-tag";
      rSpan.textContent = `· ${rel.relation}`;
      chip.append(nSpan, rSpan);
      chip.addEventListener("click", () => openPersonProfile(rel.name));
      relRow.appendChild(chip);
    }
    bioSec.appendChild(relRow);
  }
  article.appendChild(bioSec);

  // Dedicated Biographical Books & References
  if (profile?.references && profile.references.length > 0) {
    const refSec = document.createElement("section");
    refSec.className = "reader-section";
    const h2 = document.createElement("h2");
    h2.className = "reader-section-title";
    h2.textContent = `${t(state.lang, "bioReferencesHeading")} (${profile.references.length})`;
    const refList = document.createElement("div");
    refList.className = "sources-list";
    for (const ref of profile.references) {
      refList.appendChild(buildSourceItemElement(ref));
    }
    refSec.append(h2, refList);
    article.appendChild(refSec);
  }

  // Compact Chronological Timeline of Events (each links to Dedicated Event Detail & Map)
  const chronSec = document.createElement("section");
  chronSec.className = "reader-section";
  const cHead = document.createElement("h2");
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
  article.appendChild(chronSec);
}

/* PLAYBACK, LANGUAGE & EVENTS */
function setLanguage(lang) {
  if (!SUPPORTED_LANGS.includes(lang)) return;
  state.lang = lang;
  localStorage.setItem("chronos-lang", lang);

  applyStaticTranslations();
  map2DView?.setLang(lang);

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

async function handleJsonFile(file) {
  try {
    const text = await file.text();
    const raw = JSON.parse(text);
    const dataset = normalizeDataset(raw);
    if (!raw.id) dataset.id = `custom-${Date.now()}`;
    state.customDatasets.set(dataset.id, dataset);
    activateDataset(dataset, { resetFiltersState: true });
    showToast(
      t(state.lang, "toastLoadedCustom", {
        title: state.dataset.title,
        count: state.dataset.events.length
      })
    );
  } catch (err) {
    showToast(t(state.lang, "toastInvalidJson", { error: err.message }));
  }
}

function downloadStarterTemplate() {
  const blob = new Blob([JSON.stringify(createStarterTemplate(), null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "topic-template.json";
  a.click();
  URL.revokeObjectURL(url);
  showToast(t(state.lang, "toastTemplateDownloaded"));
}

function openGuideModal() {
  els["guide-modal"].classList.remove("hidden");
  els["close-guide-btn"].focus();
}

function closeGuideModal() {
  els["guide-modal"].classList.add("hidden");
}

function openStudioModal(target = null) {
  if (!studioCtrl) {
    studioCtrl = new StudioController(els["studio-modal-body"], {
      getContext: () => ({
        lang: state.lang,
        baseDataset: state.baseDataset,
        dataset: state.dataset,
        idBundle: state.i18nBundles.id,
        registry: state.registry
      }),
      onLivePreviewEvent: ({ evObj, placeObj, srcObj, peopleNames, enLong, idLong }) => {
        const rawCopy = structuredClone({
          ...state.baseDataset,
          events: state.baseDataset.events.filter((e) => e.id !== evObj.id),
          links: state.baseDataset.explicitLinks,
          people: state.baseDataset.peopleProfiles
        });
        rawCopy.events.push({
          id: evObj.id,
          year: evObj.year,
          placeId: evObj.placeId,
          peopleIds: evObj.peopleIds,
          displayDate: evObj.i18n.en.displayDate,
          title: evObj.i18n.en.title,
          place: placeObj?.names?.en || evObj.placeId,
          lat: placeObj?.lat ?? 21.42,
          lng: placeObj?.lng ?? 39.83,
          who: peopleNames,
          summary: evObj.i18n.en.summary,
          longStory: enLong,
          confidence: evObj.confidence,
          disputed: evObj.i18n.en.disputed,
          sources: [
            {
              sourceId: evObj.sources[0].sourceId,
              kind: srcObj?.kind || "Source",
              name: evObj.sources[0].section,
              url: evObj.sources[0].url || srcObj?.url || null,
              publisher: srcObj?.publisher || null,
              century: srcObj?.century || null
            }
          ]
        });
        if (!state.i18nBundles.id) state.i18nBundles.id = {};
        if (!state.i18nBundles.id[rawCopy.id]) state.i18nBundles.id[rawCopy.id] = { events: {} };
        state.i18nBundles.id[rawCopy.id].events[evObj.id] = {
          displayDate: evObj.i18n.id.displayDate,
          title: evObj.i18n.id.title,
          place: placeObj?.names?.id || placeObj?.names?.en || evObj.placeId,
          summary: evObj.i18n.id.summary,
          longStory: idLong,
          disputed: evObj.i18n.id.disputed
        };
        const updated = normalizeDataset(rawCopy);
        activateDataset(updated, { resetFiltersState: false });
        closeStudioModal();
        jumpToEventOnMap(evObj.id);
        showToast(t(state.lang, "studioPreviewApplied"));
      },
      onLivePreviewPerson: (personObj) => {
        if (!state.baseDataset.peopleProfiles) state.baseDataset.peopleProfiles = {};
        state.baseDataset.peopleProfiles[personObj.name] = {
          id: personObj.id,
          role: personObj.role.en,
          lifespan: personObj.lifespan.en,
          bio: personObj.bio.en,
          relations: [],
          references: []
        };
        if (state.i18nBundles.id?.[state.baseDataset.id]) {
          if (!state.i18nBundles.id[state.baseDataset.id].people) {
            state.i18nBundles.id[state.baseDataset.id].people = {};
          }
          state.i18nBundles.id[state.baseDataset.id].people[personObj.name] = {
            role: personObj.role.id,
            lifespan: personObj.lifespan.id,
            bio: personObj.bio.id
          };
        }
        activateDataset(state.baseDataset, { resetFiltersState: false });
        closeStudioModal();
        showToast(t(state.lang, "studioPreviewApplied"));
      },
      onLivePreviewTopic: (topicObj) => {
        state.baseDataset.title = topicObj.title.en;
        state.baseDataset.subtitle = topicObj.subtitle.en;
        state.baseDataset.disclaimer = topicObj.disclaimer.en;
        if (state.i18nBundles.id?.[state.baseDataset.id]) {
          state.i18nBundles.id[state.baseDataset.id].title = topicObj.title.id;
          state.i18nBundles.id[state.baseDataset.id].subtitle = topicObj.subtitle.id;
          state.i18nBundles.id[state.baseDataset.id].disclaimer = topicObj.disclaimer.id;
        }
        activateDataset(state.baseDataset, { resetFiltersState: false });
        closeStudioModal();
        showToast(t(state.lang, "studioPreviewApplied"));
      },
      onToast: showToast
    });
  }
  if (target) studioCtrl.openTarget(target);
  else studioCtrl.render();
  els["studio-modal"].classList.remove("hidden");
  els["close-studio-btn"].focus();
}

function closeStudioModal() {
  els["studio-modal"].classList.add("hidden");
}

function bindEvents() {
  els["topic-select"].addEventListener("change", (e) => {
    loadTopicById(e.target.value).catch((err) => showToast(err.message));
  });

  ["story", "timeline", "people"].forEach((tab) => {
    els[`tab-${tab}`].addEventListener("click", () => showView(tab, { pushHash: true }));
  });

  els["studio-btn"].addEventListener("click", () => openStudioModal());
  els["edit-topic-btn"].addEventListener("click", () => openStudioModal({ type: "topic" }));
  els["edit-active-place-btn"].addEventListener("click", () => {
    const ev = state.dataset?.eventById.get(state.selectedId);
    openStudioModal({ type: "place", id: ev?.placeId || null });
  });
  els["close-studio-btn"].addEventListener("click", closeStudioModal);
  els["studio-modal"].addEventListener("click", (e) => {
    if (e.target === els["studio-modal"]) closeStudioModal();
  });

  els["guide-btn"].addEventListener("click", openGuideModal);
  els["close-guide-btn"].addEventListener("click", closeGuideModal);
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
    els["map-style-label"].textContent = t(
      state.lang,
      state.mapStyle === "satellite" ? "btnAtlas" : "btnSatellite"
    );
    map2DView?.setMapStyle(state.mapStyle);
  });

  els["import-json-btn"].addEventListener("click", () => els["import-json-input"].click());
  els["import-json-input"].addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (file) {
      closeGuideModal();
      handleJsonFile(file);
    }
    e.target.value = "";
  });
  els["download-template-btn"].addEventListener("click", downloadStarterTemplate);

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
    els["route-toggle-btn"].classList.toggle("is-active", state.showFullRoute);
    els["route-toggle-label"].textContent = t(
      state.lang,
      state.showFullRoute ? "fullRouteOn" : "fullRouteOff"
    );
    map2DView?.setShowFullRoute(state.showFullRoute);
  });

  els["reset-view-btn"].addEventListener("click", () => {
    if (state.dataset) {
      map2DView?.flyToView(state.dataset.defaultView, state.filteredEvents);
    }
  });

  window.addEventListener("popstate", applyHashRoute);
  window.addEventListener("hashchange", applyHashRoute);

  window.addEventListener("dragover", (e) => e.preventDefault());
  window.addEventListener("drop", (e) => {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    if (file && file.name.endsWith(".json")) handleJsonFile(file);
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!els["studio-modal"].classList.contains("hidden")) {
        closeStudioModal();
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
  } catch (err) {
    console.error(err);
    els["map-loading"].textContent = `Error: ${err.message}`;
  }
}

window.addEventListener("DOMContentLoaded", boot);
