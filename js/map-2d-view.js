import { formatYearLocalized, t } from "./i18n.js";

const TILE_URLS = {
  dark: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
  light: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}"
};

const TILE_ATTRIBUTION = "Tiles &copy; Esri";

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function readThemePalette() {
  const cs = getComputedStyle(document.documentElement);
  const v = (name, fallback) => cs.getPropertyValue(name).trim() || fallback;
  return {
    ocean: v("--globe-ocean", "#0c172a"),
    land: v("--globe-land", "#1a2942"),
    border: v("--globe-border", "rgba(148, 186, 226, 0.34)"),
    conf: [
      v("--conf-0", "#34d399"),
      v("--conf-1", "#fbbf24"),
      v("--conf-2", "#fb7185")
    ],
    futureDot: v("--future-dot", "#475569"),
    arcPast: v("--arc-past", "rgba(148, 163, 184, 0.32)"),
    arcActive: v("--arc-active", "#38bdf8"),
    arcCause: v("--arc-cause", "#f59e0b"),
    arcRelated: v("--arc-related", "#c084fc"),
    ring: v("--ring-color", "#38bdf8")
  };
}

function computeCurvedPath(a, b, curvature = 0.2, segments = 28) {
  const dx = b.origLng - a.origLng;
  const dy = b.origLat - a.origLat;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.02) return null;

  const offset = dist * curvature;
  const midLat = (a.origLat + b.origLat) / 2;
  const midLng = (a.origLng + b.origLng) / 2;
  const nx = -dy / dist;
  const ny = dx / dist;

  const ctrlLng = midLng + nx * offset;
  const ctrlLat = midLat + ny * offset;

  const points = [];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const inv = 1 - u;
    const lat = inv * inv * a.origLat + 2 * inv * u * ctrlLat + u * u * b.origLat;
    const lng = inv * inv * a.origLng + 2 * inv * u * ctrlLng + u * u * b.origLng;
    points.push([lat, lng]);
  }

  const apex = points[Math.floor(segments / 2)];
  const arrowIdx = Math.floor(segments * 0.62);
  const pPrev = points[Math.max(0, arrowIdx - 1)];
  const pCurr = points[arrowIdx];
  const angleDeg =
    (Math.atan2(-(pCurr[0] - pPrev[0]), pCurr[1] - pPrev[1]) * 180) / Math.PI;

  return { points, apex, arrowPoint: pCurr, angleDeg };
}

export class Map2DView {
  constructor(container, { onSelectEvent, onSelectOverlayEvent = null }) {
    this.container = container;
    this.onSelectEvent = onSelectEvent;
    this.onSelectOverlayEvent = onSelectOverlayEvent;
    this.map = null;
    this.tileLayer = null;
    this.atlasLayer = null;
    this.linesGroup = null;
    this.markersGroup = null;
    this.badgesGroup = null;
    this.overlayLinesGroup = null;
    this.overlayMarkersGroup = null;
    this.countriesGeoJson = null;
    this.theme = "dark";
    this.mapStyle = "satellite";
    this.showFullRoute = true;
    this.lang = "en";
    this.palette = readThemePalette();
    this.initialized = false;
    this.state = {
      dataset: null,
      visibleEvents: [],
      selectedId: null,
      activeOrder: 0,
      whoPerson: null,
      overlayTracks: [],
      activeYear: null,
      yearWindow: 5,
      focusedOverlay: null
    };
  }

  async init() {
    if (this.initialized) return;
    if (typeof window.L === "undefined") {
      throw new Error("Leaflet failed to load from CDN.");
    }

    this.countriesGeoJson = await this.loadCountries();
    this.map = window.L.map(this.container, {
      center: [24, 39.5],
      zoom: 5,
      minZoom: 2,
      maxZoom: 14,
      zoomControl: false,
      worldCopyJump: true
    });

    window.L.control.zoom({ position: "topright" }).addTo(this.map);

    this.overlayLinesGroup = window.L.layerGroup().addTo(this.map);
    this.linesGroup = window.L.layerGroup().addTo(this.map);
    this.overlayMarkersGroup = window.L.layerGroup().addTo(this.map);
    this.markersGroup = window.L.layerGroup().addTo(this.map);
    this.badgesGroup = window.L.layerGroup().addTo(this.map);

    this.initialized = true;
    this.applyAppearance();
  }

  async loadCountries() {
    try {
      const res = await fetch("data/countries-110m.json");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const topo = await res.json();
      if (window.topojson?.feature && topo.objects?.countries) {
        return window.topojson.feature(topo, topo.objects.countries);
      }
    } catch (err) {
      console.warn("2D Atlas TopoJSON load failed:", err);
    }
    return null;
  }

  show() {
    this.container.classList.remove("hidden");
    if (this.map) {
      requestAnimationFrame(() => {
        this.map.invalidateSize();
        this.refreshLayers();
      });
    }
  }

  hide() {
    this.container.classList.add("hidden");
  }

  invalidate() {
    if (this.map) this.map.invalidateSize();
  }

  setTheme(theme) {
    this.theme = theme;
    this.palette = readThemePalette();
    this.applyAppearance();
    this.refreshLayers();
  }

  setMapStyle(style) {
    this.mapStyle = style;
    this.applyAppearance();
  }

  setShowFullRoute(flag) {
    this.showFullRoute = Boolean(flag);
    this.refreshLayers();
  }

  setLang(lang) {
    this.lang = lang;
    this.refreshLayers();
  }

  applyAppearance() {
    if (!this.map) return;
    this.palette = readThemePalette();
    this.container.style.background = this.palette.ocean;

    if (this.tileLayer) {
      this.map.removeLayer(this.tileLayer);
      this.tileLayer = null;
    }
    if (this.atlasLayer) {
      this.map.removeLayer(this.atlasLayer);
      this.atlasLayer = null;
    }

    if (this.mapStyle === "satellite") {
      const url = this.theme === "light" ? TILE_URLS.light : TILE_URLS.dark;
      this.tileLayer = window.L.tileLayer(url, {
        attribution: TILE_ATTRIBUTION,
        maxZoom: 16
      }).addTo(this.map);
    } else if (this.countriesGeoJson) {
      this.atlasLayer = window.L.geoJSON(this.countriesGeoJson, {
        interactive: false,
        style: {
          fillColor: this.palette.land,
          fillOpacity: 1,
          color: this.palette.border,
          weight: 1.1
        }
      }).addTo(this.map);
    }
  }

  update({
    dataset,
    visibleEvents,
    selectedId,
    activeOrder,
    whoPerson,
    overlayTracks = [],
    activeYear = null,
    yearWindow = 5,
    focusedOverlay = null,
    activeTransition = null
  }) {
    this.state = {
      dataset,
      visibleEvents,
      selectedId,
      activeOrder,
      whoPerson,
      overlayTracks,
      activeYear,
      yearWindow,
      focusedOverlay,
      activeTransition
    };
    this.refreshLayers();
  }

  refreshLayers() {
    if (!this.map || !this.state.dataset) return;
    const {
      dataset,
      visibleEvents,
      selectedId,
      activeOrder,
      whoPerson,
      overlayTracks = [],
      activeYear = null,
      yearWindow = 5,
      focusedOverlay = null,
      activeTransition = null
    } = this.state;
    const visibleIds = new Set(visibleEvents.map((e) => e.id));

    this.overlayLinesGroup.clearLayers();
    this.overlayMarkersGroup.clearLayers();
    this.linesGroup.clearLayers();
    this.markersGroup.clearLayers();
    this.badgesGroup.clearLayers();

    // 0. Parallel overlay region tracks (color-coded routes & contemporaneous markers)
    for (const track of overlayTracks) {
      const color = track.color || "#34d399";
      const evs = track.events || [];
      for (let i = 0; i < evs.length - 1; i++) {
        const a = evs[i];
        const b = evs[i + 1];
        if (a.placeKey === b.placeKey) continue;
        const curve = computeCurvedPath(a, b, i % 2 === 0 ? 0.14 : -0.14);
        if (!curve) continue;
        window.L.polyline(curve.points, {
          color,
          weight: 2,
          opacity: 0.42,
          dashArray: "5 6",
          interactive: false
        }).addTo(this.overlayLinesGroup);
      }

      for (const ev of evs) {
        const isContemp =
          activeYear === null ||
          yearWindow === null ||
          ((ev.endYear ?? ev.year) >= activeYear - yearWindow && ev.year <= activeYear + yearWindow);
        const isFocused =
          focusedOverlay &&
          focusedOverlay.topicId === track.topicId &&
          focusedOverlay.eventId === ev.id;
        const yearText = formatYearLocalized(ev.year, this.lang);
        const regionText = track.region || track.title;

        const iconHtml = `
          <div class="city-node city-node-overlay ${isContemp ? "is-contemp" : ""} ${isFocused ? "is-focused" : ""}" style="--track-color:${color}">
            ${
              isContemp || isFocused
                ? `<div class="city-overlay-label"><span class="city-overlay-dot"></span><span>${escapeHtml(yearText)} · ${escapeHtml(ev.place)}</span></div>`
                : ""
            }
            <div class="city-overlay-pin"></div>
          </div>
        `;

        const marker = window.L.marker([ev.lat, ev.lng], {
          icon: window.L.divIcon({
            className: "map2d-div-icon",
            html: iconHtml,
            iconSize: [0, 0],
            iconAnchor: [0, 0]
          }),
          zIndexOffset: isFocused ? 950 : isContemp ? 650 : 250
        }).addTo(this.overlayMarkersGroup);

        marker.bindTooltip(
          `<div class="globe-tooltip"><div class="globe-tooltip-title">${escapeHtml(
            regionText
          )} · ${escapeHtml(ev.displayDate)}</div><div class="globe-tooltip-meta">${escapeHtml(
            ev.title
          )} — ${escapeHtml(ev.place)}</div></div>`,
          { direction: "top", offset: [0, -14], className: "map2d-tooltip-reset" }
        );

        marker.on("click", () => {
          if (this.onSelectOverlayEvent) {
            this.onSelectOverlayEvent(track.topicId, ev.id);
          }
        });
      }
    }

    // 0b. Active cross-region chronological jump arc in Merged playback mode
    if (activeTransition?.from && activeTransition?.to) {
      const curve = computeCurvedPath(activeTransition.from, activeTransition.to, 0.18);
      if (curve) {
        const jumpColor = activeTransition.color || this.palette.arcActive;
        const jumpHalo =
          this.theme === "light" ? "rgba(255,255,255,0.82)" : "rgba(7,12,24,0.85)";
        window.L.polyline(curve.points, {
          color: jumpHalo,
          weight: 7,
          opacity: 0.9,
          interactive: false
        }).addTo(this.overlayLinesGroup);
        window.L.polyline(curve.points, {
          color: jumpColor,
          weight: 3.5,
          opacity: 1,
          dashArray: "10 6",
          className: "map2d-line-flow-fast",
          interactive: false
        }).addTo(this.overlayLinesGroup);
        this.addDirectionArrow(curve.arrowPoint, curve.angleDeg, jumpColor, 1.15);
      }
    }

    const haloColor =
      this.theme === "light" ? "rgba(255,255,255,0.8)" : "rgba(7,12,24,0.85)";
    const selectedIdx = visibleEvents.findIndex((e) => e.id === selectedId);

    // 1. All connected route legs visible by default with clear 3-tier hierarchy:
    //    Active leg (bright animated) > Visited trail (medium) > Upcoming trail (subtle dotted)
    for (let i = 0; i < visibleEvents.length - 1; i++) {
      const a = visibleEvents[i];
      const b = visibleEvents[i + 1];
      if (a.placeKey === b.placeKey) continue; // skip zero-distance same-city hops

      const isActiveLeg = i + 1 === selectedIdx;
      const isVisited = i + 1 <= selectedIdx;

      if (!this.showFullRoute && !isActiveLeg && !isVisited && !whoPerson) continue;

      const curve = computeCurvedPath(a, b, isActiveLeg ? 0.18 : i % 2 === 0 ? 0.13 : -0.13);
      if (!curve) continue;

      if (isActiveLeg) {
        window.L.polyline(curve.points, {
          color: haloColor,
          weight: 7,
          opacity: 0.92,
          interactive: false
        }).addTo(this.linesGroup);

        const activeLine = window.L.polyline(curve.points, {
          color: this.palette.arcActive,
          weight: 3.8,
          opacity: 1,
          dashArray: "10 6",
          className: "map2d-line-flow-fast"
        }).addTo(this.linesGroup);

        activeLine.bindTooltip(
          `<div class="globe-tooltip"><div class="globe-tooltip-title">${escapeHtml(
            t(this.lang, "timelineSequenceTooltip")
          )}</div><div class="globe-tooltip-meta">${escapeHtml(a.place)} → ${escapeHtml(
            b.place
          )}</div></div>`,
          { sticky: true, className: "map2d-tooltip-reset" }
        );

        this.addDirectionArrow(curve.arrowPoint, curve.angleDeg, this.palette.arcActive, 1.2);
      } else if (isVisited) {
        const visitedLine = window.L.polyline(curve.points, {
          color: this.palette.arcActive,
          weight: 2.2,
          opacity: 0.45,
          dashArray: "6 5"
        }).addTo(this.linesGroup);

        visitedLine.bindTooltip(
          `<div class="globe-tooltip"><div class="globe-tooltip-meta">${escapeHtml(
            a.title
          )} → ${escapeHtml(b.title)}</div></div>`,
          { sticky: true, className: "map2d-tooltip-reset" }
        );

        this.addDirectionArrow(curve.arrowPoint, curve.angleDeg, this.palette.arcActive, 0.78);
      } else {
        const futureLine = window.L.polyline(curve.points, {
          color: this.palette.arcPast,
          weight: 1.8,
          opacity: 0.36,
          dashArray: "3 7"
        }).addTo(this.linesGroup);

        futureLine.bindTooltip(
          `<div class="globe-tooltip"><div class="globe-tooltip-meta">${escapeHtml(
            a.title
          )} → ${escapeHtml(b.title)}</div></div>`,
          { sticky: true, className: "map2d-tooltip-reset" }
        );
      }
    }

    // 2. Causal / related arcs: all shown when showFullRoute is active, brightest when touching selected event
    for (const link of dataset.explicitLinks) {
      if (!visibleIds.has(link.from) || !visibleIds.has(link.to)) continue;
      const fromEv = dataset.eventById.get(link.from);
      const toEv = dataset.eventById.get(link.to);
      if (fromEv.placeKey === toEv.placeKey) continue;

      const touchesSelected = link.from === selectedId || link.to === selectedId;
      if (!touchesSelected && !this.showFullRoute) continue;

      const isCause = link.type === "cause";
      const curve = computeCurvedPath(fromEv, toEv, isCause ? -0.28 : 0.28);
      if (!curve) continue;

      const color = isCause ? this.palette.arcCause : this.palette.arcRelated;

      window.L.polyline(curve.points, {
        color: haloColor,
        weight: touchesSelected ? 6.8 : 4,
        opacity: touchesSelected ? 0.92 : 0.4,
        interactive: false
      }).addTo(this.linesGroup);

      const line = window.L.polyline(curve.points, {
        color,
        weight: touchesSelected ? 3.5 : 2,
        opacity: touchesSelected ? 1 : 0.45,
        dashArray: touchesSelected ? "8 5" : "5 6",
        className: touchesSelected ? "map2d-line-flow-fast" : ""
      }).addTo(this.linesGroup);

      line.bindTooltip(
        `<div class="globe-tooltip"><div class="globe-tooltip-title">${escapeHtml(
          link.label
        )}</div><div class="globe-tooltip-meta">${escapeHtml(fromEv.title)} → ${escapeHtml(
          toEv.title
        )}</div></div>`,
        { sticky: true, className: "map2d-tooltip-reset" }
      );

      this.addDirectionArrow(curve.arrowPoint, curve.angleDeg, color, touchesSelected ? 1.15 : 0.85);

      if (touchesSelected && link.label) {
        const badgeIcon = window.L.divIcon({
          className: "map2d-div-icon",
          html: `<div class="arc-badge ${isCause ? "" : "is-related"}">${escapeHtml(
            link.label
          )}</div>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0]
        });
        window.L.marker(curve.apex, {
          icon: badgeIcon,
          interactive: false,
          zIndexOffset: 800
        }).addTo(this.badgesGroup);
      }
    }

    // 3. Calm city-grouped markers (zero Mecca/Medina spider-pile clutter!)
    const groups = new Map();
    visibleEvents.forEach((ev, idx) => {
      if (!groups.has(ev.placeKey)) {
        groups.set(ev.placeKey, {
          placeKey: ev.placeKey,
          lat: ev.origLat,
          lng: ev.origLng,
          place: ev.place,
          events: []
        });
      }
      groups.get(ev.placeKey).events.push({ ev, stepNum: idx + 1 });
    });

    for (const group of groups.values()) {
      const selectedItem = group.events.find((item) => item.ev.id === selectedId);
      const isSelected = Boolean(selectedItem);
      const anyVisited = group.events.some((item) => item.ev.order <= activeOrder);
      const focusItem = selectedItem || group.events[0];
      const count = group.events.length;
      const color = isSelected
        ? this.palette.conf[focusItem.ev.confidence] || this.palette.ring
        : anyVisited || whoPerson
          ? this.palette.conf[focusItem.ev.confidence] || this.palette.ring
          : this.palette.futureDot;

      const countPill =
        count > 1 ? `<span class="city-node-count">${count}</span>` : "";
      const activeTag = isSelected
        ? `<div class="city-node-card"><span class="city-node-year">${escapeHtml(
            formatYearLocalized(focusItem.ev.year, this.lang)
          )}</span><span>${escapeHtml(focusItem.ev.place)}</span>${countPill}</div>`
        : `<div class="city-node-label">${escapeHtml(group.place)}${countPill}</div>`;

      const isContested = focusItem.ev.confidence === 2 && isSelected;
      const dotCore = isSelected
        ? `<span class="city-dot-inner">${isContested ? "?" : focusItem.stepNum}</span>`
        : count > 1
          ? `<span class="city-dot-inner">${count}</span>`
          : "";

      const html = `
        <div class="city-node conf-shape-${focusItem.ev.confidence} ${
          isSelected ? "is-selected" : ""
        } ${!anyVisited && !whoPerson && !isSelected ? "is-future" : ""}" style="--node-color:${color};">
          ${activeTag}
          <div class="city-dot">
            ${dotCore}
          </div>
          ${isSelected ? '<span class="city-pulse"></span>' : ""}
        </div>
      `;

      const icon = window.L.divIcon({
        className: "map2d-div-icon",
        html,
        iconSize: [0, 0],
        iconAnchor: [0, 0]
      });

      const marker = window.L.marker([group.lat, group.lng], {
        icon,
        zIndexOffset: isSelected ? 1000 : anyVisited ? 400 : 150
      }).addTo(this.markersGroup);

      marker.on("click", () => {
        if (!this.onSelectEvent) return;
        if (count > 1) {
          this.openCityPickerPopup(group);
        } else {
          this.onSelectEvent(focusItem.ev.id);
        }
      });
    }
  }

  openCityPickerPopup(group) {
    if (!this.map) return;

    const root = document.createElement("div");

    const head = document.createElement("div");
    head.className = "city-popup-head";
    const title = document.createElement("div");
    title.className = "city-popup-title";
    title.textContent = group.place;
    const countEl = document.createElement("div");
    countEl.className = "city-popup-count";
    countEl.textContent = t(this.lang, "eventsAtPlace", {
      count: group.events.length
    });
    head.append(title, countEl);

    const list = document.createElement("div");
    list.className = "city-popup-list";

    for (const { ev, stepNum } of group.events) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "city-popup-item";
      if (ev.id === this.state.selectedId) btn.classList.add("is-active");

      const dot = document.createElement("span");
      dot.className = "city-popup-dot";
      dot.style.background = this.palette.conf[ev.confidence] || this.palette.ring;

      const textWrap = document.createElement("div");
      const meta = document.createElement("div");
      meta.className = "city-popup-meta";
      meta.textContent = `#${stepNum} · ${formatYearLocalized(ev.year, this.lang)}`;
      const name = document.createElement("div");
      name.className = "city-popup-name";
      name.textContent = ev.title;
      textWrap.append(meta, name);

      btn.append(dot, textWrap);
      btn.addEventListener("click", () => {
        this.map.closePopup();
        this.onSelectEvent(ev.id);
      });
      list.appendChild(btn);
    }

    root.append(head, list);

    window.L.popup({
      className: "city-picker-popup",
      offset: [0, -18],
      autoPanPadding: [24, 24]
    })
      .setLatLng([group.lat, group.lng])
      .setContent(root)
      .openOn(this.map);
  }

  addDirectionArrow(point, angleDeg, color, scale = 1) {
    const size = Math.round(13 * scale);
    const arrowIcon = window.L.divIcon({
      className: "map2d-div-icon",
      html: `<div class="map2d-arrow" style="transform:translate(-50%,-50%) rotate(${angleDeg.toFixed(
        1
      )}deg);color:${color};font-size:${size}px;">&#9658;</div>`,
      iconSize: [0, 0],
      iconAnchor: [0, 0]
    });
    window.L.marker(point, {
      icon: arrowIcon,
      interactive: false,
      zIndexOffset: 300
    }).addTo(this.linesGroup);
  }

  flyToEvent(ev, prevEv = null) {
    if (!this.map || !ev) return;

    // Frame BOTH previous and current places so the journey between step N-1 and N fills the map clearly
    if (prevEv && prevEv.placeKey !== ev.placeKey) {
      const bounds = window.L.latLngBounds([
        [prevEv.origLat, prevEv.origLng],
        [ev.origLat, ev.origLng]
      ]);
      this.map.flyToBounds(bounds, {
        paddingTopLeft: [84, 96],
        paddingBottomRight: [84, 96],
        maxZoom: 11,
        duration: 0.85
      });
      return;
    }

    // Same-city step or initial event: zoom closely enough to study local geography clearly
    const targetZoom = clamp(Math.max(this.map.getZoom(), 8), 7, 10);
    this.map.flyTo([ev.origLat, ev.origLng], targetZoom, { duration: 0.75 });
  }

  flyToBounds(events) {
    if (!this.map || !events || events.length === 0) return;
    if (events.length === 1) {
      this.map.flyTo([events[0].origLat, events[0].origLng], 6, { duration: 0.7 });
      return;
    }
    const bounds = window.L.latLngBounds(events.map((e) => [e.origLat, e.origLng]));
    this.map.fitBounds(bounds.pad(0.25), { maxZoom: 7, duration: 0.75 });
  }

  zoomToEvent(ev, zoom = 10) {
    if (!this.map || !ev) return;
    this.map.flyTo([ev.origLat, ev.origLng], zoom, { duration: 0.8 });
  }

  flyToEventsPair(evA, evB) {
    if (!this.map || !evA || !evB) return;
    const bounds = window.L.latLngBounds([
      [evA.origLat, evA.origLng],
      [evB.origLat, evB.origLng]
    ]);
    this.map.flyToBounds(bounds.pad(0.28), {
      maxZoom: 7,
      duration: 0.9
    });
  }

  flyToAllTracks(primaryEvents, overlayTracks = []) {
    if (!this.map) return;
    const coords = [];
    for (const e of primaryEvents || []) coords.push([e.origLat, e.origLng]);
    for (const tr of overlayTracks || []) {
      for (const e of tr.events || []) coords.push([e.origLat, e.origLng]);
    }
    if (coords.length === 0) return;
    if (coords.length === 1) {
      this.map.flyTo(coords[0], 5, { duration: 0.75 });
      return;
    }
    const bounds = window.L.latLngBounds(coords);
    this.map.fitBounds(bounds.pad(0.18), { maxZoom: 6, duration: 0.85 });
  }

  flyToView(view, events = null) {
    if (events && events.length > 1) {
      this.flyToBounds(events);
      return;
    }
    if (!this.map || !view) return;
    const zoom = clamp(Math.round(7.0 - (view.altitude ?? 1.5) * 1.8), 2, 8);
    this.map.flyTo([view.lat, view.lng], zoom, { duration: 0.75 });
  }
}
