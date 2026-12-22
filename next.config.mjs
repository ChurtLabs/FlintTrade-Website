import { createMDX } from 'fumadocs-mdx/next';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

/** @type {import('next').NextConfig} */
// The repository root is the site itself. The FlintTrade checkout under
// .flinttrade/ (design-system source) sits inside it, so Turbopack's root
// covers every file the build reads.
const repoRoot = dirname(fileURLToPath(import.meta.url));

const nextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: ['127.0.0.1'],
  transpilePackages: ['@flinttrade/design-system'],
  turbopack: {
    root: repoRoot,
  },
  // Every page is built ahead of time into out/. Cloudflare serves those files;
  // scripts/finish-static-site.mts adds the headers and redirects.
  output: 'export',
  // The image optimizer needs a server. Screenshots are committed at the size
  // they are shown.
  images: { unoptimized: true },
};

const withMDX = createMDX();

export default withMDX(nextConfig);
