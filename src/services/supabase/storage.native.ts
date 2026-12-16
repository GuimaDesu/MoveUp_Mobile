import * as SecureStore from 'expo-secure-store';

type Manifest = { version: string; count: number };
const chunkLength = 400; // Even four-byte Unicode stays below the historical 2 KB iOS limit.
let pendingWrite: Promise<void> = Promise.resolve();

function manifestKey(key: string) { return `${key}_manifest`; }
function chunkKey(key: string, version: string, index: number) { return `${key}_${version}_${index}`; }

async function readManifest(key: string): Promise<Manifest | null> {
  const raw = await SecureStore.getItemAsync(manifestKey(key));
  if (!raw) return null;
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== 'object' || !('version' in value) || !('count' in value)
    || typeof value.version !== 'string' || typeof value.count !== 'number'
    || !/^[0-9a-z]+$/.test(value.version) || !Number.isInteger(value.count) || value.count < 1 || value.count > 64) {
    throw new Error('Stored session manifest is invalid.');
  }
  return value as Manifest;
}

function serializeWrite(operation: () => Promise<void>): Promise<void> {
  const next = pendingWrite.then(operation);
  pendingWrite = next.catch(() => undefined);
  return next;
}

// Native errors propagate. No unencrypted fallback is used for refresh tokens.
export const authStorage = {
  async getItem(key: string): Promise<string | null> {
    await pendingWrite;
    const manifest = await readManifest(key);
    if (!manifest) return null;
    const chunks: string[] = [];
    for (let index = 0; index < manifest.count; index += 1) {
      const chunk = await SecureStore.getItemAsync(chunkKey(key, manifest.version, index));
      if (chunk === null) throw new Error('Stored session is incomplete.');
      chunks.push(chunk);
    }
    return chunks.join('');
  },
  setItem(key: string, value: string): Promise<void> {
    return serializeWrite(async () => {
      const old = await readManifest(key);
      const characters = Array.from(value);
      const chunks: string[] = [];
      for (let index = 0; index < characters.length; index += chunkLength) chunks.push(characters.slice(index, index + chunkLength).join(''));
      if (chunks.length < 1 || chunks.length > 64) throw new Error('Session is too large for secure storage.');
      const version = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
      for (let index = 0; index < chunks.length; index += 1) await SecureStore.setItemAsync(chunkKey(key, version, index), chunks[index]);
      await SecureStore.setItemAsync(manifestKey(key), JSON.stringify({ version, count: chunks.length }));
      if (old) for (let index = 0; index < old.count; index += 1) {
        await SecureStore.deleteItemAsync(chunkKey(key, old.version, index)).catch(() => undefined);
      }
    });
  },
  removeItem(key: string): Promise<void> {
    return serializeWrite(async () => {
      const old = await readManifest(key);
      await SecureStore.deleteItemAsync(manifestKey(key));
      if (old) for (let index = 0; index < old.count; index += 1) {
        await SecureStore.deleteItemAsync(chunkKey(key, old.version, index));
      }
    });
  },
};
