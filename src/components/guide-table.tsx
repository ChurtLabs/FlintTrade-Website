import Link from 'next/link';

import guide from '@/generated/guide.json';

type Cell = { text: string; href?: string };

/** Tables read from FlintTrade's user guide at build time, so the two can't disagree. */
export const guideTables = guide as {
  status: { headings: string[]; rows: Cell[][] };
  brokers: { headings: string[]; rows: Cell[][] };
  lessons: { title: string; minutes: number; url: string }[];
};

export function GuideTable({ table, label }: { table: 'status' | 'brokers'; label: string }) {
  const { headings, rows } = guideTables[table];
  return (
    <div className="guide-table" role="region" aria-label={label} tabIndex={0}>
      <table>
        <thead>
          <tr>
            {headings.map((heading) => (
              <th key={heading} scope="col">{heading}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([first, ...rest]) => (
            <tr key={first.text}>
              <th scope="row">{first.href ? <Link href={first.href}>{first.text}</Link> : first.text}</th>
              {rest.map((cell, index) => (
                <td key={headings[index + 1]}>{cell.text}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
