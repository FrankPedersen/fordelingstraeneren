import type { CSSProperties } from 'react';
import { getLang } from '../../../i18n';
import type { Kort } from '../../dds/dds';
import { kortTekst } from '../../spil/tekster';
import { Kortflade } from '../../ui/Kortflade';
import { rangTekst } from '../../ui/Spil';

const RANG = '23456789TJQKA';
const FARVER = 'SHDC';

/** Hånden som en vifte af spillekort i én bue (SPEC-bridgementor.md, afsnit 6a). */
export function Vifte({ kort, aktiv, lov, valgt, onVaelg }: { kort: readonly Kort[]; aktiv: boolean; lov: readonly Kort[]; valgt: Kort | null; onVaelg(k: Kort, fra: HTMLElement): void }) {
  const sorteret = [...kort].sort((a, b) => FARVER.indexOf(a[0]) - FARVER.indexOf(b[0]) || RANG.indexOf(b[1]) - RANG.indexOf(a[1]));
  const n = sorteret.length;
  return (
    <span className="sp-vifte bm-vifte" data-aktiv={aktiv || undefined} style={{ '--bm-mellemrum': Math.max(n - 1, 0) } as CSSProperties}>
      {sorteret.map((k, i) => (
        <button
          key={k}
          type="button"
          className={valgt === k ? 'sp-spilkort sp-vkort sp-valgt' : 'sp-spilkort sp-vkort'}
          style={{ '--bm-i': i, '--bm-t': i - (n - 1) / 2 } as CSSProperties}
          aria-label={kortTekst(k, getLang() !== 'en')}
          aria-pressed={aktiv && lov.includes(k) ? valgt === k : undefined}
          disabled={!aktiv || !lov.includes(k)}
          onClick={(e) => onVaelg(k, e.currentTarget)}
        >
          <Kortflade kort={k} rang={rangTekst(k)} />
        </button>
      ))}
    </span>
  );
}
