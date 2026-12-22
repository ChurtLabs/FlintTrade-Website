import {
  DESKTOP_RELEASE_REVALIDATE_SECONDS,
  GITHUB_RELEASES_URL,
  type DesktopReleaseChannel,
  type GitHubRelease,
  selectDesktopRelease,
} from '@/lib/desktop-release';

export async function OPTIONS(): Promise<Response> {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

/**
 * GitHub allows few anonymous lookups per address, and a Worker shares its
 * address with strangers. So one answer is kept in memory for five minutes,
 * and `savedReleases` (the list saved with the build) stands in when GitHub
 * refuses.
 */
export async function GET(
  request: Request,
  savedReleases: () => Promise<unknown> = async () => null,
): Promise<Response> {
  const url = new URL(request.url);
  const tag = url.searchParams.get('tag') ?? undefined;
  const channel = channelParam(url.searchParams.get('channel'));

  let releases: GitHubRelease[];
  try {
    releases = await liveReleases();
  } catch (error) {
    const saved = await savedReleases().catch(() => null);
    if (!Array.isArray(saved)) {
      return errorResponse(error instanceof LookupError ? error.message : 'Could not reach GitHub releases.', 503);
    }
    releases = saved as GitHubRelease[];
  }

  const manifest = selectDesktopRelease(releases, { channel, tag });
  if (!manifest) return errorResponse('No desktop installer release found.', 404);
  return Response.json(manifest, { headers: cacheHeaders() });
}

class LookupError extends Error {}

let recent: { at: number; releases: GitHubRelease[] } | null = null;

/** Forget the remembered answer. For tests. */
export function forgetReleases(): void {
  recent = null;
}

async function liveReleases(): Promise<GitHubRelease[]> {
  if (recent && Date.now() - recent.at < DESKTOP_RELEASE_REVALIDATE_SECONDS * 1000) return recent.releases;
  const response = await fetch(GITHUB_RELEASES_URL, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'flinttrade-website/desktop-release',
    },
  });
  if (!response.ok) throw new LookupError(`GitHub responded with HTTP ${response.status}`);
  const releases = (await response.json()) as GitHubRelease[];
  recent = { at: Date.now(), releases };
  return releases;
}

function channelParam(value: string | null): DesktopReleaseChannel {
  return value === 'stable' ? 'stable' : 'beta';
}

function errorResponse(message: string, status: number): Response {
  return Response.json({ error: message }, { status, headers: cacheHeaders() });
}

function cacheHeaders(): HeadersInit {
  return {
    'Cache-Control': `public, s-maxage=${DESKTOP_RELEASE_REVALIDATE_SECONDS}, stale-while-revalidate=86400`,
    ...corsHeaders(),
  };
}

function corsHeaders(): HeadersInit {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Accept, Content-Type',
  };
}
