import * as here from './memories-here.js';
import * as server from './memories-server.js';
import { session } from './server.js';

const place = async () => ((await session()).hasServer ? server : here);

export const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
export const readMemories = async () => (await place()).readMemories();
export const keepMemories = async (memories, onProgress) => (await place()).keepMemories(memories, onProgress);
export const dropMemory = async (id) => (await place()).dropMemory(id);
