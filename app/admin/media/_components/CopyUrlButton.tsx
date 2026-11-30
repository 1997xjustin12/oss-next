'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

type Props = {
  url: string;
  /** For the accessible name: "Copy URL of <name>". */
  name: string;
  className?: string;
};

/**
 * The Media page's one client component: copying needs the Clipboard API,
 * which only the browser has. Everything else on the page is server-rendered.
 */
export function CopyUrlButton({ url, name, className }: Props) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setState('copied');
    } catch {
      // No clipboard (an http page, or permission refused).
      setState('failed');
    }
    setTimeout(() => setState('idle'), 2000);
  }

  const label = state === 'copied' ? 'Copied' : state === 'failed' ? 'Copy failed' : `Copy URL of ${name}`;

  return (
    <button type="button" onClick={copy} aria-label={label} title={state === 'idle' ? 'Copy URL' : label} className={className}>
      {state === 'copied' ? <Check className="h-4 w-4 text-emerald-600" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
      <span role="status" className="sr-only">
        {state === 'idle' ? '' : label}
      </span>
    </button>
  );
}
