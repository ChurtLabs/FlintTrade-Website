/**
 * The Worker that receives FlintTrade's problem and crash reports.
 *
 * It takes the plain text the user was shown, keeps it for 90 days and gives
 * nothing back. It never reads who sent a report: no address, header or
 * cookie is looked at, kept or logged, and only the date is written down.
 * The text comes from crates/report in FlintTrade; anything that does not
 * look like it is refused.
 */

export const KEEP_DAYS = 90;
export const MOST_A_DAY = 1000;
/** The app's longest note is about 5 KB once the words it took out are marked. */
export const MOST_BYTES = 8 * 1024;

interface Statement {
  bind(...values: unknown[]): Statement;
  run(): Promise<{ meta: { changes: number } }>;
  first(): Promise<Record<string, unknown> | null>;
}

/** The parts of wrangler.jsonc's bindings this uses. */
export interface ReportsEnv {
  DB: { prepare(sql: string): Statement };
  FLOOD: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

const FIRST_LINE = /^FlintTrade report: ((?:[0-9A-F]{4}-){3}[0-9A-F]{4})$/;
/** The lines that may follow, in the order the app writes them. */
const LINES = [
  /^Version: [0-9A-Za-z.+-]{1,40}$/,
  /^System: [a-z0-9_]{1,20}, [a-z0-9_]{1,20}$/,
  /^What: (?:a problem|a crash in the (?:desk|engine))$/,
  /^Where in the code: [A-Za-z0-9/._+: -]{1,160}$/,
  /^Screen: [A-Za-z -]{1,40}$/,
  /^Error: [a-z_]{1,60}$/,
  /^Broker: [A-Za-z ]{1,40}$/,
  /^Broker's error: [A-Za-z0-9_-]{1,60}$/,
  /^Mode: (?:Practice|Live)$/,
];
/** The app always writes the version, the system and what happened. */
const ALWAYS = 3;

/** The report's number, or null when this is not a report. */
export function reportNumber(text: string): string | null {
  // The user's note, when there is one, comes after an empty line.
  const [first, ...rest] = text.split('\n\n', 1)[0].replace(/\n$/, '').split('\n');
  const number = FIRST_LINE.exec(first)?.[1];
  if (!number) return null;

  let at = 0;
  for (const [index, line] of rest.entries()) {
    const found = LINES.findIndex((shape, position) => position >= at && shape.test(line));
    if (found < 0 || (index < ALWAYS && found !== index)) return null;
    at = found + 1;
  }
  return rest.length >= ALWAYS ? number : null;
}

/** The body as text, or null once it is too long or is not UTF-8. */
async function bodyText(request: Request): Promise<string | null> {
  if (!request.body) return null;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const reader = request.body.getReader();
  let text = '';
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return text + decoder.decode();
      size += value.byteLength;
      if (size > MOST_BYTES) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  }
}

function answer(status: number, text: string, headers: HeadersInit = {}): Response {
  return new Response(`${text}\n`, {
    status,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });
}

function day(now: Date): string {
  return now.toISOString().slice(0, 10);
}

async function receive(request: Request, env: ReportsEnv): Promise<Response> {
  // One count for everybody: a count for each sender would need their address.
  if (!(await env.FLOOD.limit({ key: 'everyone' })).success) {
    return answer(429, 'Too many reports right now. Try again later.', { 'Retry-After': '60' });
  }
  const text = await bodyText(request);
  const number = text === null ? null : reportNumber(text);
  if (number === null) return answer(400, 'This is not a FlintTrade report.');

  // The app sends again when it did not hear the first answer.
  if (await env.DB.prepare('SELECT 1 FROM reports WHERE number = ?').bind(number).first()) {
    return answer(200, 'Received.');
  }
  const today = day(new Date());
  const counted = await env.DB.prepare(
    'INSERT INTO days (day, reports) VALUES (?, 1) ON CONFLICT (day) DO UPDATE SET reports = reports + 1 WHERE reports < ?',
  )
    .bind(today, MOST_A_DAY)
    .run();
  if (counted.meta.changes === 0) {
    return answer(429, 'Too many reports today. Try again tomorrow.', { 'Retry-After': '3600' });
  }
  await env.DB.prepare('INSERT OR IGNORE INTO reports (number, day, report) VALUES (?, ?, ?)')
    .bind(number, today, text)
    .run();
  return answer(201, 'Received.');
}

/** Deletes the reports that are KEEP_DAYS old. */
export async function deleteOld(env: ReportsEnv, now: Date): Promise<void> {
  const last = day(new Date(now.getTime() - KEEP_DAYS * 24 * 60 * 60 * 1000));
  await env.DB.prepare('DELETE FROM reports WHERE day <= ?').bind(last).run();
  await env.DB.prepare('DELETE FROM days WHERE day <= ?').bind(last).run();
}

const worker = {
  async fetch(request: Request, env: ReportsEnv): Promise<Response> {
    if (new URL(request.url).pathname !== '/') return answer(404, 'Not found.');
    if (request.method !== 'POST') {
      return answer(405, 'FlintTrade sends its problem reports here. There is nothing to read.', { Allow: 'POST' });
    }
    try {
      return await receive(request, env);
    } catch (error) {
      // What went wrong here, and nothing about the report.
      console.error(JSON.stringify({ event: 'report.not_kept', error: error instanceof Error ? error.message : 'unknown' }));
      return answer(503, 'The report could not be kept. Try again later.', { 'Retry-After': '600' });
    }
  },

  async scheduled(_event: unknown, env: ReportsEnv): Promise<void> {
    await deleteOld(env, new Date());
  },
};

export default worker;
