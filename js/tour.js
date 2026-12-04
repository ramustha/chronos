import { t } from "./i18n.js";

const STORAGE_KEY = "chronos-tour-seen-v1";

const TOUR_STEPS = [
  { selector: "#topic-select", titleKey: "tour1Title", bodyKey: "tour1Body" },
  { selector: ".mode-tabs", titleKey: "tour2Title", bodyKey: "tour2Body" },
  { selector: "#confidence-pills", titleKey: "tour3Title", bodyKey: "tour3Body", visualType: "confidence" },
  { selector: "#story-feed .story-card", titleKey: "tour4Title", bodyKey: "tour4Body", visualType: "story" },
  { selector: ".story-footer-controls", titleKey: "tour5Title", bodyKey: "tour5Body" },
  { selector: "#map2d-container", titleKey: "tour6Title", bodyKey: "tour6Body", visualType: "map" },
  { selector: ".map-corner-controls", titleKey: "tour7Title", bodyKey: "tour7Body" },
  { selector: "#edit-topic-btn", titleKey: "tour8Title", bodyKey: "tour8Body" },
  { selector: "#guide-btn", titleKey: "tour9Title", bodyKey: "tour9Body" }
];

function buildStepVisual(visualType, lang) {
  if (!visualType) return null;

  const wrap = document.createElement("div");
  wrap.className = "tour-visual";

  if (visualType === "confidence") {
    const items = [
      { cls: "shape-conf-0", color: "var(--conf-0)", labelKey: "guideLegendConf0Label" },
      { cls: "shape-conf-1", color: "var(--conf-1)", labelKey: "guideLegendConf1Label" },
      { cls: "shape-conf-2", color: "var(--conf-2)", labelKey: "guideLegendConf2Label" }
    ];
    for (const item of items) {
      const chip = document.createElement("span");
      chip.className = "tour-visual-chip";
      const shape = document.createElement("i");
      shape.className = `pill-shape ${item.cls}`;
      shape.style.setProperty("--shape-color", item.color);
      const label = document.createElement("span");
      label.textContent = t(lang, item.labelKey);
      chip.append(shape, label);
      wrap.appendChild(chip);
    }
    return wrap;
  }

  if (visualType === "story") {
    const person = document.createElement("span");
    person.className = "guide-inline-sample";
    person.textContent = t(lang, "guideLegendInlineSample");

    const locator = document.createElement("span");
    locator.className = "source-locator-badge";
    locator.textContent = "QS 96:1–5";

    const verify = document.createElement("span");
    verify.className = "source-verify-tag";
    verify.textContent = t(lang, "sourceNeedsVerify");

    wrap.append(person, locator, verify);
    return wrap;
  }

  if (visualType === "map") {
    const lines = [
      { cls: "key-active", labelKey: "lineTimeline" },
      { cls: "key-cause", labelKey: "lineCause" },
      { cls: "key-related", labelKey: "lineRelated" }
    ];
    for (const line of lines) {
      const chip = document.createElement("span");
      chip.className = "tour-visual-chip";
      const swatch = document.createElement("i");
      swatch.className = `key-swatch ${line.cls}`;
      const label = document.createElement("span");
      label.textContent = t(lang, line.labelKey);
      chip.append(swatch, label);
      wrap.appendChild(chip);
    }
    const city = document.createElement("span");
    city.className = "guide-city-sample";
    city.textContent = "10";
    wrap.appendChild(city);
    return wrap;
  }

  return null;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export class GuidedTour {
  constructor({ getLang, onEnsureStoryView }) {
    this.getLang = getLang;
    this.onEnsureStoryView = onEnsureStoryView;
    this.active = false;
    this.stepIdx = 0;
    this.root = null;
    this.spotlight = null;
    this.popover = null;
    this.resumePill = null;
    this.onResize = () => {
      if (this.active) this.positionStep();
    };
    this.onKeyDown = (e) => {
      if (!this.active) return;
      if (e.key === "Escape") {
        e.preventDefault();
        this.pause();
      } else if (e.key === "ArrowRight" || (e.key === "Enter" && document.activeElement?.tagName !== "BUTTON")) {
        e.preventDefault();
        this.next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        this.prev();
      }
    };
  }

  shouldAutoStart() {
    try {
      return !localStorage.getItem(STORAGE_KEY);
    } catch {
      return false;
    }
  }

  start(fromStep = 0) {
    if (this.onEnsureStoryView) this.onEnsureStoryView();
    this.active = true;
    this.stepIdx = clamp(fromStep, 0, TOUR_STEPS.length - 1);
    this.ensureDom();
    this.hideResumePill();
    this.root.classList.remove("hidden");
    window.addEventListener("resize", this.onResize);
    window.addEventListener("keydown", this.onKeyDown, true);
    requestAnimationFrame(() => this.renderStep());
  }

  resume() {
    this.start(this.stepIdx);
  }

  pause() {
    this.active = false;
    if (this.root) this.root.classList.add("hidden");
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("keydown", this.onKeyDown, true);
    this.showResumePill();
  }

  finish() {
    this.active = false;
    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // ignore storage restrictions
    }
    if (this.root) this.root.classList.add("hidden");
    this.hideResumePill();
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("keydown", this.onKeyDown, true);
  }

  refreshLang() {
    if (this.active) {
      this.renderStep();
    } else if (this.resumePill && !this.resumePill.classList.contains("hidden")) {
      this.showResumePill();
    }
  }

  showResumePill() {
    const lang = this.getLang();
    if (!this.resumePill) {
      const pill = document.createElement("div");
      pill.className = "tour-resume-pill hidden";
      document.body.appendChild(pill);
      this.resumePill = pill;
    }
    this.resumePill.innerHTML = "";
    const resumeBtn = document.createElement("button");
    resumeBtn.type = "button";
    resumeBtn.className = "tour-resume-btn";
    resumeBtn.textContent = t(lang, "tourResumeBtn", {
      current: this.stepIdx + 1,
      total: TOUR_STEPS.length
    });
    resumeBtn.addEventListener("click", () => this.resume());

    const dismissBtn = document.createElement("button");
    dismissBtn.type = "button";
    dismissBtn.className = "tour-resume-dismiss";
    dismissBtn.title = t(lang, "tourSkip");
    dismissBtn.setAttribute("aria-label", t(lang, "tourSkip"));
    dismissBtn.textContent = "×";
    dismissBtn.addEventListener("click", () => this.finish());

    this.resumePill.append(resumeBtn, dismissBtn);
    this.resumePill.classList.remove("hidden");
  }

  hideResumePill() {
    if (this.resumePill) this.resumePill.classList.add("hidden");
  }

  next() {
    if (this.stepIdx >= TOUR_STEPS.length - 1) {
      this.finish();
      return;
    }
    this.stepIdx += 1;
    this.renderStep();
  }

  prev() {
    if (this.stepIdx <= 0) return;
    this.stepIdx -= 1;
    this.renderStep();
  }

  ensureDom() {
    if (this.root) return;

    const root = document.createElement("div");
    root.className = "tour-layer hidden";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");

    const clickCatcher = document.createElement("div");
    clickCatcher.className = "tour-catcher";
    clickCatcher.addEventListener("click", () => this.pause());

    const spotlight = document.createElement("div");
    spotlight.className = "tour-spotlight";

    const popover = document.createElement("div");
    popover.className = "tour-popover";

    root.append(clickCatcher, spotlight, popover);
    document.body.appendChild(root);

    this.root = root;
    this.spotlight = spotlight;
    this.popover = popover;
  }

  getCurrentTarget() {
    const step = TOUR_STEPS[this.stepIdx];
    const el = document.querySelector(step.selector);
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return el;
  }

  renderStep() {
    const lang = this.getLang();
    const step = TOUR_STEPS[this.stepIdx];
    const target = this.getCurrentTarget();

    if (target && target.closest("#story-scroll")) {
      target.scrollIntoView({ behavior: "auto", block: "nearest" });
    }

    const isFirst = this.stepIdx === 0;
    const isLast = this.stepIdx === TOUR_STEPS.length - 1;

    this.popover.innerHTML = "";

    const top = document.createElement("div");
    top.className = "tour-top";
    const counter = document.createElement("span");
    counter.className = "tour-counter";
    counter.textContent = `${this.stepIdx + 1} / ${TOUR_STEPS.length}`;
    const skipBtn = document.createElement("button");
    skipBtn.type = "button";
    skipBtn.className = "text-btn";
    skipBtn.textContent = t(lang, "tourSkip");
    skipBtn.addEventListener("click", () => this.finish());
    top.append(counter, skipBtn);

    const title = document.createElement("h3");
    title.className = "tour-title";
    title.textContent = t(lang, step.titleKey);

    const body = document.createElement("p");
    body.className = "tour-body";
    body.textContent = t(lang, step.bodyKey);

    const visual = buildStepVisual(step.visualType, lang);

    const dots = document.createElement("div");
    dots.className = "tour-dots";
    TOUR_STEPS.forEach((_, idx) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = `tour-dot ${idx === this.stepIdx ? "is-active" : ""}`;
      dot.setAttribute("aria-label", `Step ${idx + 1}`);
      dot.addEventListener("click", () => {
        this.stepIdx = idx;
        this.renderStep();
      });
      dots.appendChild(dot);
    });

    const footer = document.createElement("div");
    footer.className = "tour-footer";
    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "step-btn";
    backBtn.textContent = t(lang, "tourPrev");
    backBtn.disabled = isFirst;
    backBtn.addEventListener("click", () => this.prev());

    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "step-btn step-btn-primary";
    nextBtn.textContent = t(lang, isLast ? "tourDone" : "tourNext");
    nextBtn.addEventListener("click", () => this.next());

    footer.append(backBtn, dots, nextBtn);
    if (visual) {
      this.popover.append(top, title, body, visual, footer);
    } else {
      this.popover.append(top, title, body, footer);
    }

    this.positionStep();
    nextBtn.focus();
  }

  positionStep() {
    const target = this.getCurrentTarget();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 6;

    if (!target) {
      this.spotlight.style.opacity = "0";
      this.popover.style.left = `${Math.max(16, (vw - 340) / 2)}px`;
      this.popover.style.top = `${Math.max(24, (vh - 220) / 2)}px`;
      return;
    }

    const r = target.getBoundingClientRect();
    // Clamp spotlight inside viewport (useful for full map container)
    const sx = clamp(r.left - pad, 6, vw - 24);
    const sy = clamp(r.top - pad, 6, vh - 24);
    const sw = clamp(r.width + pad * 2, 24, vw - sx - 6);
    const sh = clamp(r.height + pad * 2, 24, vh - sy - 6);

    this.spotlight.style.opacity = "1";
    this.spotlight.style.left = `${sx}px`;
    this.spotlight.style.top = `${sy}px`;
    this.spotlight.style.width = `${sw}px`;
    this.spotlight.style.height = `${sh}px`;

    const popW = Math.min(380, vw - 28);
    this.popover.style.width = `${popW}px`;
    const popH = this.popover.offsetHeight || 200;

    let left = sx;
    let top = sy + sh + 14;

    // If not enough room below, try above; if tall element (like map), place cleanly inside bottom-center
    if (top + popH > vh - 16) {
      if (sy - popH - 14 >= 16) {
        top = sy - popH - 14;
      } else {
        top = clamp(sy + 24, 16, vh - popH - 16);
        left = sx + sw > vw - 30 ? sx + 20 : sx + sw + 14;
      }
    }

    left = clamp(left, 14, vw - popW - 14);
    top = clamp(top, 14, vh - popH - 14);

    this.popover.style.left = `${left}px`;
    this.popover.style.top = `${top}px`;
  }
}
