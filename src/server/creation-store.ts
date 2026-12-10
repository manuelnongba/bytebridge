import { existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import path from 'node:path';
import { CREATION_WINDOW_MS } from './creation-limits.js';
import type { CreationLimitStore } from './creation-limits.js';

export function fileCreationStore(directory: string): CreationLimitStore {
  const filename = path.join(directory, 'creation-limits.json');
  let records = new Map<string, number[]>(
    existsSync(filename) ? JSON.parse(readFileSync(filename, 'utf8')) : [],
  );

  return {
    get: (key) => records.get(key) || [],
    put(entries) {
      const cutoff = Date.now() - CREATION_WINDOW_MS;
      const next = new Map(
        [...records].filter(([, times]) => times.some((time) => time > cutoff)),
      );

      for (const { key, times } of entries) next.set(key, times);

      writeFileSync(`${filename}.tmp`, JSON.stringify([...next]), {
        mode: 0o600,
      });
      renameSync(`${filename}.tmp`, filename);
      records = next;
    },
  };
}
