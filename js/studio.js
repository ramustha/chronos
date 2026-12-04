import { t } from "./i18n.js";

const GITHUB_REPO = "ramustha/chronos";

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

function buildGithubNewFileUrl(repoPath, content) {
  const params = new URLSearchParams({
    filename: repoPath,
    value: content
  });
  return `https://github.com/${GITHUB_REPO}/new/main?${params.toString()}`;
}

export class StudioController {
  constructor(rootEl, { getContext, onLivePreviewEvent, onLivePreviewPerson, onToast }) {
    this.root = rootEl;
    this.getContext = getContext;
    this.onLivePreviewEvent = onLivePreviewEvent;
    this.onLivePreviewPerson = onLivePreviewPerson;
    this.onToast = onToast;
    this.entityType = "event"; // "event" | "person" | "place" | "source"
    this.generatedFiles = [];
  }

  render() {
    const { lang, dataset, registry } = this.getContext();
    if (!dataset) return;

    this.root.innerHTML = "";
    this.generatedFiles = [];

    const tabs = document.createElement("div");
    tabs.className = "studio-tabs";
    const defs = [
      ["event", t(lang, "studioTabEvent")],
      ["person", t(lang, "studioTabPerson")],
      ["place", t(lang, "studioTabPlace")],
      ["source", t(lang, "studioTabSource")]
    ];
    for (const [id, label] of defs) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `mode-tab ${this.entityType === id ? "is-active" : ""}`;
      btn.textContent = label;
      btn.addEventListener("click", () => {
        this.entityType = id;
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

    if (this.entityType === "event") {
      this.renderEventForm(formCol, outputCol, lang, dataset, registry);
    } else if (this.entityType === "person") {
      this.renderPersonForm(formCol, outputCol, lang, dataset, registry);
    } else if (this.entityType === "place") {
      this.renderPlaceForm(formCol, outputCol, lang);
    } else {
      this.renderSourceForm(formCol, outputCol, lang);
    }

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
      ghLink.href = buildGithubNewFileUrl(file.repoPath, file.content);
      ghLink.target = "_blank";
      ghLink.rel = "noopener noreferrer";
      ghLink.textContent = t(lang, "studioGithubPrBtn");

      actions.append(copyBtn, dlBtn, ghLink);
      bar.append(pathCode, actions);

      const pre = document.createElement("pre");
      pre.className = "studio-code-preview";
      pre.textContent = file.content;

      box.append(bar, pre);
      outputCol.appendChild(box);
    }
  }

  renderEventForm(formCol, outputCol, lang, dataset, registry) {
    const places = registry?.places || [];
    const sources = registry?.sources || [];
    const people = registry?.people || [];

    // Existing event loader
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
    sumIdIn.placeholder = "Ringkasan 1-2 kalimat untuk linimasa...";

    const sumEnIn = document.createElement("textarea");
    sumEnIn.className = "studio-textarea";
    sumEnIn.rows = 2;
    sumEnIn.placeholder = "Short 1-2 sentence summary for timeline...";

    const longIdIn = document.createElement("textarea");
    longIdIn.className = "studio-textarea";
    longIdIn.rows = 4;
    longIdIn.placeholder = "Kisah panjang multi-paragraf (pisahkan paragraf dengan baris kosong)...";

    const longEnIn = document.createElement("textarea");
    longEnIn.className = "studio-textarea";
    longEnIn.rows = 4;
    longEnIn.placeholder = "Long multi-paragraph narrative (separate paragraphs with blank lines)...";

    const disputedIdIn = document.createElement("input");
    disputedIdIn.className = "studio-input";
    disputedIdIn.placeholder = "Alasan diperdebatkan (wajib jika level 2)";

    const disputedEnIn = document.createElement("input");
    disputedEnIn.className = "studio-input";
    disputedEnIn.placeholder = "Disputed reason (required if confidence = 2)";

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
    srcSecIn.placeholder = "Book / section reference (verify)";

    const srcUrlIn = document.createElement("input");
    srcUrlIn.className = "studio-input";
    srcUrlIn.placeholder = "https://... (optional)";

    const syncOutput = () => {
      const evId = slugify(idIn.value || titleEnIn.value || titleIdIn.value) || "new-event";
      const selectedPeopleIds = [...peopleSel.selectedOptions].map((o) => o.value);
      const numPrefix = String(dataset.events.length + 1).padStart(2, "0");
      const baseName = `${numPrefix}-${evId}`;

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
            historiographyNote: null
          },
          id: {
            displayDate: dateIdIn.value.trim() || `sek. ${yearIn.value} M`,
            title: titleIdIn.value.trim() || titleEnIn.value.trim() || "Peristiwa Baru",
            summary: sumIdIn.value.trim() || sumEnIn.value.trim() || "Ringkasan.",
            disputed: disputedIdIn.value.trim() || null,
            historiographyNote: null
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
        content: JSON.stringify(evObj, null, 2) + "\n"
      });
      if (enMd) {
        files.push({
          repoPath: `content/topics/${dataset.id}/events/${baseName}.en.md`,
          content: enMd + "\n"
        });
      }
      if (idMd) {
        files.push({
          repoPath: `content/topics/${dataset.id}/events/${baseName}.id.md`,
          content: idMd + "\n"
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

    existingSel.addEventListener("change", () => {
      const ev = dataset.eventById.get(existingSel.value);
      if (!ev) return;
      idIn.value = ev.id;
      yearIn.value = String(ev.year);
      confSel.value = String(ev.confidence);
      if (ev.placeId) placeSel.value = ev.placeId;
      titleIdIn.value = lang === "id" ? ev.title : "";
      titleEnIn.value = lang === "en" ? ev.title : ev.title;
      dateIdIn.value = ev.displayDate;
      dateEnIn.value = ev.displayDate;
      sumIdIn.value = ev.summary;
      sumEnIn.value = ev.summary;
      longIdIn.value = (ev.longStory || []).join("\n\n");
      longEnIn.value = (ev.longStory || []).join("\n\n");
      disputedIdIn.value = ev.disputed || "";
      disputedEnIn.value = ev.disputed || "";
      const pids = new Set(ev.peopleIds || []);
      for (const opt of peopleSel.options) opt.selected = pids.has(opt.value);
      if (ev.sources[0]?.sourceId) srcSel.value = ev.sources[0].sourceId;
      srcSecIn.value = ev.sources[0]?.name || "";
      srcUrlIn.value = ev.sources[0]?.url || "";
      syncOutput();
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
      this.makeField("Alasan diperdebatkan (ID, opsional)", disputedIdIn),
      this.makeField("Disputed note (EN, optional)", disputedEnIn),
      this.makeField("People involved (Cmd/Ctrl+Click)", peopleSel),
      this.makeField("Source / Book", srcSel),
      this.makeField("Section / Chapter reference", srcSecIn),
      this.makeField("Source URL (optional)", srcUrlIn)
    );

    formCol.addEventListener("input", syncOutput);
    formCol.addEventListener("change", syncOutput);
    syncOutput();
  }

  renderPersonForm(formCol, outputCol, lang, dataset, registry) {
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
    nameIn.placeholder = "Abu Ubaydah ibn al-Jarrah";

    const idIn = document.createElement("input");
    idIn.className = "studio-input";
    idIn.placeholder = "abu-ubaydah-ibn-al-jarrah";

    const roleIdIn = document.createElement("input");
    roleIdIn.className = "studio-input";
    roleIdIn.placeholder = "Sahabat Utama & Panglima";

    const roleEnIn = document.createElement("input");
    roleEnIn.className = "studio-input";
    roleEnIn.placeholder = "Senior Companion & Commander";

    const lifeIn = document.createElement("input");
    lifeIn.className = "studio-input";
    lifeIn.placeholder = "c. 583–639 CE";

    const bioIdIn = document.createElement("textarea");
    bioIdIn.className = "studio-textarea";
    bioIdIn.rows = 3;
    bioIdIn.placeholder = "Biografi singkat (Bahasa Indonesia)...";

    const bioEnIn = document.createElement("textarea");
    bioEnIn.className = "studio-textarea";
    bioEnIn.rows = 3;
    bioEnIn.placeholder = "Dedicated biography (English)...";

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
    relLabelId.placeholder = "Sahabat dekat";

    const relLabelEn = document.createElement("input");
    relLabelEn.className = "studio-input";
    relLabelEn.placeholder = "Close companion";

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
    srcSecIn.placeholder = "Biographical section (verify)";

    const syncOutput = () => {
      const pid = slugify(idIn.value || nameIn.value) || "new-person";
      const obj = {
        id: pid,
        name: nameIn.value.trim() || "New Historical Figure",
        lifespan: {
          en: lifeIn.value.trim(),
          id: lifeIn.value.trim()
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

      const files = [
        {
          repoPath: `content/people/${pid}.json`,
          content: JSON.stringify(obj, null, 2) + "\n"
        }
      ];

      this.renderOutputPanel(outputCol, files, lang, () => {
        this.onLivePreviewPerson(obj);
      });
    };

    existingSel.addEventListener("change", () => {
      const pName = existingSel.value;
      const prof = dataset.peopleProfiles?.[pName];
      if (!pName || !prof) return;
      nameIn.value = pName;
      idIn.value = prof.id || slugify(pName);
      roleIdIn.value = prof.role || "";
      roleEnIn.value = prof.role || "";
      lifeIn.value = prof.lifespan || "";
      bioIdIn.value = prof.bio || "";
      bioEnIn.value = prof.bio || "";
      syncOutput();
    });

    formCol.append(
      this.makeField(t(lang, "studioLoadExisting"), existingSel),
      this.makeField("Display Name", nameIn),
      this.makeField("Person ID (slug)", idIn),
      this.makeField("Peran (ID)", roleIdIn),
      this.makeField("Role (EN)", roleEnIn),
      this.makeField("Lifespan / Era", lifeIn),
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
    syncOutput();
  }

  renderPlaceForm(formCol, outputCol, lang) {
    const idIn = document.createElement("input");
    idIn.className = "studio-input";
    idIn.placeholder = "khaybar";

    const latIn = document.createElement("input");
    latIn.type = "number";
    latIn.step = "0.001";
    latIn.className = "studio-input";
    latIn.value = "25.699";

    const lngIn = document.createElement("input");
    lngIn.type = "number";
    lngIn.step = "0.001";
    lngIn.className = "studio-input";
    lngIn.value = "39.293";

    const nameIdIn = document.createElement("input");
    nameIdIn.className = "studio-input";
    nameIdIn.placeholder = "Khaibar";

    const nameEnIn = document.createElement("input");
    nameEnIn.className = "studio-input";
    nameEnIn.placeholder = "Khaybar";

    const syncOutput = () => {
      const pid = slugify(idIn.value || nameEnIn.value || nameIdIn.value) || "new-place";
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
        [{ repoPath: `content/places/${pid}.json`, content: JSON.stringify(obj, null, 2) + "\n" }],
        lang
      );
    };

    formCol.append(
      this.makeField("Place ID (slug)", idIn),
      this.makeField("Latitude", latIn),
      this.makeField("Longitude", lngIn),
      this.makeField("Nama tempat (ID)", nameIdIn),
      this.makeField("Place name (EN)", nameEnIn)
    );
    formCol.addEventListener("input", syncOutput);
    syncOutput();
  }

  renderSourceForm(formCol, outputCol, lang) {
    const idIn = document.createElement("input");
    idIn.className = "studio-input";
    idIn.placeholder = "al-waqidi-maghazi";

    const kindIn = document.createElement("input");
    kindIn.className = "studio-input";
    kindIn.value = "Early biography";

    const titleIn = document.createElement("input");
    titleIn.className = "studio-input";
    titleIn.placeholder = "al-Waqidi, Kitab al-Maghazi";

    const pubIn = document.createElement("input");
    pubIn.className = "studio-input";
    pubIn.placeholder = "Publisher / edition";

    const cenIn = document.createElement("input");
    cenIn.className = "studio-input";
    cenIn.placeholder = "8th–9th c. CE";

    const urlIn = document.createElement("input");
    urlIn.className = "studio-input";
    urlIn.placeholder = "https://... (optional)";

    const syncOutput = () => {
      const sid = slugify(idIn.value || titleIn.value) || "new-source";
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
        [{ repoPath: `content/sources/${sid}.json`, content: JSON.stringify(obj, null, 2) + "\n" }],
        lang
      );
    };

    formCol.append(
      this.makeField("Source ID (slug)", idIn),
      this.makeField("Kind (Qur'an, Hadith, Early biography, Academic, Archive...)", kindIn),
      this.makeField("Work / Book Title", titleIn),
      this.makeField("Publisher / Edition", pubIn),
      this.makeField("Century / Era", cenIn),
      this.makeField("Reference URL (optional)", urlIn)
    );
    formCol.addEventListener("input", syncOutput);
    syncOutput();
  }
}
