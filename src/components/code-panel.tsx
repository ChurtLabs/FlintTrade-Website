import type { ReactNode } from 'react';

export function CodePanel({ title, code, children }: { title: string; code: string; children?: ReactNode }) {
  return (
    <div className="code-panel">
      <header>{title}</header>
      <pre tabIndex={0}>
        <code>{code}</code>
      </pre>
      {children ? <p className="code-panel-note">{children}</p> : null}
    </div>
  );
}
