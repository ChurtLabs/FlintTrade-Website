import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';

import { LogoIcon } from '@/components/logo';
import { REPO_URL } from '@/lib/site';

export function baseOptions(): BaseLayoutProps {
  return {
    githubUrl: REPO_URL,
    nav: {
      title: (
        <span className="inline-flex items-center gap-2 font-semibold">
          <LogoIcon size={20} />
          FlintTrade
        </span>
      ),
      url: '/',
    },
    links: [
      { text: 'Guide', url: '/docs/guide', active: 'nested-url' },
      { text: 'Learn', url: '/docs/learn', active: 'nested-url' },
      { text: 'Docs', url: '/docs', active: 'nested-url' },
      { text: 'Download', url: '/download', active: 'url' },
    ],
  };
}
