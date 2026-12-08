import { useEffect, useState } from 'react';

/** Copies the address for people without a mail app set up. */
export default function CopyEmail({ address }: { address: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  useEffect(() => {
    if (state === 'idle') return;
    const reset = setTimeout(() => setState('idle'), 2200);
    return () => clearTimeout(reset);
  }, [state]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(address); setState('copied'); return; } catch { /* Older or locked-down browsers: try the selection route. */ }
    const field = Object.assign(document.createElement('textarea'), { value: address, readOnly: true });
    field.style.cssText = 'position:fixed;opacity:0';
    document.body.append(field);
    field.select();
    const copied = document.execCommand('copy');
    field.remove();
    setState(copied ? 'copied' : 'failed');
  };
  return <button type="button" className="wl-copy" onClick={copy}>
    <span aria-live="polite">{state === 'copied' ? 'Copied ✓' : state === 'failed' ? 'Couldn’t copy. Select the address instead.' : 'Copy email'}</span>
  </button>;
}
