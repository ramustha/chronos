import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const distDir = path.join(root, "dist");

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

const copyTargets = ["index.html", "css", "js", "data", "public"];
for (const rel of copyTargets) {
  const src = path.join(root, rel);
  const dst = path.join(distDir, rel);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required site asset: ${rel}`);
  }
  fs.cpSync(src, dst, { recursive: true });
}

// Disable Jekyll processing on GitHub Pages so files/folders serve as-is
fs.writeFileSync(path.join(distDir, ".nojekyll"), "", "utf8");
console.log("Built clean static site into dist/ (.nojekyll included)");
