import { describe, expect, it } from 'vitest';

import { POST } from './csp-report';

const validBody = JSON.stringify({
  'csp-report': {
    'blocked-uri': 'https://evil.example/script.js',
    'violated-directive': 'script-src',
    'document-uri': 'https://www.hosted.example/docs',
  },
});

function cspRequest(origin: string): Request {
  return new Request('https://hosted.example/api/csp-report', {
    method: 'POST',
    headers: {
      origin,
      'content-type': 'application/json',
    },
    body: validBody,
  });
}

describe('/api/csp-report', () => {
  it('accepts a report from the site itself', async () => {
    const response = await POST(cspRequest('https://hosted.example'));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });

  it.each(['https://evil.example', 'https://www.hosted.example', 'http://hosted.example', 'null'])(
    'rejects a report from %s',
    async (origin) => {
      const response = await POST(cspRequest(origin));

      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ ok: false, reason: 'origin-mismatch' });
    },
  );
});
