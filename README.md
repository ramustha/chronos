# Chronos — Interactive 2D Historical Map, Timeline & Biography Atlas

Chronos is a topic-agnostic web application for studying history through a synchronized **Split-Screen Story & 2D Map**, a compact **Timeline & Causes** overview, dedicated **Long-Form History Detail** pages, and connected **Person Biographies** — with full **Indonesian (`ID`) & English (`EN`)** support and transparent source-confidence levels.

All historical content is stored cleanly in Git under `content/` (Git-as-CMS) so every addition or correction goes through **Pull Request review** and automated CI validation.

## Quick Start
```bash
npm run check   # Validate content/, schemas, EN/ID parity, and compile public/data/
npm run dev     # Serve locally at http://localhost:8765
```

## Built-in Topics
1. **Kehidupan Nabi Muhammad ﷺ / Life of Prophet Muhammad ﷺ** (`c. 570–632 CE`, 23 events, 33 dedicated biographies)
2. **Perjalanan Ibnu Batutah / Travels of Ibn Battuta** (`c. 1325–1354 CE`, 8 events, 6 biographies)
3. **Tonggak Eksplorasi Antariksa / Milestones of Space Exploration** (`1957–2023 CE`, 6 events, 13 biographies)

## Create & Edit Content (PR Workflow)
- Use the built-in **Studio (`Buat / Edit`)** directly in the web app to draft Events, Long Stories, People Biographies, Places, or Sources, preview them live, and generate PR-ready files for `ramustha/chronos`.
- See [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) and [docs/SCHEMA.md](docs/SCHEMA.md) for the complete authoring & PR review guidelines.
