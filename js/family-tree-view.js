import { t } from "./i18n.js";

export class FamilyTreeView {
  constructor(container, { onOpenPerson, onOpenTreeNode, buildSourceItem, makeEditIconLink }) {
    this.container = container;
    this.onOpenPerson = onOpenPerson;
    this.onOpenTreeNode = onOpenTreeNode;
    this.buildSourceItem = buildSourceItem;
    this.makeEditIconLink = makeEditIconLink;
    this.tree = null;
    this.lang = "id";
    this.confidenceLevels = [];
    this.nodeEls = new Map();
    this.canvasEl = null;
    this.svgEl = null;
    this.focusBarEl = null;
    this.focusedId = null;
    this.pinnedId = null;
    this.resizeObs = null;
  }

  render(familyTree, lang = "id", confidenceLevels = []) {
    this.tree = familyTree || null;
    this.lang = lang;
    this.confidenceLevels = confidenceLevels || [];
    this.nodeEls.clear();
    this.focusedId = null;
    this.pinnedId = null;
    this.focusBarEl = null;
    this.container.innerHTML = "";

    if (this.resizeObs) {
      this.resizeObs.disconnect();
      this.resizeObs = null;
    }

    if (!this.tree) return;

    // Header + Legend + Direct GitHub edit link
    const header = document.createElement("div");
    header.className = "ft-header";

    const headText = document.createElement("div");
    headText.className = "ft-head-text";
    const titleRow = document.createElement("div");
    titleRow.className = "ft-title-row";
    const h3 = document.createElement("h3");
    h3.className = "ft-title";
    h3.textContent = this.tree.title;
    titleRow.appendChild(h3);
    if (this.tree.editUrl && this.makeEditIconLink) {
      const editLink = this.makeEditIconLink(this.tree.editUrl, t(this.lang, "ftEditTooltip"));
      if (editLink) titleRow.appendChild(editLink);
    }
    const sub = document.createElement("p");
    sub.className = "ft-subtitle";
    sub.textContent = this.tree.subtitle;
    headText.append(titleRow, sub);

    const legend = document.createElement("div");
    legend.className = "ft-legend";
    legend.innerHTML = `
      <span class="ft-legend-item"><i class="ft-swatch ft-swatch-parent"></i><span>${t(this.lang, "ftLegendParent")}</span></span>
      <span class="ft-legend-item"><i class="ft-swatch ft-swatch-spouse"></i><span>${t(this.lang, "ftLegendSpouse")}</span></span>
      <span class="ft-legend-item"><i class="ft-swatch ft-swatch-kin"></i><span>${t(this.lang, "ftLegendKin")}</span></span>
    `;
    header.append(headText, legend);
    this.container.appendChild(header);

    const hint = document.createElement("div");
    hint.className = "ft-hint";
    hint.textContent = t(this.lang, "ftHint");
    this.container.appendChild(hint);

    const focusBar = document.createElement("div");
    focusBar.className = "ft-focus-bar hidden";
    this.focusBarEl = focusBar;
    this.container.appendChild(focusBar);

    // Scrollable tree canvas with SVG connector overlay behind generation bands
    const scrollWrap = document.createElement("div");
    scrollWrap.className = "ft-canvas-scroll";

    const canvas = document.createElement("div");
    canvas.className = "ft-canvas";
    this.canvasEl = canvas;

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "ft-svg-layer");
    this.svgEl = svg;
    canvas.appendChild(svg);

    const nodesByGen = new Map();
    for (const n of this.tree.nodes || []) {
      if (!nodesByGen.has(n.generationId)) nodesByGen.set(n.generationId, []);
      nodesByGen.get(n.generationId).push(n);
    }

    for (const gen of this.tree.generations || []) {
      const genNodes = nodesByGen.get(gen.id) || [];
      if (genNodes.length === 0) continue;

      const band = document.createElement("section");
      band.className = "ft-gen-band";

      const genHead = document.createElement("div");
      genHead.className = "ft-gen-head";

      const genLabel = document.createElement("div");
      genLabel.className = "ft-gen-label";
      genLabel.textContent = gen.label;
      genHead.appendChild(genLabel);

      if (gen.confidence !== null && gen.confidence !== undefined) {
        const confMeta = this.confidenceLevels[gen.confidence];
        if (confMeta?.label) {
          const badge = document.createElement("span");
          badge.className = `confidence-badge conf-${gen.confidence}`;
          badge.textContent = confMeta.label;
          genHead.appendChild(badge);
        }
      }

      if (gen.sourceNote) {
        const srcNote = document.createElement("span");
        srcNote.className = "ft-gen-source";
        srcNote.textContent = gen.sourceNote;
        genHead.appendChild(srcNote);
      }
      band.appendChild(genHead);

      const row = document.createElement("div");
      row.className = gen.layout === "chain" ? "ft-chain" : "ft-row";

      genNodes.forEach((node, idx) => {
        if (gen.layout === "chain" && idx > 0) {
          const arrow = document.createElement("span");
          arrow.className = "ft-chain-arrow";
          arrow.setAttribute("aria-hidden", "true");
          arrow.textContent = "→";
          row.appendChild(arrow);
        }

        const card = this.buildNodeCard(node);
        this.nodeEls.set(node.id, card);
        row.appendChild(card);
      });

      band.appendChild(row);
      canvas.appendChild(band);
    }

    scrollWrap.appendChild(canvas);
    this.container.appendChild(scrollWrap);

    if (this.tree.note) {
      const noteBox = document.createElement("div");
      noteBox.className = "disclaimer-box";
      const p = document.createElement("p");
      p.textContent = this.tree.note;
      noteBox.appendChild(p);
      this.container.appendChild(noteBox);
    }

    if (this.tree.sources && this.tree.sources.length > 0 && this.buildSourceItem) {
      const srcSec = document.createElement("section");
      srcSec.className = "ft-sources";
      const h4 = document.createElement("h4");
      h4.className = "reader-section-title";
      h4.textContent = `${t(this.lang, "ftSourcesHeading")} (${this.tree.sources.length})`;
      const list = document.createElement("div");
      list.className = "sources-list";
      for (const s of this.tree.sources) {
        list.appendChild(this.buildSourceItem(s));
      }
      srcSec.append(h4, list);
      this.container.appendChild(srcSec);
    }

    if (typeof ResizeObserver !== "undefined") {
      this.resizeObs = new ResizeObserver(() => this.drawEdges());
      this.resizeObs.observe(canvas);
    }
    requestAnimationFrame(() => this.drawEdges());
  }

  buildNodeCard(node) {
    const isRoot = node.highlight || node.id === this.tree.rootNodeId;
    const isMilestone = Boolean(node.badge) && !isRoot;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `ft-node ${isRoot ? "is-root" : ""} ${isMilestone ? "is-milestone" : ""} ${node.personName ? "has-profile" : ""}`;
    btn.dataset.nodeId = node.id;

    const top = document.createElement("div");
    top.className = "ft-node-top";
    const name = document.createElement("span");
    name.className = "ft-node-name";
    name.textContent = node.name;
    top.appendChild(name);

    if (node.badge) {
      const badge = document.createElement("span");
      badge.className = "ft-node-badge";
      badge.textContent = node.badge;
      top.appendChild(badge);
    }

    btn.appendChild(top);

    if (node.role) {
      const role = document.createElement("div");
      role.className = "ft-node-role";
      role.textContent = node.role;
      btn.appendChild(role);
    }

    if (node.lifespan) {
      const life = document.createElement("div");
      life.className = "ft-node-life";
      life.textContent = node.lifespan;
      btn.appendChild(life);
    }

    btn.addEventListener("mouseenter", () => this.setFocus(node.id));
    btn.addEventListener("mouseleave", () => this.setFocus(this.pinnedId));
    btn.addEventListener("focus", () => this.setFocus(node.id));
    btn.addEventListener("blur", () => this.setFocus(this.pinnedId));
    btn.addEventListener("click", () => {
      if (node.personName && this.onOpenPerson) {
        this.onOpenPerson(node.personName);
      } else if (this.onOpenTreeNode) {
        this.onOpenTreeNode(node, this.tree);
      }
    });

    return btn;
  }

  focusNode(nodeId, { scroll = true } = {}) {
    if (!this.tree) return;
    const node = nodeId ? (this.tree.nodes || []).find((n) => n.id === nodeId) : null;
    this.pinnedId = node ? node.id : null;

    if (this.focusBarEl) {
      this.focusBarEl.innerHTML = "";
      if (node) {
        const msg = document.createElement("span");
        msg.textContent = t(this.lang, "ftFocusedBanner", { name: node.name });
        const clearBtn = document.createElement("button");
        clearBtn.type = "button";
        clearBtn.className = "text-btn";
        clearBtn.textContent = t(this.lang, "ftClearFocus");
        clearBtn.addEventListener("click", () => this.focusNode(null, { scroll: false }));
        this.focusBarEl.append(msg, clearBtn);
        this.focusBarEl.classList.remove("hidden");
      } else {
        this.focusBarEl.classList.add("hidden");
      }
    }

    this.setFocus(this.pinnedId);
    if (node && scroll) {
      const targetEl = this.nodeEls.get(node.id);
      requestAnimationFrame(() => {
        this.drawEdges();
        targetEl?.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
      });
    }
  }

  setFocus(nodeId) {
    this.focusedId = nodeId;
    if (!this.tree) return;

    const connected = new Set();
    if (nodeId) {
      connected.add(nodeId);
      for (const e of this.tree.edges || []) {
        if (e.from === nodeId) connected.add(e.to);
        if (e.to === nodeId) connected.add(e.from);
      }
    }

    for (const [id, el] of this.nodeEls.entries()) {
      el.classList.toggle("is-focused", id === nodeId);
      el.classList.toggle("is-connected", Boolean(nodeId) && id !== nodeId && connected.has(id));
      el.classList.toggle("is-dimmed", Boolean(nodeId) && !connected.has(id));
    }

    if (this.svgEl) {
      this.svgEl.querySelectorAll("path").forEach((p) => {
        const active = !nodeId || p.dataset.from === nodeId || p.dataset.to === nodeId;
        p.classList.toggle("is-active", Boolean(nodeId) && active);
        p.classList.toggle("is-dimmed", Boolean(nodeId) && !active);
      });
    }
  }

  drawEdges() {
    if (!this.canvasEl || !this.svgEl || !this.tree) return;
    const cRect = this.canvasEl.getBoundingClientRect();
    if (cRect.width === 0 || cRect.height === 0) return;

    this.svgEl.setAttribute("viewBox", `0 0 ${cRect.width} ${cRect.height}`);
    this.svgEl.setAttribute("width", String(cRect.width));
    this.svgEl.setAttribute("height", String(cRect.height));
    this.svgEl.innerHTML = "";

    const genLayoutById = new Map((this.tree.generations || []).map((g) => [g.id, g.layout]));
    const nodeGenById = new Map((this.tree.nodes || []).map((n) => [n.id, n.generationId]));

    for (const edge of this.tree.edges || []) {
      const fromEl = this.nodeEls.get(edge.from);
      const toEl = this.nodeEls.get(edge.to);
      if (!fromEl || !toEl) continue;

      const sameGenChain =
        nodeGenById.get(edge.from) === nodeGenById.get(edge.to) &&
        genLayoutById.get(nodeGenById.get(edge.from)) === "chain";
      if (sameGenChain) continue; // already rendered with horizontal → arrow

      const a = fromEl.getBoundingClientRect();
      const b = toEl.getBoundingClientRect();
      const sameRow = Math.abs(a.top - b.top) < 28;

      let d = "";
      if (sameRow) {
        const leftBox = a.left < b.left ? a : b;
        const rightBox = a.left < b.left ? b : a;
        const x1 = leftBox.right - cRect.left;
        const y1 = leftBox.top + leftBox.height / 2 - cRect.top;
        const x2 = rightBox.left - cRect.left;
        const y2 = rightBox.top + rightBox.height / 2 - cRect.top;
        const cx = (x1 + x2) / 2;
        const lift = Math.min(22, Math.abs(x2 - x1) * 0.25);
        d = `M ${x1} ${y1} Q ${cx} ${Math.min(y1, y2) - lift} ${x2} ${y2}`;
      } else {
        const upper = a.top < b.top ? a : b;
        const lower = a.top < b.top ? b : a;
        const x1 = upper.left + upper.width / 2 - cRect.left;
        const y1 = upper.bottom - cRect.top;
        const x2 = lower.left + lower.width / 2 - cRect.left;
        const y2 = lower.top - cRect.top;
        const midY = (y1 + y2) / 2;
        d = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
      }

      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      path.setAttribute("class", `ft-edge ft-edge-${edge.type || "parent"}`);
      path.dataset.from = edge.from;
      path.dataset.to = edge.to;
      this.svgEl.appendChild(path);
    }
  }
}
