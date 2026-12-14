#!/usr/bin/env node
// Drive one hike-planner chat flow and write proof under HIKE_PROOF_DIR.
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const playwrightTest = realpathSync(
  path.join(root, "ui/node_modules/@playwright/test/package.json"),
);
const require = createRequire(playwrightTest);
const { chromium } = require("playwright");

function arg(name, fallback) {
  const index = process.argv.indexOf(name);
  if (index === -1 || !process.argv[index + 1]) return fallback;
  return process.argv[index + 1];
}

const uiUrl = process.env.HIKE_UI_URL || "http://127.0.0.1:3000";
const proofDir = process.env.HIKE_PROOF_DIR || "/tmp/hike-planner-proof";
const starter = arg("--starter", "Day hike near Boulder this Saturday");
const followUp = arg("--follow-up", "");
const timeout = Number(arg("--timeout-ms", "120000"));

await mkdir(proofDir, { recursive: true });

const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(uiUrl, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Hike planner" }).waitFor();
  await page.screenshot({ path: path.join(proofDir, "01-landing.png"), fullPage: true });

  await page.getByRole("button", { name: starter }).click();
  await page.getByText("Hike plan for", { exact: false }).waitFor({ timeout });
  const afterStarter = await page.locator("body").innerText();
  if (!afterStarter.includes("Boulder")) {
    throw new Error("starter reply did not mention Boulder");
  }
  if (afterStarter.includes("Tell me a city or park name")) {
    throw new Error("starter reply asked for a city");
  }
  await page.screenshot({ path: path.join(proofDir, "02-starter-reply.png"), fullPage: true });

  if (followUp) {
    await page.getByRole("textbox", { name: "Hike request" }).fill(followUp);
    await page.getByRole("button", { name: "Send" }).click();
    await page.getByText("When: tomorrow", { exact: false }).waitFor({ timeout });
    const afterFollowUp = await page.locator("body").innerText();
    if (!afterFollowUp.includes("Boulder")) {
      throw new Error("follow-up reply dropped Boulder");
    }
    if (afterFollowUp.includes("Tell me a city or park name")) {
      throw new Error("follow-up asked for a city");
    }
    await page.screenshot({
      path: path.join(proofDir, "03-follow-up-reply.png"),
      fullPage: true,
    });
    await writeFile(
      path.join(proofDir, "follow-up.txt"),
      afterFollowUp,
      "utf8",
    );
  }

  await writeFile(path.join(proofDir, "starter.txt"), afterStarter, "utf8");
  console.log(`drive: wrote proof in ${proofDir}`);
} finally {
  await browser.close();
}
