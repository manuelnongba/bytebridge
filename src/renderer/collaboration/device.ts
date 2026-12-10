const temporary = new WeakMap<object, Map<string, string>>();

/** A random per-profile, per-server identifier for creation limits, not identity. */
export function deviceId(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  server: string,
): string {
  const key = `bytebridge-device:${server}`;

  try {
    const saved = storage.getItem(key);

    if (saved && /^[a-zA-Z0-9_-]{16,128}$/.test(saved)) return saved;
  } catch {
    /* Use an in-memory ID when local storage is unavailable. */
  }

  const values = temporary.get(storage) || new Map<string, string>();
  const id = values.get(server) || crypto.randomUUID();

  values.set(server, id);
  temporary.set(storage, values);

  try {
    storage.setItem(key, id);
  } catch {
    /* Room creation remains available for this app session. */
  }

  return id;
}
