// Boost X entry for the 2026-12-10 20:00 UTC round.
// The scored artifact is POSTS.json: four quote posts on X, each tied to a
// different @makefunai pool post. This program validates that list and
// copies it to the output directory exactly as written, so two runs in the
// grader sandbox produce identical bytes.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const raw = readFileSync(join(botDir, "POSTS.json"), "utf8");
const parsed: unknown = JSON.parse(raw);

if (
  typeof parsed !== "object" ||
  parsed === null ||
  !("posts" in parsed) ||
  !Array.isArray((parsed as { posts: unknown }).posts)
) {
  throw new Error("POSTS.json must hold an object with a posts array");
}

const posts = (parsed as { posts: unknown[] }).posts;
if (posts.length < 1 || posts.length > 4) {
  throw new Error(`expected 1 to 4 posts, found ${posts.length}`);
}

// Every entry must be a plain X status address, all from one account, with
// no post named twice. Catching a malformed list here keeps a typo in
// POSTS.json from turning into a refused entry on the server.
const statusPattern = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;
const seenIds = new Set<string>();
let handle: string | null = null;
for (const post of posts) {
  if (typeof post !== "string") {
    throw new Error("every post must be a string address");
  }
  const match = statusPattern.exec(post);
  if (match === null) {
    throw new Error(`not an X status address: ${post}`);
  }
  if (handle === null) {
    handle = match[1];
  } else if (match[1] !== handle) {
    throw new Error(`posts must share one account, saw ${handle} and ${match[1]}`);
  }
  if (seenIds.has(match[2])) {
    throw new Error(`post ${match[2]} is named twice`);
  }
  seenIds.add(match[2]);
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "POSTS.json"), raw);
