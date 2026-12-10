import { createHash } from 'node:crypto';

export interface CreationLimitEntry {
  key: string;
  times: number[];
}

export interface CreationLimitStore {
  get(key: string): number[];
  put(entries: CreationLimitEntry[]): void;
}

export interface CreationLimitConfig {
  ROOMS_PER_DEVICE_PER_HOUR?: string;
  ROOMS_PER_IP_PER_HOUR?: string;
  ROOMS_PER_HOUR?: string;
}

export class CreationLimitError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const CREATION_WINDOW_MS = 3600000;

function limit(value: string | undefined, fallback: number) {
  const number = Number(value);

  return Number.isSafeInteger(number) && number > 0 && number <= 10000
    ? number
    : fallback;
}

/** Device IDs are resettable identifiers, not authentication or room permissions. */
export class CreationLimits {
  constructor(
    private store: CreationLimitStore,
    private config: CreationLimitConfig = {},
  ) {}

  consume(device: string, ip: string) {
    if (device && !/^[a-zA-Z0-9_-]{16,128}$/.test(device))
      throw new CreationLimitError(
        400,
        'Invalid device identifier. Restart the app and try again.',
      );

    const now = Date.now();
    const scopes = [
      {
        key: device ? `device:${device}` : `device-ip:${ip}`,
        max: limit(this.config.ROOMS_PER_DEVICE_PER_HOUR, 5),
      },
      { key: `ip:${ip}`, max: limit(this.config.ROOMS_PER_IP_PER_HOUR, 50) },
      { key: 'server', max: limit(this.config.ROOMS_PER_HOUR, 200) },
    ];
    const entries = scopes.map(({ key, max }) => {
      const digest = createHash('sha256').update(key).digest('hex');
      const times = this.store
        .get(digest)
        .filter((time) => time > now - CREATION_WINDOW_MS);

      if (times.length >= max)
        throw new CreationLimitError(
          429,
          'Room creation is temporarily limited. Please try again later.',
        );

      return { key: digest, times: [...times, now] };
    });

    // All scopes are checked before a single atomic write. Failed room attempts count.
    this.store.put(entries);
  }
}
