// Boost-X 20261223 entry guard, written in this session.
// The entry itself is the four quote posts on X named in POSTS.json.
// This program only validates that list and copies it, unchanged,
// into the output directory. Node standard library, no network.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";

function fail(message: string): never {
  console.error(`POSTS.json invalid: ${message}`);
  process.exit(1);
}

const raw = readFileSync(join(botDir, "POSTS.json"), "utf8");
let parsed: unknown;
try {
  parsed = JSON.parse(raw);
} catch {
  fail("not valid JSON");
}
if (typeof parsed !== "object" || parsed === null) {
  fail("top level is not an object");
}
const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts)) fail("posts is not an array");
if (posts.length < 1 || posts.length > 4) {
  fail(`expected 1 to 4 posts, found ${posts.length}`);
}

const statusPattern = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;
const handles = new Set<string>();
const ids = new Set<string>();
let previousId = 0n;
for (const item of posts) {
  if (typeof item !== "string") fail(`entry is not a string: ${String(item)}`);
  const match = statusPattern.exec(item);
  if (!match) fail(`not an X status URL: ${item}`);
  handles.add(match[1].toLowerCase());
  if (ids.has(match[2])) fail(`status ${match[2]} listed twice`);
  ids.add(match[2]);
  const numericId = BigInt(match[2]);
  if (numericId < previousId) {
    console.error("note: posts are not listed in posting order");
  }
  previousId = numericId;
}
if (handles.size !== 1) {
  fail(`posts come from ${handles.size} accounts, expected one`);
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "POSTS.json"), raw);
console.log(`ok: ${posts.length} posts from @${[...handles][0]} copied to ${outDir}`);
