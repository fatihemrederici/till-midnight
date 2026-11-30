// Exports the chapters from the running server into static files for the demo build.
// The demo has no server, so it reads these files instead of GET /stories.
// Run it after changing a chapter, with the server running (./dev.sh):
//   npm run export:demo

import { mkdir, writeFile } from "node:fs/promises";

// The local server that merges rules and translations.
const SERVER = process.env.SERVER ?? "http://localhost:8080";
// Where the demo build finds the chapters.
const OUT = new URL("../public/demo/", import.meta.url);

// Reads JSON from the server and stops with a clear message if it is not running.
async function get(path) {
  let response;
  try {
    response = await fetch(SERVER + path);
  } catch {
    throw new Error(`Cannot reach ${SERVER}. Start the server first, for example with ./dev.sh`);
  }
  if (!response.ok) throw new Error(`${path} returned ${response.status}`);
  return response.json();
}

// Writes pretty JSON so changes are easy to read in a diff.
async function save(path, value) {
  const url = new URL(path, OUT);
  await mkdir(new URL(".", url), { recursive: true });
  await writeFile(url, JSON.stringify(value, null, 2) + "\n");
}

const chapters = await get("/stories");
await save("stories.json", chapters);
for (const chapter of chapters) {
  await save(`stories/${chapter.id}.json`, await get(`/stories/${chapter.id}`));
  console.log(`Exported ${chapter.id}`);
}
