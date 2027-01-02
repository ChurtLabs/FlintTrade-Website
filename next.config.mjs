import { createMDX } from 'fumadocs-mdx/next';

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Every page is built ahead of time into out/. Cloudflare serves those files;
  // scripts/finish-static-site.mts adds the headers and redirects.
  output: 'export',
  // The image optimizer needs a server.
  images: { unoptimized: true },
  turbopack: { root: import.meta.dirname },
};

export default createMDX()(nextConfig);
