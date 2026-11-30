// Copies every chapter's card photos into the demo build.
// The game loads them from /stories/{id}/images/{file}, the same path the server uses.

import { cp, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";

const STORIES = new URL("../../stories/", import.meta.url);
const DIST = new URL("../dist/stories/", import.meta.url);

for (const entry of await readdir(STORIES, { withFileTypes: true })) {
  const images = new URL(`${entry.name}/images/`, STORIES);
  if (!entry.isDirectory() || !existsSync(images)) continue;
  await cp(images, new URL(`${entry.name}/images/`, DIST), { recursive: true });
  console.log(`Copied images of ${entry.name}`);
}
