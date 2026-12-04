export const SUPPORTED_LANGS = ["en", "id"];

export const UI_STRINGS = {
  en: {
    loading: "Loading interactive map…",
    tabStory: "Story & Map",
    tabTimeline: "Timeline & Causes",
    tabPeople: "People (Who)",
    btnGuide: "Guide",
    btnStudio: "Studio",
    studioTitle: "Chronos Content Studio (Git PR Builder)",
    studioSubtitle: "Create or edit events, long stories, people biographies, places, and books—preview live, then open a PR directly in ramustha/chronos.",
    studioTabEvent: "Event & Story",
    studioTabPerson: "Person Biography",
    studioTabPlace: "Place",
    studioTabSource: "Source / Book",
    studioTabLink: "Cause Link",
    studioTabTopic: "Topic Info",
    studioLoadExisting: "Edit existing (optional)",
    studioNewEventOpt: "+ Create new event",
    studioNewPersonOpt: "+ Create new person",
    studioNewPlaceOpt: "+ Create new place",
    studioNewSourceOpt: "+ Create new source",
    studioNewLinkOpt: "+ Create new cause link",
    studioPrFilesTitle: "PR-Ready Git Files",
    studioPreviewBtn: "Preview Live",
    studioCopyBtn: "Copy",
    studioDownloadBtn: "Download",
    studioGithubPrBtn: "Open New PR on GitHub ↗",
    studioGithubEditBtn: "Edit on GitHub ↗",
    studioCopiedToast: "Copied file content to clipboard",
    studioPreviewApplied: "Live preview updated (submit via GitHub PR to save permanently)",
    editItemTooltip: "Edit in Chronos Studio",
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
    guideCustomBody: "Chronos works for any historical person, era, or subject. Click any pencil icon (✎) or + Studio to edit events, biographies, places, or books—or load a custom .json file directly.",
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
    bioHeading: "Biography",
    bioRelationsHeading: "Connected people:",
    bioReferencesHeading: "Biographical references & books",
    bioChronologyHeading: "Chronological appearances",
    bioFallbackText: "Appears across {count} recorded {eventNoun} in this topic ({span}). Select any event below to read the full historical context and primary sources.",
    openBioTooltip: "Open biography",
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
    btnStudio: "Studio",
    studioTitle: "Studio Konten Chronos (Pembuat PR Git)",
    studioSubtitle: "Buat atau ubah peristiwa, kisah lengkap, biografi tokoh, tempat, dan buku rujukan—pratinjau langsung, lalu ajukan PR ke ramustha/chronos.",
    studioTabEvent: "Peristiwa & Kisah",
    studioTabPerson: "Biografi Tokoh",
    studioTabPlace: "Tempat",
    studioTabSource: "Sumber / Buku",
    studioTabLink: "Sebab-Akibat",
    studioTabTopic: "Info Topik",
    studioLoadExisting: "Ubah data yang ada (opsional)",
    studioNewEventOpt: "+ Buat peristiwa baru",
    studioNewPersonOpt: "+ Buat tokoh baru",
    studioNewPlaceOpt: "+ Buat tempat baru",
    studioNewSourceOpt: "+ Buat sumber/buku baru",
    studioNewLinkOpt: "+ Buat relasi sebab-akibat baru",
    studioPrFilesTitle: "File Git Siap-PR",
    studioPreviewBtn: "Pratinjau Langsung",
    studioCopyBtn: "Salin",
    studioDownloadBtn: "Unduh",
    studioGithubPrBtn: "Buat PR Baru di GitHub ↗",
    studioGithubEditBtn: "Ubah di GitHub ↗",
    studioCopiedToast: "Isi file disalin ke clipboard",
    studioPreviewApplied: "Pratinjau langsung diperbarui (ajukan PR di GitHub untuk menyimpan permanen)",
    editItemTooltip: "Ubah di Studio Chronos",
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
    guideCustomBody: "Chronos bisa dipakai untuk tokoh, zaman, atau topik sejarah apa pun. Klik ikon pensil (✎) pada info mana saja atau tombol + Studio untuk mengubah data lalu ajukan PR ke GitHub.",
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
    bioHeading: "Biografi Singkat",
    bioRelationsHeading: "Relasi tokoh:",
    bioReferencesHeading: "Buku & rujukan biografi",
    bioChronologyHeading: "Kronologi kemunculan",
    bioFallbackText: "Tercatat dalam {count} {eventNoun} pada topik ini ({span}). Pilih peristiwa di bawah untuk membaca konteks sejarah lengkap beserta sumber rujukannya.",
    openBioTooltip: "Buka profil biografi",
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
