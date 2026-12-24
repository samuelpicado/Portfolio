import * as here from './memories-here.js';
import * as server from './memories-server.js';
import { session } from './server.js';

// What the two of them add to the album from the web itself: in the server, the same
// for both, or in this browser when there is none.
//
// A memory is { id, date, title, text, favorite, width, height, origin } and its
// files: source, medium and small, and `live` or `video` if it moves. A file is a
// Blob when it is new and may be an address afterwards; null takes it away. One that
// is only a correction of a photo of the list has no files, and `gone` takes it away.

const place = async () => ((await session()).hasServer ? server : here);

export const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
export const readMemories = async () => (await place()).readMemories();
// `onProgress` hears how much has gone up, from 0 to 1. If it fails halfway, the error
// says in `kept` which ones are safe.
export const keepMemories = async (memories, onProgress) => (await place()).keepMemories(memories, onProgress);
export const dropMemory = async (id) => (await place()).dropMemory(id);
