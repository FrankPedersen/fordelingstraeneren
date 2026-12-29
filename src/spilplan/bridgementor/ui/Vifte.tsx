import { useRef, type CSSProperties, type PointerEvent } from 'react';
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
  // Kortene ligger tæt, så en telefonbrowser kan flytte et tryk over på et nabokort, også et, der ikke må spilles.
  // Med finger og pen afgør berøringens eget punkt derfor kortet, og browserens efterfølgende klik springes over.
  const ned = useRef<Kort | null>(null);
  const klaret = useRef(false);
  const kortUnder = (e: PointerEvent<HTMLElement>) => {
    const ramt = document.elementFromPoint?.(e.clientX, e.clientY)?.closest<HTMLElement>('[data-kort]');
    return ramt && e.currentTarget.contains(ramt) ? ramt : null;
  };
  const tryk = (k: Kort, fra: HTMLElement) => {
    if (aktiv && lov.includes(k)) onVaelg(k, fra);
  };
  return (
    <span className="sp-vifte bm-vifte" data-aktiv={aktiv || undefined} style={{ '--bm-mellemrum': Math.max(n - 1, 0) } as CSSProperties}
      onPointerDownCapture={(e) => {
        klaret.current = false;
        ned.current = (kortUnder(e)?.getAttribute('data-kort') ?? null) as Kort | null;
      }}
      onPointerUpCapture={(e) => {
        if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
        const ramt = kortUnder(e);
        if (!ramt || ramt.getAttribute('data-kort') !== ned.current) return;
        klaret.current = true;
        tryk(ned.current!, ramt);
      }}
      onKeyDown={() => (klaret.current = false)}
    >
      {sorteret.map((k, i) => (
        <button
          key={k}
          data-kort={k}
          type="button"
          className={valgt === k ? 'sp-spilkort sp-vkort sp-valgt' : 'sp-spilkort sp-vkort'}
          style={{ '--bm-i': i, '--bm-t': i - (n - 1) / 2 } as CSSProperties}
          aria-label={kortTekst(k, getLang() !== 'en')}
          aria-pressed={aktiv && lov.includes(k) ? valgt === k : undefined}
          disabled={!aktiv || !lov.includes(k)}
          onClick={(e) => (klaret.current ? (klaret.current = false) : tryk(k, e.currentTarget))}
        >
          <Kortflade kort={k} rang={rangTekst(k)} />
        </button>
      ))}
    </span>
  );
}
