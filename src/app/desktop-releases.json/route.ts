import { fetchGitHubReleases } from '@/lib/github-releases';

// Written to /desktop-releases.json at build time. /api/desktop-release falls
// back to it when GitHub refuses the Worker's own lookup.
export const dynamic = 'force-static';

export async function GET(): Promise<Response> {
  return Response.json({ releases: await fetchGitHubReleases('build') });
}
