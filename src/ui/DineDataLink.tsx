import type { MouseEvent } from 'react';
import { tx } from '../i18n';
import { aabn } from './adresse';

/** Linket til den fælles side med sikkerhedskopien (#dine-data). */
export function DineDataLink() {
  function aabnSiden(e: MouseEvent) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    aabn('dine-data');
  }
  return (
    <a className="dine-data-link" href="#dine-data" onClick={aabnSiden}>
      {tx('Sikkerhedskopien findes under Dine data →', 'The backup is found under Your data →')}
    </a>
  );
}
