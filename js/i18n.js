export const SUPPORTED_LANGS = ["en", "id"];

export const UI_STRINGS = {
  en: {
    loading: "Loading interactive map…",
    tabStory: "Story & Map",
    tabTimeline: "Timeline & Causes",
    tabPeople: "People (Who)",
    btnGuide: "Guide",
    editItemTooltip: "Edit source on GitHub ↗",
    editStoryTooltip: "Edit narrative text on GitHub ↗",
    btnClose: "Close",
    guideTitle: "How to Study with Chronos",
    guideSubtitle: "A quick guide to reading history step-by-step on the map, timeline, and people views.",
    guideStep1Title: "1. Read & Follow Automatically (Story & Map)",
    guideStep1Body: "Scroll down the left reading column through numbered chapters, or use the playback icons (⏮ ▶ ⏭) and arrow keys (← →). The 2D map on the right automatically pans to each location and highlights the route.",
    guideStep2Title: "2. Click Cities with Multiple Events",
    guideStep2Body: "When several events happened in the same city (like Mecca or Medina), the map shows one clean badge with the count. Click the city to open a chronological popup list and pick the exact event you want.",
    guideStep3Title: "3. Filter by Source Confidence",
    guideStep3Body: "By default, the app starts on Well-attested events so you see the strongest historical core first. Click All, Traditional account, or Contested pills anytime to expand the full story. Every card includes expandable Sources and disputed notes.",
    guideStep4Title: "4. See Cause & Effect (Timeline & Causes)",
    guideStep4Body: "Open Timeline & Causes to view the big picture by chapter and inspect key cause→effect chains. Click any event card or chain link to jump straight back to it on the map.",
    guideStep5Title: "5. Read One Person's Whole Story (People / Who)",
    guideStep5Body: "Open People (Who), choose any historical figure on the left, and read their complete chronological story from first appearance to last on the right—or click Trace on Map to watch their entire geographic journey.",
    guideCustomHeading: "Use Your Own Topic (Topic-Agnostic)",
    guideCustomBody: "Chronos works for any historical person, era, or subject. Content updates and new stories are authored via AI agent using AGENTS.md & .agents/skills/chronos-content/SKILL.md and Pull Requests—or click any pencil icon (✎) to inspect/edit its source file on GitHub, or load a custom .json file below.",
    replayTourBtn: "Start Interactive Tour ▶",
    tourResumeBtn: "Resume Guide ({current}/{total}) ▶",
    tourSkip: "Skip",
    tourPrev: "Back",
    tourNext: "Next →",
    tourDone: "Start Exploring",
    tour1Title: "Choose Any Historical Topic",
    tour1Body: "Switch between built-in timelines—like the Life of Prophet Muhammad ﷺ, Travels of Ibn Battuta, or Space Exploration—or load any custom topic JSON.",
    tour2Title: "3 Ways to Study History",
    tour2Body: "Use Story & Map for guided split-screen reading, Timeline & Causes for a compact overview with cause→effect links, and People (Who) for connected biographies.",
    tour3Title: "Filter by Source Confidence",
    tour3Body: "Chronos starts on Well-attested events (●) as the historical core. Click All, Traditional account (◆), or Contested (▲) anytime to expand the full story.",
    tour4Title: "Scroll to Read & Open Full Detail",
    tour4Body: "Scroll down through chapters and the map follows automatically. Click Read full detail → on any card to open long multi-paragraph history and complete book references.",
    tour5Title: "Hands-Free Auto-Play",
    tour5Body: "Use Previous, Play/Pause, and Next icons—or your keyboard arrows (← →) and Spacebar—to step through history automatically.",
    tour6Title: "Interactive 2D Map & City Picker",
    tour6Body: "The map zooms in to frame each step (1 → 2) with all routes visible. Click any city with a count badge (like Mecca or Medina) to pick events from a chronological popup.",
    tour7Title: "Quick Map Icon Controls",
    tour7Body: "Toggle all routes vs. focused route, switch between detailed map tiles and offline Atlas view, or fit the entire journey back into view.",
    tour8Title: "GitHub Source Links & AI Authoring",
    tour8Body: "Click any pencil icon (✎) on a topic, event, narrative, biography, place, or book to open its source file on GitHub. To add new topics or update data, use the AI agent workflow in AGENTS.md.",
    searchPlaceholder: "Search events, places, people, sources… (/)",
    searchAria: "Search events",
    peopleSearchPlaceholder: "Filter people by name…",
    allConfidence: "All",
    chapterPrefix: "Chapter",
    clear: "Clear",
    whoViewBanner: "Focused on {person} ({count} {noun})",
    eventSingular: "event",
    eventPlural: "events",
    placeSingular: "place",
    placePlural: "places",
    lineTimeline: "Current path",
    lineCause: "Cause link",
    lineRelated: "Related",
    fullRouteOn: "Full route",
    fullRouteOff: "Focused route",
    btnLoadJson: "Load custom JSON",
    btnTemplate: "Download template JSON",
    btnReset: "Fit map",
    btnAtlas: "Atlas",
    btnSatellite: "Map tiles",
    btnLight: "Light",
    btnDark: "Dark",
    btnPlay: "Play",
    btnPause: "Pause",
    btnPrev: "Previous event",
    btnNext: "Next event",
    contestedHeading: "Contested / Disputed",
    historiographyPrefix: "Historiographical note:",
    readMoreToggle: "Read full story",
    sourcesToggle: "Sources & Books ({count})",
    openSourceLabel: "Open ↗",
    sourceNeedsVerify: "verify page",
    bioHeading: "Biography",
    bioRelationsHeading: "Connected people:",
    bioReferencesHeading: "Biographical references & books",
    bioChronologyHeading: "Chronological appearances",
    bioFallbackText: "Appears across {count} recorded {eventNoun} in this topic ({span}). Select any event below to read the full historical context and primary sources.",
    openBioTooltip: "Open biography popup",
    openFullProfileBtn: "Full Biography Page ↗",
    extBioLinkLabel: "Read more biography on Wikipedia ↗",
    extBioNote: "External reference search",
    readDetailBtn: "Read full detail →",
    backBtn: "← Back",
    backToPeopleBtn: "← All people",
    openProfileBtn: "Open biography →",
    detailPeopleHeading: "People involved",
    detailSourcesHeading: "Sources & Book References",
    detailCausesHeading: "Cause & Effect Connections",
    detailPrevEvent: "← Previous event",
    detailNextEvent: "Next event →",
    tlJumpMap: "Map",
    tlReadDetail: "Detail",
    tlDetailsToggle: "Story & sources",
    noMatchTitle: "No events match your search or filter",
    noMatchSummary: "Try clearing the search query or selecting All confidence levels.",
    timelineSequenceTooltip: "Next step in timeline",
    timelineBoardTitle: "Chronological Overview & Cause Chains",
    timelineBoardSubtitle: "See how eras unfold and how pivotal events triggered later turning points.",
    keyCausesTitle: "Key Cause & Effect Links",
    peopleBoardTitle: "Historical Figures — Story by Person",
    peopleBoardSubtitle: "Pick any person on the left to read their complete chronological journey from start to finish.",
    personSpanLabel: "{span} · {count} {eventNoun} across {places} {placeNoun}",
    personCoAppears: "Appears alongside:",
    studyOnMapBtn: "Trace on Map →",
    viewOnMapBtn: "View on Map →",
    subtabPeopleList: "People List",
    subtabFamilyTree: "Family Tree",
    openFamilyTreeBtn: "Family Tree ↗",
    ftLegendParent: "Parent / Lineage",
    ftLegendSpouse: "Marriage",
    ftLegendKin: "Foster / Kin",
    ftHint: "Hover any figure to highlight direct family connections. Click any card to read their biography and sources.",
    ftSourcesHeading: "Genealogy & Family Sources",
    ftEditTooltip: "Edit family tree on GitHub ↗",
    stepStatus: "Step {current} of {total}",
    eventsAtPlace: "{count} events here",
    toastLoadedCustom: "Loaded \"{title}\" ({count} events)",
    toastInvalidJson: "Invalid JSON dataset: {error}",
    toastTemplateDownloaded: "Downloaded starter topic-template.json",
    customPrefix: "Custom:"
  },
  id: {
    loading: "Memuat peta interaktif…",
    tabStory: "Cerita & Peta",
    tabTimeline: "Linimasa & Sebab",
    tabPeople: "Tokoh (Siapa)",
    btnGuide: "Panduan",
    editItemTooltip: "Ubah sumber di GitHub ↗",
    editStoryTooltip: "Ubah naskah kisah di GitHub ↗",
    btnClose: "Tutup",
    guideTitle: "Cara Menggunakan Chronos",
    guideSubtitle: "Panduan singkat belajar sejarah langkah demi langkah lewat peta, linimasa, dan kisah tokoh.",
    guideStep1Title: "1. Baca & Ikuti Peta Secara Otomatis (Cerita & Peta)",
    guideStep1Body: "Gulir kolom bacaan di sebelah kiri mengikuti urutan bab, atau gunakan tombol ikon pemutar (⏮ ▶ ⏭) serta tombol panah (← →). Peta 2D di kanan otomatis bergerak ke lokasi peristiwa dan menyorot rutenya.",
    guideStep2Title: "2. Klik Kota dengan Banyak Peristiwa",
    guideStep2Body: "Jika beberapa peristiwa terjadi di kota yang sama (seperti Makkah atau Madinah), peta menampilkannya sebagai satu penanda rapi beserta jumlahnya. Klik kota tersebut untuk membuka daftar kronologis dan memilih peristiwa yang ingin dibaca.",
    guideStep3Title: "3. Pilih Tingkat Keyakinan Sumber",
    guideStep3Body: "Secara bawaan, aplikasi menampilkan peristiwa Terkonfirmasi kuat terlebih dahulu sebagai inti sejarah. Klik tombol Semua, Riwayat tradisional, atau Diperdebatkan kapan saja untuk melihat cerita lengkap. Setiap kartu menyertakan daftar Sumber dan catatan perdebatan.",
    guideStep4Title: "4. Pahami Sebab & Akibat (Linimasa & Sebab)",
    guideStep4Body: "Buka tab Linimasa & Sebab untuk melihat gambaran besar per bab serta rantai sebab→akibat utama. Klik kartu peristiwa mana saja untuk langsung melompat ke lokasinya di peta.",
    guideStep5Title: "5. Baca Kisah Utuh Satu Tokoh (Tokoh / Siapa)",
    guideStep5Body: "Buka tab Tokoh (Siapa), pilih tokoh di sebelah kiri, lalu baca alur ceritanya secara utuh dan kronologis dari awal hingga akhir di sebelah kanan—atau klik Lacak di Peta untuk melihat seluruh perjalanan geografisnya.",
    guideCustomHeading: "Gunakan Topik Anda Sendiri",
    guideCustomBody: "Chronos bisa dipakai untuk tokoh, zaman, atau topik sejarah apa pun. Penambahan topik baru dan pembaruan konten dilakukan lewat agen AI menggunakan AGENTS.md & .agents/skills/chronos-content/SKILL.md serta Pull Request—atau klik ikon pensil (✎) pada item mana saja untuk melihat/mengubah file sumbernya di GitHub.",
    replayTourBtn: "Mulai Tur Interaktif ▶",
    tourResumeBtn: "Lanjutkan Panduan ({current}/{total}) ▶",
    tourSkip: "Lewati",
    tourPrev: "Kembali",
    tourNext: "Lanjut →",
    tourDone: "Mulai Belajar",
    tour1Title: "Pilih Topik Sejarah Apa Saja",
    tour1Body: "Berpindah antar topik bawaan—seperti Kehidupan Nabi Muhammad ﷺ, Perjalanan Ibnu Batutah, atau Eksplorasi Antariksa—atau muat file JSON topik Anda sendiri.",
    tour2Title: "3 Mode Belajar Sejarah",
    tour2Body: "Gunakan Cerita & Peta untuk membaca sambil mengikuti peta, Linimasa & Sebab untuk ringkasan padat & sebab-akibat, serta Tokoh untuk membaca profil biografi lengkap.",
    tour3Title: "Filter Tingkat Keyakinan Sumber",
    tour3Body: "Secara bawaan Chronos menampilkan peristiwa Terkonfirmasi kuat (●). Klik Semua, Riwayat tradisional (◆), atau Diperdebatkan (▲) kapan saja untuk melihat cerita lengkap.",
    tour4Title: "Gulir Cerita & Baca Detail Lengkap",
    tour4Body: "Gulir kolom bacaan per bab dan peta akan mengikuti otomatis. Klik Baca detail lengkap → pada kartu mana saja untuk membaca kisah panjang & daftar buku rujukan.",
    tour5Title: "Pemutar Otomatis & Pintasan Keyboard",
    tour5Body: "Gunakan tombol ikon Sebelumnya, Putar/Jeda, dan Berikutnya—atau tombol panah (← →) dan Spasi—untuk menelusuri linimasa secara otomatis.",
    tour6Title: "Peta 2D Interaktif & Pemilih Kota",
    tour6Body: "Peta otomatis memperbesar area antar dua lokasi (1 → 2) sambil menampilkan seluruh rute. Klik kota berpenanda angka (seperti Makkah/Madinah) untuk memilih peristiwa dari daftar popup.",
    tour7Title: "Kontrol Ikon Peta",
    tour7Body: "Ubah tampilan semua rute / rute fokus, beralih antara peta detail dan gaya Atlas offline, atau sesuaikan tampilan seluruh peta dalam satu klik.",
    tour8Title: "Tautan Sumber GitHub & Pembaruan via AI",
    tour8Body: "Klik ikon pensil (✎) pada topik, peristiwa, naskah kisah, biografi, tempat, atau buku untuk membuka file sumbernya di GitHub. Untuk menambah topik baru atau memperbarui data, gunakan panduan agen AI di AGENTS.md.",
    searchPlaceholder: "Cari peristiwa, tempat, tokoh, sumber… (/)",
    searchAria: "Cari peristiwa",
    peopleSearchPlaceholder: "Cari nama tokoh…",
    allConfidence: "Semua",
    chapterPrefix: "Bab",
    clear: "Hapus",
    whoViewBanner: "Fokus tokoh: {person} ({count} {noun})",
    eventSingular: "peristiwa",
    eventPlural: "peristiwa",
    placeSingular: "tempat",
    placePlural: "tempat",
    lineTimeline: "Jalur aktif",
    lineCause: "Sebab-akibat",
    lineRelated: "Terkait",
    fullRouteOn: "Semua rute",
    fullRouteOff: "Rute fokus",
    btnLoadJson: "Muat JSON kustom",
    btnTemplate: "Unduh templat JSON",
    btnReset: "Sesuaikan peta",
    btnAtlas: "Atlas",
    btnSatellite: "Peta detail",
    btnLight: "Terang",
    btnDark: "Gelap",
    btnPlay: "Putar",
    btnPause: "Jeda",
    btnPrev: "Peristiwa sebelumnya",
    btnNext: "Peristiwa berikutnya",
    contestedHeading: "Diperdebatkan",
    historiographyPrefix: "Catatan historiografi:",
    readMoreToggle: "Baca kisah lengkap",
    sourcesToggle: "Sumber & Buku Rujukan ({count})",
    openSourceLabel: "Buka ↗",
    sourceNeedsVerify: "verifikasi halaman",
    bioHeading: "Biografi Singkat",
    bioRelationsHeading: "Relasi tokoh:",
    bioReferencesHeading: "Buku & rujukan biografi",
    bioChronologyHeading: "Kronologi kemunculan",
    bioFallbackText: "Tercatat dalam {count} {eventNoun} pada topik ini ({span}). Pilih peristiwa di bawah untuk membaca konteks sejarah lengkap beserta sumber rujukannya.",
    openBioTooltip: "Buka popup biografi",
    openFullProfileBtn: "Halaman Biografi Penuh ↗",
    extBioLinkLabel: "Baca biografi eksternal di Wikipedia ↗",
    extBioNote: "Pencarian rujukan eksternal",
    readDetailBtn: "Baca detail lengkap →",
    backBtn: "← Kembali",
    backToPeopleBtn: "← Semua tokoh",
    openProfileBtn: "Buka profil →",
    detailPeopleHeading: "Tokoh yang terlibat",
    detailSourcesHeading: "Sumber & Buku Rujukan",
    detailCausesHeading: "Keterkaitan Sebab & Akibat",
    detailPrevEvent: "← Peristiwa sebelumnya",
    detailNextEvent: "Peristiwa berikutnya →",
    tlJumpMap: "Peta",
    tlReadDetail: "Detail",
    tlDetailsToggle: "Kisah & sumber",
    noMatchTitle: "Tidak ada peristiwa yang cocok",
    noMatchSummary: "Coba hapus kata pencarian atau pilih Semua tingkat keyakinan.",
    timelineSequenceTooltip: "Langkah berikutnya dalam linimasa",
    timelineBoardTitle: "Ringkasan Kronologis & Rantai Sebab-Akibat",
    timelineBoardSubtitle: "Pahami alur tiap bab sejarah dan bagaimana peristiwa penting memicu titik balik berikutnya.",
    keyCausesTitle: "Rantai Sebab & Akibat Utama",
    peopleBoardTitle: "Tokoh Sejarah — Kisah per Tokoh",
    peopleBoardSubtitle: "Pilih tokoh di sebelah kiri untuk membaca seluruh alur peristiwanya secara kronologis dari awal hingga akhir.",
    personSpanLabel: "{span} · {count} {eventNoun} di {places} {placeNoun}",
    personCoAppears: "Terkait bersama:",
    studyOnMapBtn: "Lacak di Peta →",
    viewOnMapBtn: "Lihat di Peta →",
    subtabPeopleList: "Daftar Tokoh",
    subtabFamilyTree: "Silsilah Keluarga",
    openFamilyTreeBtn: "Silsilah Keluarga ↗",
    ftLegendParent: "Orang tua / Nasab",
    ftLegendSpouse: "Pernikahan",
    ftLegendKin: "Susuan / Kerabat",
    ftHint: "Arahkan kursor ke tokoh untuk menyorot hubungan langsungnya. Klik kartu untuk membuka biografi & sumber.",
    ftSourcesHeading: "Sumber Silsilah & Keluarga",
    ftEditTooltip: "Ubah silsilah di GitHub ↗",
    stepStatus: "Langkah {current} dari {total}",
    eventsAtPlace: "{count} peristiwa di sini",
    toastLoadedCustom: "Berhasil memuat \"{title}\" ({count} peristiwa)",
    toastInvalidJson: "Dataset JSON tidak valid: {error}",
    toastTemplateDownloaded: "Templat topic-template.json berhasil diunduh",
    customPrefix: "Kustom:"
  }
};

export function t(lang, key, params = {}) {
  const dict = UI_STRINGS[lang] || UI_STRINGS.en;
  let str = dict[key] ?? UI_STRINGS.en[key] ?? key;
  for (const [k, v] of Object.entries(params)) {
    str = str.replaceAll(`{${k}}`, String(v));
  }
  return str;
}

export function formatYearLocalized(year, lang = "en") {
  if (typeof year !== "number" || Number.isNaN(year)) return "";
  if (lang === "id") {
    return year < 0 ? `${Math.abs(year)} SM` : `${year} M`;
  }
  return year < 0 ? `${Math.abs(year)} BCE` : `${year} CE`;
}

export function getLocalizedDataset(baseDataset, lang, externalBundle = null) {
  if (!baseDataset || lang === "en") return baseDataset;

  const overlay = baseDataset.i18n?.[lang] || externalBundle?.[baseDataset.id] || null;
  if (!overlay) return baseDataset;

  const events = baseDataset.events.map((ev) => {
    const evPatch = overlay.events?.[ev.id];
    if (!evPatch) return ev;
    return {
      ...ev,
      displayDate: evPatch.displayDate ?? ev.displayDate,
      title: evPatch.title ?? ev.title,
      place: evPatch.place ?? ev.place,
      summary: evPatch.summary ?? ev.summary,
      longStory: Array.isArray(evPatch.longStory) ? evPatch.longStory : ev.longStory,
      disputed: evPatch.disputed !== undefined ? evPatch.disputed : ev.disputed,
      historiographyNote:
        evPatch.historiographyNote !== undefined
          ? evPatch.historiographyNote
          : ev.historiographyNote
    };
  });

  const eventById = new Map(events.map((ev) => [ev.id, ev]));

  const explicitLinks = baseDataset.explicitLinks.map((l) => {
    const key = `${l.from}->${l.to}`;
    const patch = overlay.links?.[key];
    if (patch && typeof patch === "object") {
      return {
        ...l,
        label: patch.label ?? l.label,
        note: patch.note !== undefined ? patch.note : l.note
      };
    }
    return { ...l, label: patch ?? l.label };
  });

  const peopleProfiles = { ...(baseDataset.peopleProfiles || {}) };
  if (overlay.people && typeof overlay.people === "object") {
    for (const [name, pPatch] of Object.entries(overlay.people)) {
      const baseP = peopleProfiles[name] || {
        role: "",
        lifespan: "",
        bio: "",
        relations: [],
        references: []
      };
      peopleProfiles[name] = {
        ...baseP,
        role: pPatch.role ?? baseP.role,
        lifespan: pPatch.lifespan ?? baseP.lifespan,
        bio: pPatch.bio ?? baseP.bio,
        relations: Array.isArray(pPatch.relations) ? pPatch.relations : baseP.relations,
        references: Array.isArray(pPatch.references) ? pPatch.references : baseP.references
      };
    }
  }

  const placeSet = new Set(events.map((e) => e.place));

  let familyTree = baseDataset.familyTree || null;
  if (familyTree && overlay.familyTree) {
    const ftPatch = overlay.familyTree;
    familyTree = {
      ...familyTree,
      title: ftPatch.title ?? familyTree.title,
      subtitle: ftPatch.subtitle ?? familyTree.subtitle,
      note: ftPatch.note !== undefined ? ftPatch.note : familyTree.note,
      generations: Array.isArray(ftPatch.generations) ? ftPatch.generations : familyTree.generations,
      nodes: (familyTree.nodes || []).map((n) => {
        const np = ftPatch.nodes?.[n.id];
        if (!np) return n;
        return {
          ...n,
          role: np.role ?? n.role,
          lifespan: np.lifespan ?? n.lifespan,
          badge: np.badge !== undefined ? np.badge : n.badge,
          note: np.note !== undefined ? np.note : n.note
        };
      }),
      edges: (familyTree.edges || []).map((e, idx) => ({
        ...e,
        label: ftPatch.edges?.[idx] !== undefined ? ftPatch.edges[idx] : e.label
      }))
    };
  }

  return {
    ...baseDataset,
    title: overlay.title ?? baseDataset.title,
    subtitle: overlay.subtitle ?? baseDataset.subtitle,
    category: overlay.category ?? baseDataset.category,
    eraLabel: overlay.eraLabel ?? baseDataset.eraLabel,
    dateNote: overlay.dateNote ?? baseDataset.dateNote,
    disclaimer: overlay.disclaimer ?? baseDataset.disclaimer,
    chapters:
      Array.isArray(overlay.chapters) && overlay.chapters.length > 0
        ? overlay.chapters
        : baseDataset.chapters,
    peopleProfiles,
    familyTree,
    confidenceLevels:
      Array.isArray(overlay.confidenceLevels) && overlay.confidenceLevels.length === 3
        ? overlay.confidenceLevels
        : baseDataset.confidenceLevels,
    events,
    eventById,
    explicitLinks,
    allLinks: [...baseDataset.sequenceLinks, ...explicitLinks],
    facets: {
      ...baseDataset.facets,
      places: [...placeSet].sort((a, b) => a.localeCompare(b))
    }
  };
}
