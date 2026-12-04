import { t } from "./i18n.js";

const GITHUB_REPO = "ramustha/chronos";
const GITHUB_BRANCH = "main";

function slugify(str) {
  return String(str || "")
    .replaceAll("ﷺ", "pbuh")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function downloadText(filename, text, mime = "application/json") {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function buildGithubUrl(repoPath, content, isExisting = false) {
  if (isExisting) {
    return `https://github.com/${GITHUB_REPO}/edit/${GITHUB_BRANCH}/${repoPath}`;
  }
  const params = new URLSearchParams({ filename: repoPath, value: content });
  return `https://github.com/${GITHUB_REPO}/new/${GITHUB_BRANCH}?${params.toString()}`;
}

export class StudioController {
  constructor(
    rootEl,
    { getContext, onLivePreviewEvent, onLivePreviewPerson, onLivePreviewTopic, onToast }
  ) {
    this.root = rootEl;
    this.getContext = getContext;
    this.onLivePreviewEvent = onLivePreviewEvent;
    this.onLivePreviewPerson = onLivePreviewPerson;
    this.onLivePreviewTopic = onLivePreviewTopic;
    this.onToast = onToast;
    this.entityType = "event"; // "event" | "person" | "place" | "source" | "link" | "topic"
    this.targetId = null;
  }

  openTarget({ type = "event", id = null } = {}) {
    this.entityType = type;
    this.targetId = id;
    this.render();
  }

  render() {
    const { lang, baseDataset, dataset, idBundle, registry } = this.getContext();
    if (!dataset || !baseDataset) return;

    this.root.innerHTML = "";

    const tabs = document.createElement("div");
    tabs.className = "studio-tabs";
    const defs = [
      ["event", t(lang, "studioTabEvent")],
      ["person", t(lang, "studioTabPerson")],
      ["place", t(lang, "studioTabPlace")],
      ["source", t(lang, "studioTabSource")],
      ["link", t(lang, "studioTabLink")],
      ["topic", t(lang, "studioTabTopic")]
    ];
    for (const [id, label] of defs) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `mode-tab ${this.entityType === id ? "is-active" : ""}`;
      btn.textContent = label;
      btn.addEventListener("click", () => {
        this.entityType = id;
        this.targetId = null;
        this.render();
      });
      tabs.appendChild(btn);
    }
    this.root.appendChild(tabs);

    const grid = document.createElement("div");
    grid.className = "studio-grid";

    const formCol = document.createElement("form");
    formCol.className = "studio-form";
    formCol.addEventListener("submit", (e) => e.preventDefault());

    const outputCol = document.createElement("div");
    outputCol.className = "studio-output";

    const ctx = { lang, baseDataset, dataset, idTopic: idBundle?.[baseDataset.id] || {}, registry };

    if (this.entityType === "event") this.renderEventForm(formCol, outputCol, ctx);
    else if (this.entityType === "person") this.renderPersonForm(formCol, outputCol, ctx);
    else if (this.entityType === "place") this.renderPlaceForm(formCol, outputCol, ctx);
    else if (this.entityType === "source") this.renderSourceForm(formCol, outputCol, ctx);
    else if (this.entityType === "link") this.renderLinkForm(formCol, outputCol, ctx);
    else this.renderTopicForm(formCol, outputCol, ctx);

    grid.append(formCol, outputCol);
    this.root.appendChild(grid);
  }

  makeField(label, inputEl) {
    const wrap = document.createElement("label");
    wrap.className = "studio-field";
    const span = document.createElement("span");
    span.textContent = label;
    wrap.append(span, inputEl);
    return wrap;
  }

  renderOutputPanel(outputCol, files, lang, previewCallback = null) {
    outputCol.innerHTML = "";

    const head = document.createElement("div");
    head.className = "studio-output-head";
    const h4 = document.createElement("h4");
    h4.textContent = t(lang, "studioPrFilesTitle");
    head.appendChild(h4);

    if (previewCallback) {
      const prevBtn = document.createElement("button");
      prevBtn.type = "button";
      prevBtn.className = "step-btn step-btn-primary";
      prevBtn.textContent = t(lang, "studioPreviewBtn");
      prevBtn.addEventListener("click", previewCallback);
      head.appendChild(prevBtn);
    }
    outputCol.appendChild(head);

    for (const file of files) {
      const box = document.createElement("div");
      box.className = "studio-file-box";

      const bar = document.createElement("div");
      bar.className = "studio-file-bar";
      const pathCode = document.createElement("code");
      pathCode.textContent = file.repoPath;

      const actions = document.createElement("div");
      actions.className = "studio-file-actions";

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "tl-mini-btn";
      copyBtn.textContent = t(lang, "studioCopyBtn");
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(file.content);
          this.onToast(t(lang, "studioCopiedToast"));
        } catch {
          this.onToast("Copy failed");
        }
      });

      const dlBtn = document.createElement("button");
      dlBtn.type = "button";
      dlBtn.className = "tl-mini-btn";
      dlBtn.textContent = t(lang, "studioDownloadBtn");
      dlBtn.addEventListener("click", () => {
        const base = file.repoPath.split("/").pop();
        downloadText(
          base,
          file.content,
          base.endsWith(".md") ? "text/markdown" : "application/json"
        );
      });

      const ghLink = document.createElement("a");
      ghLink.className = "tl-mini-btn tl-mini-btn-accent";
      ghLink.style.textDecoration = "none";
      ghLink.href = buildGithubUrl(file.repoPath, file.content, Boolean(file.isExisting));
      ghLink.target = "_blank";
      ghLink.rel = "noopener noreferrer";
      ghLink.textContent = t(
        lang,
        file.isExisting ? "studioGithubEditBtn" : "studioGithubPrBtn"
      );

      actions.append(copyBtn, dlBtn, ghLink);
      bar.append(pathCode, actions);

      const pre = document.createElement("pre");
      pre.className = "studio-code-preview";
      pre.textContent = file.content;

      box.append(bar, pre);
      outputCol.appendChild(box);
    }
  }

  renderEventForm(formCol, outputCol, { lang, baseDataset, dataset, idTopic, registry }) {
    const places = registry?.places || [];
    const sources = registry?.sources || [];
    const people = registry?.people || [];

    const existingSel = document.createElement("select");
    existingSel.className = "studio-input";
    existingSel.innerHTML = `<option value="">${t(lang, "studioNewEventOpt")}</option>`;
    for (const ev of dataset.events) {
      const opt = document.createElement("option");
      opt.value = ev.id;
      opt.textContent = `${ev.year} — ${ev.title} (${ev.id})`;
      existingSel.appendChild(opt);
    }

    const idIn = document.createElement("input");
    idIn.className = "studio-input";
    idIn.placeholder = "khaybar";

    const yearIn = document.createElement("input");
    yearIn.type = "number";
    yearIn.className = "studio-input";
    yearIn.value = String(dataset.facets.maxYear || 628);

    const confSel = document.createElement("select");
    confSel.className = "studio-input";
    dataset.confidenceLevels.forEach((cl) => {
      const opt = document.createElement("option");
      opt.value = String(cl.level);
      opt.textContent = `${cl.level} — ${cl.label}`;
      confSel.appendChild(opt);
    });

    const placeSel = document.createElement("select");
    placeSel.className = "studio-input";
    for (const pl of places) {
      const opt = document.createElement("option");
      opt.value = pl.id;
      opt.textContent = `${pl.names?.[lang] || pl.names?.en} (${pl.id})`;
      placeSel.appendChild(opt);
    }

    const titleIdIn = document.createElement("input");
    titleIdIn.className = "studio-input";
    titleIdIn.placeholder = "Judul peristiwa (Bahasa Indonesia)";

    const titleEnIn = document.createElement("input");
    titleEnIn.className = "studio-input";
    titleEnIn.placeholder = "Event title (English)";

    const dateIdIn = document.createElement("input");
    dateIdIn.className = "studio-input";
    dateIdIn.placeholder = "sek. 628 M (7 H, perkiraan)";

    const dateEnIn = document.createElement("input");
    dateEnIn.className = "studio-input";
    dateEnIn.placeholder = "c. 628 CE (7 AH, approximate)";

    const sumIdIn = document.createElement("textarea");
    sumIdIn.className = "studio-textarea";
    sumIdIn.rows = 2;

    const sumEnIn = document.createElement("textarea");
    sumEnIn.className = "studio-textarea";
    sumEnIn.rows = 2;

    const longIdIn = document.createElement("textarea");
    longIdIn.className = "studio-textarea";
    longIdIn.rows = 4;

    const longEnIn = document.createElement("textarea");
    longEnIn.className = "studio-textarea";
    longEnIn.rows = 4;

    const disputedIdIn = document.createElement("input");
    disputedIdIn.className = "studio-input";

    const disputedEnIn = document.createElement("input");
    disputedEnIn.className = "studio-input";

    const peopleSel = document.createElement("select");
    peopleSel.className = "studio-input";
    peopleSel.multiple = true;
    peopleSel.size = 4;
    for (const p of people) {
      const opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = p.name;
      peopleSel.appendChild(opt);
    }

    const srcSel = document.createElement("select");
    srcSel.className = "studio-input";
    for (const s of sources) {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = `${s.kind} — ${s.title}`;
      srcSel.appendChild(opt);
    }

    const srcSecIn = document.createElement("input");
    srcSecIn.className = "studio-input";

    const srcUrlIn = document.createElement("input");
    srcUrlIn.className = "studio-input";
    srcUrlIn.placeholder = "https://... (optional)";

    const syncOutput = () => {
      const evId = slugify(idIn.value || titleEnIn.value || titleIdIn.value) || "new-event";
      const existingBase = baseDataset.eventById.get(existingSel.value);
      const isExisting = Boolean(existingBase && existingBase.id === evId);
      const baseName = isExisting && existingBase.sourceFile
        ? existingBase.sourceFile.replace(/\.json$/, "")
        : `${String(dataset.events.length + 1).padStart(2, "0")}-${evId}`;

      const selectedPeopleIds = [...peopleSel.selectedOptions].map((o) => o.value);
      const evObj = {
        id: evId,
        year: Number(yearIn.value || 0),
        placeId: placeSel.value || places[0]?.id || "mecca",
        peopleIds: selectedPeopleIds,
        confidence: Number(confSel.value || 0),
        i18n: {
          en: {
            displayDate: dateEnIn.value.trim() || `c. ${yearIn.value} CE`,
            title: titleEnIn.value.trim() || titleIdIn.value.trim() || "Untitled Event",
            summary: sumEnIn.value.trim() || sumIdIn.value.trim() || "Summary pending.",
            disputed: disputedEnIn.value.trim() || null,
            historiographyNote: existingBase?.historiographyNote || null
          },
          id: {
            displayDate: dateIdIn.value.trim() || `sek. ${yearIn.value} M`,
            title: titleIdIn.value.trim() || titleEnIn.value.trim() || "Peristiwa Baru",
            summary: sumIdIn.value.trim() || sumEnIn.value.trim() || "Ringkasan.",
            disputed: disputedIdIn.value.trim() || null,
            historiographyNote: idTopic.events?.[evId]?.historiographyNote || null
          }
        },
        sources: [
          {
            sourceId: srcSel.value || sources[0]?.id || "quran",
            section: srcSecIn.value.trim() || "Section reference (verify)",
            ...(srcUrlIn.value.trim() ? { url: srcUrlIn.value.trim() } : {})
          }
        ]
      };

      const files = [];
      const enMd = longEnIn.value.trim();
      const idMd = longIdIn.value.trim();
      if (enMd || idMd) {
        evObj.storyFiles = {};
        if (enMd) evObj.storyFiles.en = `${baseName}.en.md`;
        if (idMd) evObj.storyFiles.id = `${baseName}.id.md`;
      }

      files.push({
        repoPath: `content/topics/${dataset.id}/events/${baseName}.json`,
        content: JSON.stringify(evObj, null, 2) + "\n",
        isExisting
      });
      if (enMd) {
        files.push({
          repoPath: `content/topics/${dataset.id}/events/${baseName}.en.md`,
          content: enMd + "\n",
          isExisting: Boolean(isExisting && existingBase.longStory?.length)
        });
      }
      if (idMd) {
        files.push({
          repoPath: `content/topics/${dataset.id}/events/${baseName}.id.md`,
          content: idMd + "\n",
          isExisting: Boolean(isExisting && idTopic.events?.[evId]?.longStory?.length)
        });
      }

      this.renderOutputPanel(outputCol, files, lang, () => {
        const placeObj = places.find((p) => p.id === evObj.placeId);
        const srcObj = sources.find((s) => s.id === evObj.sources[0].sourceId);
        const peopleNames = selectedPeopleIds.map(
          (pid) => people.find((p) => p.id === pid)?.name || pid
        );
        this.onLivePreviewEvent({
          evObj,
          placeObj,
          srcObj,
          peopleNames,
          enLong: enMd ? enMd.split(/\r?\n\s*\r?\n/).filter(Boolean) : [],
          idLong: idMd ? idMd.split(/\r?\n\s*\r?\n/).filter(Boolean) : []
        });
      });
    };

    const loadEventIntoForm = (evId) => {
      const enEv = baseDataset.eventById.get(evId);
      if (!enEv) return;
      const idEv = idTopic.events?.[evId] || {};
      existingSel.value = evId;
      idIn.value = enEv.id;
      yearIn.value = String(enEv.year);
      confSel.value = String(enEv.confidence);
      if (enEv.placeId) placeSel.value = enEv.placeId;
      titleEnIn.value = enEv.title || "";
      titleIdIn.value = idEv.title || enEv.title || "";
      dateEnIn.value = enEv.displayDate || "";
      dateIdIn.value = idEv.displayDate || enEv.displayDate || "";
      sumEnIn.value = enEv.summary || "";
      sumIdIn.value = idEv.summary || enEv.summary || "";
      longEnIn.value = (enEv.longStory || []).join("\n\n");
      longIdIn.value = (idEv.longStory || []).join("\n\n");
      disputedEnIn.value = enEv.disputed || "";
      disputedIdIn.value = idEv.disputed || "";
      const pids = new Set(enEv.peopleIds || []);
      for (const opt of peopleSel.options) opt.selected = pids.has(opt.value);
      if (enEv.sources[0]?.sourceId) srcSel.value = enEv.sources[0].sourceId;
      srcSecIn.value = enEv.sources[0]?.name || "";
      srcUrlIn.value = enEv.sources[0]?.url || "";
      syncOutput();
    };

    existingSel.addEventListener("change", () => {
      if (existingSel.value) loadEventIntoForm(existingSel.value);
      else syncOutput();
    });

    const row2 = document.createElement("div");
    row2.className = "studio-row-2";
    row2.append(this.makeField("Event ID (slug)", idIn), this.makeField("Year", yearIn));
    const row3 = document.createElement("div");
    row3.className = "studio-row-2";
    row3.append(this.makeField("Place", placeSel), this.makeField("Confidence", confSel));

    formCol.append(
      this.makeField(t(lang, "studioLoadExisting"), existingSel),
      row2,
      row3,
      this.makeField("Judul (ID)", titleIdIn),
      this.makeField("Title (EN)", titleEnIn),
      this.makeField("Tanggal tampil (ID)", dateIdIn),
      this.makeField("Display date (EN)", dateEnIn),
      this.makeField("Ringkasan singkat (ID)", sumIdIn),
      this.makeField("Short summary (EN)", sumEnIn),
      this.makeField("Kisah lengkap Markdown (ID)", longIdIn),
      this.makeField("Long story Markdown (EN)", longEnIn),
      this.makeField("Alasan diperdebatkan (ID)", disputedIdIn),
      this.makeField("Disputed reason (EN)", disputedEnIn),
      this.makeField("People involved (Cmd/Ctrl+Click)", peopleSel),
      this.makeField("Source / Book", srcSel),
      this.makeField("Section / Chapter reference", srcSecIn),
      this.makeField("Source URL (optional)", srcUrlIn)
    );

    formCol.addEventListener("input", syncOutput);
    formCol.addEventListener("change", syncOutput);

    if (this.targetId && baseDataset.eventById.has(this.targetId)) {
      loadEventIntoForm(this.targetId);
    } else {
      syncOutput();
    }
  }

  renderPersonForm(formCol, outputCol, { lang, baseDataset, dataset, idTopic, registry }) {
    const people = registry?.people || [];
    const sources = registry?.sources || [];

    const existingSel = document.createElement("select");
    existingSel.className = "studio-input";
    existingSel.innerHTML = `<option value="">${t(lang, "studioNewPersonOpt")}</option>`;
    for (const [name] of dataset.facets.people) {
      const opt = document.createElement("option");
      opt.value = name;
      opt.textContent = name;
      existingSel.appendChild(opt);
    }

    const nameIn = document.createElement("input");
    nameIn.className = "studio-input";
    const idIn = document.createElement("input");
    idIn.className = "studio-input";
    const roleIdIn = document.createElement("input");
    roleIdIn.className = "studio-input";
    const roleEnIn = document.createElement("input");
    roleEnIn.className = "studio-input";
    const lifeIdIn = document.createElement("input");
    lifeIdIn.className = "studio-input";
    const lifeEnIn = document.createElement("input");
    lifeEnIn.className = "studio-input";
    const bioIdIn = document.createElement("textarea");
    bioIdIn.className = "studio-textarea";
    bioIdIn.rows = 3;
    const bioEnIn = document.createElement("textarea");
    bioEnIn.className = "studio-textarea";
    bioEnIn.rows = 3;

    const relPersonSel = document.createElement("select");
    relPersonSel.className = "studio-input";
    relPersonSel.innerHTML = `<option value="">— Optional connected person —</option>`;
    for (const p of people) {
      const opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = p.name;
      relPersonSel.appendChild(opt);
    }
    const relLabelId = document.createElement("input");
    relLabelId.className = "studio-input";
    const relLabelEn = document.createElement("input");
    relLabelEn.className = "studio-input";

    const srcSel = document.createElement("select");
    srcSel.className = "studio-input";
    for (const s of sources) {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = `${s.kind} — ${s.title}`;
      srcSel.appendChild(opt);
    }
    const srcSecIn = document.createElement("input");
    srcSecIn.className = "studio-input";

    const syncOutput = () => {
      const pid = slugify(idIn.value || nameIn.value) || "new-person";
      const isExisting = people.some((p) => p.id === pid);
      const obj = {
        id: pid,
        name: nameIn.value.trim() || "New Historical Figure",
        lifespan: {
          en: lifeEnIn.value.trim(),
          id: lifeIdIn.value.trim() || lifeEnIn.value.trim()
        },
        role: {
          en: roleEnIn.value.trim() || roleIdIn.value.trim() || "Historical Figure",
          id: roleIdIn.value.trim() || roleEnIn.value.trim() || "Tokoh Sejarah"
        },
        bio: {
          en: bioEnIn.value.trim() || bioIdIn.value.trim() || "Biography pending.",
          id: bioIdIn.value.trim() || bioEnIn.value.trim() || "Biografi."
        },
        relations: relPersonSel.value
          ? [
              {
                personId: relPersonSel.value,
                relation: {
                  en: relLabelEn.value.trim() || relLabelId.value.trim() || "Connected",
                  id: relLabelId.value.trim() || relLabelEn.value.trim() || "Terkait"
                }
              }
            ]
          : [],
        references: srcSecIn.value.trim()
          ? [{ sourceId: srcSel.value, section: srcSecIn.value.trim() }]
          : []
      };

      this.renderOutputPanel(
        outputCol,
        [{ repoPath: `content/people/${pid}.json`, content: JSON.stringify(obj, null, 2) + "\n", isExisting }],
        lang,
        () => this.onLivePreviewPerson(obj)
      );
    };

    const loadPersonIntoForm = (pName) => {
      const enProf = baseDataset.peopleProfiles?.[pName];
      const idProf = idTopic.people?.[pName] || {};
      if (!enProf) return;
      existingSel.value = pName;
      nameIn.value = pName;
      idIn.value = enProf.id || slugify(pName);
      roleEnIn.value = enProf.role || "";
      roleIdIn.value = idProf.role || enProf.role || "";
      lifeEnIn.value = enProf.lifespan || "";
      lifeIdIn.value = idProf.lifespan || enProf.lifespan || "";
      bioEnIn.value = enProf.bio || "";
      bioIdIn.value = idProf.bio || enProf.bio || "";
      const firstRel = enProf.relations?.[0];
      if (firstRel) {
        const foundRel = people.find((p) => p.name === firstRel.name);
        if (foundRel) relPersonSel.value = foundRel.id;
        relLabelEn.value = firstRel.relation || "";
        relLabelId.value = idProf.relations?.[0]?.relation || firstRel.relation || "";
      }
      const firstRef = enProf.references?.[0];
      if (firstRef?.sourceId) srcSel.value = firstRef.sourceId;
      srcSecIn.value = firstRef?.name || "";
      syncOutput();
    };

    existingSel.addEventListener("change", () => {
      if (existingSel.value) loadPersonIntoForm(existingSel.value);
      else syncOutput();
    });

    formCol.append(
      this.makeField(t(lang, "studioLoadExisting"), existingSel),
      this.makeField("Display Name", nameIn),
      this.makeField("Person ID (slug)", idIn),
      this.makeField("Peran (ID)", roleIdIn),
      this.makeField("Role (EN)", roleEnIn),
      this.makeField("Masa hidup (ID)", lifeIdIn),
      this.makeField("Lifespan (EN)", lifeEnIn),
      this.makeField("Biografi (ID)", bioIdIn),
      this.makeField("Biography (EN)", bioEnIn),
      this.makeField("Connected Person (optional)", relPersonSel),
      this.makeField("Relasi (ID)", relLabelId),
      this.makeField("Relation (EN)", relLabelEn),
      this.makeField("Reference Book / Source", srcSel),
      this.makeField("Reference section", srcSecIn)
    );

    formCol.addEventListener("input", syncOutput);
    formCol.addEventListener("change", syncOutput);

    if (this.targetId && baseDataset.peopleProfiles?.[this.targetId]) {
      loadPersonIntoForm(this.targetId);
    } else {
      syncOutput();
    }
  }

  renderPlaceForm(formCol, outputCol, { lang, registry }) {
    const places = registry?.places || [];

    const existingSel = document.createElement("select");
    existingSel.className = "studio-input";
    existingSel.innerHTML = `<option value="">${t(lang, "studioNewPlaceOpt")}</option>`;
    for (const pl of places) {
      const opt = document.createElement("option");
      opt.value = pl.id;
      opt.textContent = `${pl.names?.[lang] || pl.names?.en} (${pl.id})`;
      existingSel.appendChild(opt);
    }

    const idIn = document.createElement("input");
    idIn.className = "studio-input";
    const latIn = document.createElement("input");
    latIn.type = "number";
    latIn.step = "0.001";
    latIn.className = "studio-input";
    latIn.value = "21.42";
    const lngIn = document.createElement("input");
    lngIn.type = "number";
    lngIn.step = "0.001";
    lngIn.className = "studio-input";
    lngIn.value = "39.83";
    const nameIdIn = document.createElement("input");
    nameIdIn.className = "studio-input";
    const nameEnIn = document.createElement("input");
    nameEnIn.className = "studio-input";

    const syncOutput = () => {
      const pid = slugify(idIn.value || nameEnIn.value || nameIdIn.value) || "new-place";
      const isExisting = places.some((p) => p.id === pid);
      const obj = {
        id: pid,
        lat: Number(latIn.value || 0),
        lng: Number(lngIn.value || 0),
        names: {
          en: nameEnIn.value.trim() || nameIdIn.value.trim() || "New Place",
          id: nameIdIn.value.trim() || nameEnIn.value.trim() || "Tempat Baru"
        }
      };
      this.renderOutputPanel(
        outputCol,
        [{ repoPath: `content/places/${pid}.json`, content: JSON.stringify(obj, null, 2) + "\n", isExisting }],
        lang
      );
    };

    const loadPlace = (pid) => {
      const pl = places.find((p) => p.id === pid);
      if (!pl) return;
      existingSel.value = pid;
      idIn.value = pl.id;
      latIn.value = String(pl.lat);
      lngIn.value = String(pl.lng);
      nameEnIn.value = pl.names?.en || "";
      nameIdIn.value = pl.names?.id || "";
      syncOutput();
    };

    existingSel.addEventListener("change", () => {
      if (existingSel.value) loadPlace(existingSel.value);
      else syncOutput();
    });

    formCol.append(
      this.makeField(t(lang, "studioLoadExisting"), existingSel),
      this.makeField("Place ID (slug)", idIn),
      this.makeField("Latitude", latIn),
      this.makeField("Longitude", lngIn),
      this.makeField("Nama tempat (ID)", nameIdIn),
      this.makeField("Place name (EN)", nameEnIn)
    );
    formCol.addEventListener("input", syncOutput);

    if (this.targetId && places.some((p) => p.id === this.targetId)) {
      loadPlace(this.targetId);
    } else {
      syncOutput();
    }
  }

  renderSourceForm(formCol, outputCol, { lang, registry }) {
    const sources = registry?.sources || [];

    const existingSel = document.createElement("select");
    existingSel.className = "studio-input";
    existingSel.innerHTML = `<option value="">${t(lang, "studioNewSourceOpt")}</option>`;
    for (const s of sources) {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = `${s.kind} — ${s.title} (${s.id})`;
      existingSel.appendChild(opt);
    }

    const idIn = document.createElement("input");
    idIn.className = "studio-input";
    const kindIn = document.createElement("input");
    kindIn.className = "studio-input";
    kindIn.value = "Early biography";
    const titleIn = document.createElement("input");
    titleIn.className = "studio-input";
    const pubIn = document.createElement("input");
    pubIn.className = "studio-input";
    const cenIn = document.createElement("input");
    cenIn.className = "studio-input";
    const urlIn = document.createElement("input");
    urlIn.className = "studio-input";

    const syncOutput = () => {
      const sid = slugify(idIn.value || titleIn.value) || "new-source";
      const isExisting = sources.some((s) => s.id === sid);
      const obj = {
        id: sid,
        kind: kindIn.value.trim() || "Book",
        title: titleIn.value.trim() || "New Book / Source",
        publisher: pubIn.value.trim() || null,
        century: cenIn.value.trim() || null,
        url: urlIn.value.trim() || null
      };
      this.renderOutputPanel(
        outputCol,
        [{ repoPath: `content/sources/${sid}.json`, content: JSON.stringify(obj, null, 2) + "\n", isExisting }],
        lang
      );
    };

    const loadSource = (sid) => {
      const s = sources.find((x) => x.id === sid);
      if (!s) return;
      existingSel.value = sid;
      idIn.value = s.id;
      kindIn.value = s.kind || "";
      titleIn.value = s.title || "";
      pubIn.value = s.publisher || "";
      cenIn.value = s.century || "";
      urlIn.value = s.url || "";
      syncOutput();
    };

    existingSel.addEventListener("change", () => {
      if (existingSel.value) loadSource(existingSel.value);
      else syncOutput();
    });

    formCol.append(
      this.makeField(t(lang, "studioLoadExisting"), existingSel),
      this.makeField("Source ID (slug)", idIn),
      this.makeField("Kind", kindIn),
      this.makeField("Work / Book Title", titleIn),
      this.makeField("Publisher / Edition", pubIn),
      this.makeField("Century / Era", cenIn),
      this.makeField("Reference URL (optional)", urlIn)
    );
    formCol.addEventListener("input", syncOutput);

    if (this.targetId && sources.some((s) => s.id === this.targetId)) {
      loadSource(this.targetId);
    } else {
      syncOutput();
    }
  }

  renderLinkForm(formCol, outputCol, { lang, baseDataset, dataset, idTopic, registry }) {
    const sources = registry?.sources || [];

    const existingSel = document.createElement("select");
    existingSel.className = "studio-input";
    existingSel.innerHTML = `<option value="">${t(lang, "studioNewLinkOpt")}</option>`;
    for (const l of dataset.explicitLinks) {
      const key = `${l.from}->${l.to}`;
      const opt = document.createElement("option");
      opt.value = key;
      opt.textContent = `${l.from} → ${l.to} (${l.label})`;
      existingSel.appendChild(opt);
    }

    const fromSel = document.createElement("select");
    fromSel.className = "studio-input";
    const toSel = document.createElement("select");
    toSel.className = "studio-input";
    for (const ev of dataset.events) {
      const txt = `${ev.year} — ${ev.title} (${ev.id})`;
      fromSel.append(Object.assign(document.createElement("option"), { value: ev.id, textContent: txt }));
      toSel.append(Object.assign(document.createElement("option"), { value: ev.id, textContent: txt }));
    }

    const labelIdIn = document.createElement("input");
    labelIdIn.className = "studio-input";
    const labelEnIn = document.createElement("input");
    labelEnIn.className = "studio-input";
    const noteIdIn = document.createElement("textarea");
    noteIdIn.className = "studio-textarea";
    noteIdIn.rows = 2;
    const noteEnIn = document.createElement("textarea");
    noteEnIn.className = "studio-textarea";
    noteEnIn.rows = 2;

    const srcSel = document.createElement("select");
    srcSel.className = "studio-input";
    for (const s of sources) {
      srcSel.append(Object.assign(document.createElement("option"), { value: s.id, textContent: `${s.kind} — ${s.title}` }));
    }
    const srcSecIn = document.createElement("input");
    srcSecIn.className = "studio-input";

    const syncOutput = () => {
      const updatedLink = {
        from: fromSel.value,
        to: toSel.value,
        type: "cause",
        label: {
          en: labelEnIn.value.trim() || labelIdIn.value.trim() || "led to",
          id: labelIdIn.value.trim() || labelEnIn.value.trim() || "memicu"
        },
        note: {
          en: noteEnIn.value.trim() || noteIdIn.value.trim() || "",
          id: noteIdIn.value.trim() || noteEnIn.value.trim() || ""
        },
        sources: srcSecIn.value.trim()
          ? [{ sourceId: srcSel.value, section: srcSecIn.value.trim() }]
          : []
      };

      // Build full links.json array with the edited/added entry merged cleanly
      const all = baseDataset.explicitLinks
        .filter((l) => `${l.from}->${l.to}` !== `${updatedLink.from}->${updatedLink.to}`)
        .map((l) => {
          const k = `${l.from}->${l.to}`;
          const idL = idTopic.links?.[k];
          return {
            from: l.from,
            to: l.to,
            type: l.type,
            label: { en: l.label, id: (typeof idL === "object" ? idL?.label : idL) || l.label },
            note: l.note ? { en: l.note, id: (typeof idL === "object" ? idL?.note : null) || l.note } : null,
            sources: (l.sources || []).map((s) => ({ sourceId: s.sourceId || "quran", section: s.name }))
          };
        });
      all.push(updatedLink);

      this.renderOutputPanel(
        outputCol,
        [{ repoPath: `content/topics/${dataset.id}/links.json`, content: JSON.stringify(all, null, 2) + "\n", isExisting: true }],
        lang
      );
    };

    const loadLink = (key) => {
      const enL = baseDataset.explicitLinks.find((l) => `${l.from}->${l.to}` === key);
      if (!enL) return;
      const idL = idTopic.links?.[key];
      existingSel.value = key;
      fromSel.value = enL.from;
      toSel.value = enL.to;
      labelEnIn.value = enL.label || "";
      labelIdIn.value = (typeof idL === "object" ? idL?.label : idL) || enL.label || "";
      noteEnIn.value = enL.note || "";
      noteIdIn.value = (typeof idL === "object" ? idL?.note : null) || enL.note || "";
      if (enL.sources?.[0]?.sourceId) srcSel.value = enL.sources[0].sourceId;
      srcSecIn.value = enL.sources?.[0]?.name || "";
      syncOutput();
    };

    existingSel.addEventListener("change", () => {
      if (existingSel.value) loadLink(existingSel.value);
      else syncOutput();
    });

    formCol.append(
      this.makeField(t(lang, "studioLoadExisting"), existingSel),
      this.makeField("From Event", fromSel),
      this.makeField("To Event", toSel),
      this.makeField("Label sebab (ID)", labelIdIn),
      this.makeField("Cause label (EN)", labelEnIn),
      this.makeField("Penjelasan (ID)", noteIdIn),
      this.makeField("Explanation (EN)", noteEnIn),
      this.makeField("Source / Book", srcSel),
      this.makeField("Section reference", srcSecIn)
    );
    formCol.addEventListener("input", syncOutput);
    formCol.addEventListener("change", syncOutput);

    if (this.targetId) loadLink(this.targetId);
    else syncOutput();
  }

  renderTopicForm(formCol, outputCol, { lang, baseDataset, idTopic }) {
    const titleIdIn = document.createElement("input");
    titleIdIn.className = "studio-input";
    titleIdIn.value = idTopic.title || baseDataset.title;

    const titleEnIn = document.createElement("input");
    titleEnIn.className = "studio-input";
    titleEnIn.value = baseDataset.title;

    const subIdIn = document.createElement("input");
    subIdIn.className = "studio-input";
    subIdIn.value = idTopic.subtitle || baseDataset.subtitle;

    const subEnIn = document.createElement("input");
    subEnIn.className = "studio-input";
    subEnIn.value = baseDataset.subtitle;

    const discIdIn = document.createElement("textarea");
    discIdIn.className = "studio-textarea";
    discIdIn.rows = 3;
    discIdIn.value = idTopic.disclaimer || baseDataset.disclaimer;

    const discEnIn = document.createElement("textarea");
    discEnIn.className = "studio-textarea";
    discEnIn.rows = 3;
    discEnIn.value = baseDataset.disclaimer;

    const syncOutput = () => {
      const obj = {
        id: baseDataset.id,
        title: { en: titleEnIn.value.trim(), id: titleIdIn.value.trim() },
        subtitle: { en: subEnIn.value.trim(), id: subIdIn.value.trim() },
        category: { en: baseDataset.category, id: idTopic.category || baseDataset.category },
        eraLabel: { en: baseDataset.eraLabel, id: idTopic.eraLabel || baseDataset.eraLabel },
        dateNote: { en: baseDataset.dateNote, id: idTopic.dateNote || baseDataset.dateNote },
        disclaimer: { en: discEnIn.value.trim(), id: discIdIn.value.trim() },
        defaultView: baseDataset.defaultView
      };
      this.renderOutputPanel(
        outputCol,
        [{ repoPath: `content/topics/${baseDataset.id}/topic.json`, content: JSON.stringify(obj, null, 2) + "\n", isExisting: true }],
        lang,
        () => this.onLivePreviewTopic(obj)
      );
    };

    formCol.append(
      this.makeField("Judul Topik (ID)", titleIdIn),
      this.makeField("Topic Title (EN)", titleEnIn),
      this.makeField("Subjudul (ID)", subIdIn),
      this.makeField("Subtitle (EN)", subEnIn),
      this.makeField("Disclaimer Editorial (ID)", discIdIn),
      this.makeField("Editorial Disclaimer (EN)", discEnIn)
    );
    formCol.addEventListener("input", syncOutput);
    syncOutput();
  }
}
