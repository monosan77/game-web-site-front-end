// 場面のページを組み立てる。ゲームのコードは書き換えず、まとめるときに、カメラを置きかえる1行だけを差し込む
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const FRONTEND_DIR = path.resolve(HERE, "../../../..");
const TOOLS = path.join(os.homedir(), ".cache/pikopla-film");
const NEEDS = ["ffmpeg-static@5", "esbuild@0", "@fontsource/dela-gothic-one@5", "@fontsource/zen-kaku-gothic-new@5"];

// まとめる道具・ffmpeg・字幕のフォント（どちらも SIL OFL）。はじめて使うときに取ってくる
export function tool(name) {
  const at = path.join(TOOLS, "node_modules", name);
  if (!existsSync(at)) {
    console.log("道具を用意しています…");
    execFileSync("npm", ["install", "--silent", "--no-audit", "--no-fund", "--prefix", TOOLS, ...NEEDS], { stdio: "inherit" });
  }
  return at;
}

function swapOnce(text, find, replace) {
  if (text.split(find).length !== 2) throw new Error(`battleScene.ts に差し込む場所が見つからない: ${find}`);
  return text.replace(find, replace);
}

export async function bundleScript(entry) {
  const esbuild = createRequire(import.meta.url)(tool("esbuild"));
  const result = await esbuild.build({
    entryPoints: [path.join(HERE, entry)],
    bundle: true,
    write: false,
    format: "iife",
    target: "es2022",
    alias: { "@": path.join(FRONTEND_DIR, "src") },
    nodePaths: [path.join(FRONTEND_DIR, "node_modules")],
    plugins: [
      {
        name: "film-camera",
        setup(build) {
          build.onLoad({ filter: /outpost\/scene\/battleScene\.ts$/ }, ({ path: file }) => {
            let text = readFileSync(file, "utf8");
            text = swapOnce(
              text,
              "    camera.updateMatrixWorld();\n\n    effects.halos.clear();",
              "    window.__film?.(camera, fog, texts.shakeTime > 0 && moved > 0 ? texts.shakeStrength * (texts.shakeTime / texts.shakeDuration) : 0);\n" +
                "    camera.updateMatrixWorld();\n\n    effects.halos.clear();",
            );
            // 画面の外の敵を知らせる矢印は、ゲームの操作のためのものなので出さない
            text = swapOnce(text, "    drawAlarms(battle, ctx);\n  };", "  };");
            // カメラが近いと、体力の棒が画面いっぱいに伸びるので、長さを止める
            text = swapOnce(text, "    const unit = unitSize();", "    const unit = Math.min(unitSize(), 62);");
            return { contents: text, loader: "ts" };
          });
        },
      },
    ],
  });
  return result.outputFiles[0].text.replaceAll("</script", "<\\/script");
}

export const bundle = async () =>
  `<!doctype html><meta charset="utf-8"><style>*{margin:0}#host{position:fixed;inset:0;overflow:hidden}</style><div id="host"></div><script>${await bundleScript("outpost-stage.ts")}</script>`;

export async function launch() {
  const { chromium } = createRequire(path.join(FRONTEND_DIR, "package.json"))("@playwright/test");
  return chromium.launch({
    // クラウドでは、入っている Chromium の場所を PW_CHROMIUM で渡す
    executablePath: process.env.PW_CHROMIUM,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
  });
}
