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
    guideSubtitle: "Read every symbol, line color, citation badge, and study view at a glance.",
    guideLegendHeading: "How to Read Symbols & Colors",
    guideLegendConfTitle: "Source Confidence (Shapes & Colors)",
    guideLegendConf0Label: "Well-attested",
    guideLegendConf0Desc: "Green circle — broadly attested across multiple early primary sources.",
    guideLegendConf1Label: "Traditional",
    guideLegendConf1Desc: "Amber diamond — preserved in classical tradition with minor variations.",
    guideLegendConf2Label: "Contested",
    guideLegendConf2Desc: "Rose triangle — historians debate details, dates, or framing.",
    guideLegendMapTitle: "Map Lines & City Markers",
    guideLegendMapActive: "Cyan line — chronological path up to the currently selected event.",
    guideLegendMapCause: "Amber line — explicit cause → effect connection between events.",
    guideLegendMapRelated: "Purple line — thematic or parallel historical link.",
    guideLegendMapCity: "Numbered city badge — multiple events occurred here; click to pick one.",
    guideLegendSrcTitle: "Sources, Citations & Links",
    guideLegendSrcKindsDesc: "Colored badges classify each source by type (scripture, hadith, biography, chronicle, travelogue, or archive).",
    guideLegendSrcLocator: "Monospace pill — exact verse, hadith number, or book page locator.",
    guideLegendSrcVerify: "Dashed amber tag — print-only section reference; verify exact edition page.",
    guideLegendInlineSample: "Khadijah",
    guideLegendInlineDesc: "Dotted-underline name — click inside a story to open their biography popup.",
    guideLegendEditDesc: "Pencil icon — opens the exact JSON/Markdown source file on GitHub.",
    guideLegendTreeTitle: "Family Tree Lines",
    guideLegendTreeParent: "Solid cyan line — direct parent-to-child lineage (nasab).",
    guideLegendTreeSpouse: "Dashed amber line — marriage connection.",
    guideLegendTreeKin: "Dotted green line — foster or extended kin relation.",
    guideStepsHeading: "Step-by-Step Study Guide",
    guideStep1Title: "1. Read & Follow Automatically (Story & Map)",
    guideStep1Body: "Scroll down the left reading column through numbered chapters, or use the playback icons (⏮ ▶ ⏭) and arrow keys (← →). The 2D map pans automatically and highlights routes.",
    guideStep2Title: "2. Click Cities with Multiple Events",
    guideStep2Body: "When several events happened in the same city (like Mecca or Medina), the map groups them into one numbered badge. Click the city to pick an event chronologically.",
    guideStep3Title: "3. Filter by Source Confidence & Citations",
    guideStep3Body: "Chronos starts on Well-attested (●) events as the historical core. Toggle All, Traditional (◆), or Contested (▲) anytime, and expand Sources to inspect exact verses, hadith numbers, and page locators.",
    guideStep4Title: "4. Trace Causes & Clickable Figures",
    guideStep4Body: "Open Timeline & Causes for chapter overviews and cause→effect chains, or click any dotted-underline name in a story to open an in-page biography popup with a direct View in Family Tree ↗ link.",
    guideStep5Title: "5. Explore Full Biographies & Genealogy (People / Who)",
    guideStep5Body: "Open People (Who), pick any historical figure on the left, and read their full biography, connected relatives, and chronological appearances on the right—or jump to their Family Tree and Trace on Map.",
    guideShortcutsHeading: "Keyboard Shortcuts",
    guideKeyNav: "Step to previous / next event",
    guideKeyPlay: "Play or pause auto-advance",
    guideKeySearch: "Focus event search",
    guideKeyEsc: "Close popup or pause tour",
    replayTourBtn: "Start Interactive Tour ▶",
    tourResumeBtn: "Resume Guide ({current}/{total}) ▶",
    tourSkip: "Skip",
    tourPrev: "Back",
    tourNext: "Next →",
    tourDone: "Start Exploring",
    tour1Title: "Choose Topic, Language & Theme",
    tour1Body: "Switch between built-in timelines—like the Life of Prophet Muhammad ﷺ, Travels of Ibn Battuta, or Space Exploration—and toggle EN/ID or Light/Dark mode anytime.",
    tour2Title: "3 Ways to Study History",
    tour2Body: "Use Story & Map for guided split-screen reading, Timeline & Causes for cause→effect chains, and People (Who) for a 2-column biography directory with Family Tree links.",
    tour3Title: "Read Source Confidence Symbols",
    tour3Body: "Chronos starts on Well-attested (green ●). Toggle All, Traditional (amber ◆), or Contested (rose ▲) anytime to see broader or debated accounts.",
    tour4Title: "Story Cards, Clickable Names & Citations",
    tour4Body: "Click any dotted-underline name to open their biography popup & Family Tree link, expand Sources for verse/page locators, or click Read full detail →.",
    tour5Title: "Hands-Free Auto-Play",
    tour5Body: "Use Previous, Play/Pause, and Next icons—or your keyboard arrows (← →) and Spacebar—to step through history automatically.",
    tour6Title: "Map Colors & City Picker",
    tour6Body: "Cyan lines show your active path, amber lines show cause→effect links, and purple lines show related links. Click any numbered city badge to pick events.",
    tour7Title: "Quick Map Icon Controls",
    tour7Body: "Toggle all routes vs. focused route, switch between detailed map tiles and offline Atlas view, or fit the entire journey back into view.",
    tour8Title: "GitHub Source Links & AI Authoring",
    tour8Body: "Click any pencil icon (✎) on a topic, event, narrative, biography, place, or book to inspect or edit its source file on GitHub.",
    tour9Title: "Full Symbol Guide & Replay Tour",
    tour9Body: "Reopen ? Guide anytime to check every symbol, color, citation badge, and shortcut, or replay this interactive walkthrough. Press Esc or click outside to pause.",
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
    openFullProfileBtn: "Full Biography ↗",
    extBioLinkLabel: "Read more biography on Wikipedia ↗",
    extBioNote: "External reference search",
    readDetailBtn: "Read full detail →",
    backBtn: "← Back",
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
    viewInFamilyTreeBtn: "View in Family Tree ↗",
    ftClearFocus: "Show all",
    ftFocusedBanner: "Focused on {name}",
    ftRelParent: "Parent",
    ftRelChild: "Child",
    ftRelSpouse: "Spouse",
    ftRelFoster: "Foster",
    ftRelKin: "Kin",
    ftLegendParent: "Parent / Lineage",
    ftLegendSpouse: "Marriage",
    ftLegendKin: "Foster / Kin",
    ftHint: "Hover any figure to highlight direct family connections. Click any card to read their biography and sources.",
    ftSourcesHeading: "Genealogy & Family Sources",
    ftEditTooltip: "Edit family tree on GitHub ↗",
    stepStatus: "Step {current} of {total}",
    eventsAtPlace: "{count} events here"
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
    guideSubtitle: "Pahami arti setiap simbol, warna garis, lencana sitasi, dan mode belajar di Chronos.",
    guideLegendHeading: "Cara Membaca Simbol & Warna",
    guideLegendConfTitle: "Tingkat Keyakinan Sumber (Bentuk & Warna)",
    guideLegendConf0Label: "Terkonfirmasi kuat",
    guideLegendConf0Desc: "Lingkaran hijau — didukung banyak sumber primer awal yang selaras.",
    guideLegendConf1Label: "Riwayat tradisional",
    guideLegendConf1Desc: "Belah ketupat kuning — terjaga dalam riwayat klasik dengan variasi ringan.",
    guideLegendConf2Label: "Diperdebatkan",
    guideLegendConf2Desc: "Segitiga merah muda — detail, tahun, atau sudut pandangnya masih diperdebatkan.",
    guideLegendMapTitle: "Garis & Penanda Peta",
    guideLegendMapActive: "Garis biru cyan — rute kronologis hingga peristiwa yang sedang dipilih.",
    guideLegendMapCause: "Garis kuning oranye — hubungan sebab → akibat antarperistiwa.",
    guideLegendMapRelated: "Garis ungu — keterkaitan tematik atau peristiwa sejajar.",
    guideLegendMapCity: "Penanda angka kota — ada banyak peristiwa di kota ini; klik untuk memilih.",
    guideLegendSrcTitle: "Sumber, Sitasi & Tautan",
    guideLegendSrcKindsDesc: "Lencana berwarna mengelompokkan jenis sumber (Al-Qur'an, Hadis, biografi, kronik, catatan perjalanan, atau arsip).",
    guideLegendSrcLocator: "Pil monospasi — nomor ayat, nomor hadis, atau halaman buku rujukan.",
    guideLegendSrcVerify: "Tag garis putus kuning — rujukan bab/bagian cetak; perlu verifikasi halaman edisi.",
    guideLegendInlineSample: "Khadijah",
    guideLegendInlineDesc: "Nama bergaris bawah titik — klik di dalam kisah untuk membuka popup biografinya.",
    guideLegendEditDesc: "Ikon pensil — membuka file sumber JSON/Markdown terkait di GitHub.",
    guideLegendTreeTitle: "Garis Silsilah Keluarga",
    guideLegendTreeParent: "Garis cyan penuh — garis keturunan langsung orang tua ke anak (nasab).",
    guideLegendTreeSpouse: "Garis kuning putus-putus — hubungan pernikahan.",
    guideLegendTreeKin: "Garis hijau bertitik — hubungan susuan atau kerabat dekat.",
    guideStepsHeading: "Panduan Belajar Langkah demi Langkah",
    guideStep1Title: "1. Baca & Ikuti Peta Secara Otomatis (Cerita & Peta)",
    guideStep1Body: "Gulir kolom bacaan di kiri mengikuti bab, atau pakai ikon pemutar (⏮ ▶ ⏭) dan tombol panah (← →). Peta 2D otomatis bergerak dan menyorot rutenya.",
    guideStep2Title: "2. Klik Kota dengan Banyak Peristiwa",
    guideStep2Body: "Jika beberapa peristiwa terjadi di kota yang sama (seperti Makkah atau Madinah), peta menampilkan satu penanda angka. Klik kota itu untuk memilih peristiwanya secara kronologis.",
    guideStep3Title: "3. Filter Keyakinan Sumber & Cek Sitasi",
    guideStep3Body: "Secara bawaan Chronos menampilkan peristiwa Terkonfirmasi kuat (●). Klik Semua, Riwayat tradisional (◆), atau Diperdebatkan (▲) kapan saja, dan buka Sumber untuk melihat ayat, hadis, serta halaman rujukan.",
    guideStep4Title: "4. Telusuri Sebab & Tokoh di Dalam Cerita",
    guideStep4Body: "Buka tab Linimasa & Sebab untuk rantai sebab→akibat, atau klik nama tokoh bergaris bawah titik di dalam kisah untuk membuka popup biografi dan tombol Lihat di Silsilah ↗.",
    guideStep5Title: "5. Baca Biografi Utuh & Silsilah (Tokoh / Siapa)",
    guideStep5Body: "Buka tab Tokoh (Siapa), pilih tokoh di sebelah kiri, lalu baca profil lengkap, relasi keluarga, dan kronologi peristiwanya di kanan—atau buka Silsilah Keluarga dan Lacak di Peta.",
    guideShortcutsHeading: "Pintasan Keyboard",
    guideKeyNav: "Pindah ke peristiwa sebelumnya / berikutnya",
    guideKeyPlay: "Putar atau jeda pemutaran otomatis",
    guideKeySearch: "Fokus ke kolom pencarian peristiwa",
    guideKeyEsc: "Tutup popup atau jeda tur panduan",
    replayTourBtn: "Mulai Tur Interaktif ▶",
    tourResumeBtn: "Lanjutkan Panduan ({current}/{total}) ▶",
    tourSkip: "Lewati",
    tourPrev: "Kembali",
    tourNext: "Lanjut →",
    tourDone: "Mulai Belajar",
    tour1Title: "Pilih Topik, Bahasa & Tema",
    tour1Body: "Berpindah antar topik bawaan—seperti Kehidupan Nabi Muhammad ﷺ, Perjalanan Ibnu Batutah, atau Eksplorasi Antariksa—serta ubah bahasa EN/ID atau tema Terang/Gelap kapan saja.",
    tour2Title: "3 Mode Belajar Sejarah",
    tour2Body: "Gunakan Cerita & Peta untuk membaca sambil mengikuti peta, Linimasa & Sebab untuk rantai sebab-akibat, serta Tokoh (Siapa) untuk direktori biografi 2 kolom dan Silsilah Keluarga.",
    tour3Title: "Cara Membaca Simbol Keyakinan Sumber",
    tour3Body: "Chronos memulai dari peristiwa Terkonfirmasi kuat (hijau ●). Klik Semua, Riwayat tradisional (kuning ◆), atau Diperdebatkan (merah muda ▲) kapan saja.",
    tour4Title: "Kartu Kisah, Nama Tokoh & Sitasi",
    tour4Body: "Klik nama tokoh bergaris bawah titik untuk membuka popup biografi & tautan Silsilah, buka Sumber untuk melihat nomor ayat/halaman, atau klik Baca detail lengkap →.",
    tour5Title: "Pemutar Otomatis & Pintasan Keyboard",
    tour5Body: "Gunakan tombol ikon Sebelumnya, Putar/Jeda, dan Berikutnya—atau tombol panah (← →) dan Spasi—untuk menelusuri linimasa secara otomatis.",
    tour6Title: "Warna Garis Peta & Pemilih Kota",
    tour6Body: "Garis cyan menandai jalur aktif, kuning untuk sebab→akibat, dan ungu untuk tautan terkait. Klik kota berpenanda angka untuk memilih peristiwa.",
    tour7Title: "Kontrol Ikon Peta",
    tour7Body: "Ubah tampilan semua rute / rute fokus, beralih antara peta detail dan gaya Atlas offline, atau sesuaikan tampilan seluruh peta dalam satu klik.",
    tour8Title: "Tautan Sumber GitHub",
    tour8Body: "Klik ikon pensil (✎) pada topik, peristiwa, naskah kisah, biografi, tempat, atau buku untuk memeriksa atau mengubah file sumbernya di GitHub.",
    tour9Title: "Panduan Simbol Lengkap & Ulangi Tur",
    tour9Body: "Buka kembali tombol ? Panduan kapan saja untuk melihat arti semua simbol, warna garis, lencana sitasi, pintasan keyboard, atau mengulang tur ini. Tekan Esc atau klik luar untuk menjeda.",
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
    openFullProfileBtn: "Biografi Penuh ↗",
    extBioLinkLabel: "Baca biografi eksternal di Wikipedia ↗",
    extBioNote: "Pencarian rujukan eksternal",
    readDetailBtn: "Baca detail lengkap →",
    backBtn: "← Kembali",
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
    viewInFamilyTreeBtn: "Lihat di Silsilah ↗",
    ftClearFocus: "Tampilkan semua",
    ftFocusedBanner: "Fokus pada {name}",
    ftRelParent: "Orang tua",
    ftRelChild: "Anak",
    ftRelSpouse: "Pasangan",
    ftRelFoster: "Susuan",
    ftRelKin: "Kerabat",
    ftLegendParent: "Orang tua / Nasab",
    ftLegendSpouse: "Pernikahan",
    ftLegendKin: "Susuan / Kerabat",
    ftHint: "Arahkan kursor ke tokoh untuk menyorot hubungan langsungnya. Klik kartu untuk membuka biografi & sumber.",
    ftSourcesHeading: "Sumber Silsilah & Keluarga",
    ftEditTooltip: "Ubah silsilah di GitHub ↗",
    stepStatus: "Langkah {current} dari {total}",
    eventsAtPlace: "{count} peristiwa di sini"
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
