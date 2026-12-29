import { readFileSync } from 'node:fs';

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPlatformProxy, unstable_readConfig } from 'wrangler';

import worker, { deleteOld, KEEP_DAYS, MOST_A_DAY, MOST_BYTES, reportNumber, type ReportsEnv } from './reports';

const CONFIG = new URL('./wrangler.jsonc', import.meta.url).pathname;
const CRASH = `FlintTrade report: 1A2B-3C4D-5E6F-7A8B
Version: 0.1.0-beta.2
System: linux, x86_64
What: a crash in the desk
Where in the code: crates/view/src/agent.rs:7
`;
const PROBLEM = `FlintTrade report: 0000-1111-2222-3333
Version: 0.1.0
System: windows, x86_64
What: a problem
Screen: Sign-in
Error: order_rule_blocked
Broker: Kotak Neo
Broker's error: 503
Mode: Practice

The chart went blank.

It came back after a restart. ₹ and हिन्दी are fine.
`;

let env: ReportsEnv;
let stop: () => Promise<void>;

beforeAll(async () => {
  // Cloudflare's own database engine, on this computer and empty.
  const proxy = await getPlatformProxy<{ DB: ReportsEnv['DB'] }>({ configPath: CONFIG, persist: false });
  env = { DB: proxy.env.DB, FLOOD: { limit: async () => ({ success: true }) } };
  stop = proxy.dispose;
  const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8').replace(/--.*$/gm, '');
  for (const statement of schema.split(';').filter((part) => part.trim())) await env.DB.prepare(statement).run();
}, 30_000);

afterAll(() => stop?.());

beforeEach(async () => {
  await env.DB.prepare('DELETE FROM reports').run();
  await env.DB.prepare('DELETE FROM days').run();
});

function post(body: BodyInit, headers: HeadersInit = {}): Promise<Response> {
  return worker.fetch(new Request('https://reports.example/', { method: 'POST', body, headers }), env);
}

async function one(sql: string): Promise<Record<string, unknown> | null> {
  return env.DB.prepare(sql).first();
}

describe('the page that receives problem reports', () => {
  it('keeps exactly the text and the date, and nothing about the sender', async () => {
    const response = await post(PROBLEM, { 'CF-Connecting-IP': '203.0.113.9', 'User-Agent': 'someone' });

    expect(response.status).toBe(201);
    expect(await one('SELECT * FROM reports')).toEqual({
      number: '0000-1111-2222-3333',
      day: new Date().toISOString().slice(0, 10),
      report: PROBLEM,
    });
  });

  it('takes the same report twice and keeps it once', async () => {
    expect((await post(CRASH)).status).toBe(201);
    expect((await post(CRASH)).status).toBe(200);
    expect(await one('SELECT count(*) AS kept FROM reports')).toEqual({ kept: 1 });
    expect(await one('SELECT reports FROM days')).toEqual({ reports: 1 });
  });

  it.each([
    ['nothing', ''],
    ['other text', 'Buy cheap watches'],
    ['a report without its version', CRASH.replace(/Version.*\n/, '')],
    ['a line the app does not write', CRASH.replace('What:', 'Account: AB1234\nWhat:')],
    ['the same line twice', CRASH.replace('What: a crash in the desk', 'What: a problem\nWhat: a problem')],
    ['a wrong number', CRASH.replace('1A2B', 'zzzz')],
    ['too much text', `${CRASH}\n${'a'.repeat(MOST_BYTES)}\n`],
    ['bytes that are not text', new Uint8Array([0xff, 0xfe, 0x00])],
  ])('refuses %s', async (_what, body) => {
    expect((await post(body)).status).toBe(400);
    expect(await one('SELECT count(*) AS kept FROM reports')).toEqual({ kept: 0 });
  });

  it('reads the number of every kind of report', () => {
    expect(reportNumber(CRASH)).toBe('1A2B-3C4D-5E6F-7A8B');
    expect(reportNumber(PROBLEM)).toBe('0000-1111-2222-3333');
  });

  it('stops at the most it takes in a day', async () => {
    const today = new Date().toISOString().slice(0, 10);
    await env.DB.prepare('INSERT INTO days VALUES (?, ?)').bind(today, MOST_A_DAY - 1).run();
    expect((await post(CRASH)).status).toBe(201);
    expect((await post(PROBLEM)).status).toBe(429);
    expect(await one('SELECT count(*) AS kept FROM reports')).toEqual({ kept: 1 });
  });

  it('counts everybody together, never by address', async () => {
    const limit = vi.fn(async () => ({ success: false }));
    const response = await worker.fetch(
      new Request('https://reports.example/', { method: 'POST', body: CRASH }),
      { ...env, FLOOD: { limit } },
    );
    expect(response.status).toBe(429);
    expect(limit).toHaveBeenCalledWith({ key: 'everyone' });
  });

  it('deletes a report once it is 90 days old', async () => {
    const now = new Date('2027-04-01T20:47:00Z');
    const before = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString().slice(0, 10);
    for (const [number, days] of [['old', KEEP_DAYS], ['young', KEEP_DAYS - 1]] as const) {
      await env.DB.prepare('INSERT INTO reports VALUES (?, ?, ?)').bind(number, before(days), 'x').run();
      await env.DB.prepare('INSERT INTO days VALUES (?, 1)').bind(before(days)).run();
    }
    await deleteOld(env, now);
    expect(await one('SELECT group_concat(number) AS left FROM reports')).toEqual({ left: 'young' });
    expect(await one('SELECT count(*) AS left FROM days')).toEqual({ left: 1 });
  });

  it('says so when the report could not be kept, without logging it', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const DB = { prepare: () => { throw new Error('D1 is away'); } };
    const response = await worker.fetch(
      new Request('https://reports.example/', { method: 'POST', body: CRASH }),
      { ...env, DB },
    );
    expect(response.status).toBe(503);
    expect(log.mock.calls).toEqual([[JSON.stringify({ event: 'report.not_kept', error: 'D1 is away' })]]);
    log.mockRestore();
  });

  it('gives nothing back', async () => {
    await post(CRASH);
    const read = await worker.fetch(new Request('https://reports.example/'), env);
    expect(read.status).toBe(405);
    expect(await read.text()).not.toContain('1A2B');
    expect((await worker.fetch(new Request('https://reports.example/reports'), env)).status).toBe(404);
  });

  it('keeps Cloudflare\'s request log and traces off, as they hold the address', () => {
    const { observability } = unstable_readConfig({ config: CONFIG });
    expect(observability?.logs?.invocation_logs).toBe(false);
    expect(observability?.traces?.enabled).toBe(false);
  });
});
