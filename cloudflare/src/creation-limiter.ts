import { DurableObject } from 'cloudflare:workers';
import {
  CreationLimits,
  CreationLimitError,
  CREATION_WINDOW_MS,
} from '../../src/server/creation-limits.js';
import type { Env } from './env.js';

/** Persistent, global counters. The API is internal to the Worker. */
export class CreationLimiter extends DurableObject<Env> {
  private limits: CreationLimits;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    const sql = ctx.storage.sql;

    sql.exec(
      'CREATE TABLE IF NOT EXISTS creation_limits (key TEXT PRIMARY KEY, times TEXT NOT NULL, expires INTEGER NOT NULL)',
    );
    sql.exec(
      'CREATE INDEX IF NOT EXISTS creation_expiry ON creation_limits(expires)',
    );
    this.limits = new CreationLimits(
      {
        get(key) {
          const row = sql
            .exec<{ times: string }>(
              'SELECT times FROM creation_limits WHERE key = ? AND expires > ?',
              key,
              Date.now(),
            )
            .toArray()[0];

          return row ? JSON.parse(row.times) : [];
        },
        put(entries) {
          ctx.storage.transactionSync(() => {
            sql.exec(
              'DELETE FROM creation_limits WHERE expires <= ?',
              Date.now(),
            );

            for (const { key, times } of entries)
              sql.exec(
                'INSERT OR REPLACE INTO creation_limits VALUES (?, ?, ?)',
                key,
                JSON.stringify(times),
                Date.now() + CREATION_WINDOW_MS,
              );
          });
        },
      },
      env,
    );
  }

  consume(device: string, ip: string) {
    try {
      this.limits.consume(device, ip);

      return { ok: true as const };
    } catch (error) {
      if (!(error instanceof CreationLimitError)) throw error;

      return { ok: false as const, status: error.status, error: error.message };
    }
  }
}
