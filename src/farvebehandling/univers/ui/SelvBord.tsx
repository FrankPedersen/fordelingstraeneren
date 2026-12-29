import { useRef, useState } from 'react';
import { mulberry32, randomSeed, type Rng } from '../../../engine/rng';
import { rankText, type Rank } from '../../model/cards';
import { finished, type Hand } from '../../play/play';
import { begyndelsen, dommen, iGang, kanLaegge, laeg, nytSpil, renonce, stikket } from '../selv';
import type { Farve } from '../situationer';
import { antalTrin, type Plads } from '../spil';
import { chance, stikTekst, TU } from '../tekster';
import { Bordflade, Haand, JeresStik } from './Bord';

interface SelvBordProps {
  farve: Farve;
  /** Chancen for, at planen når målet (0–1). */
  lykkes: number;
  /** Åbner Analyse med kortene. */
  onAnalyse?(): void;
  /** Kortgivningen og modspillets valg mellem ligeværdige kort; kun til testene. */
  rng?: Rng;
}

/** Spil selv: et nyt spil får et nyt bord. */
export function SelvBord({ onAnalyse, ...props }: SelvBordProps) {
  const [runde, setRunde] = useState(0);
  return (
    <div className="un-spil">
      <Spillet key={runde} {...props} nyt={runde > 0} onIgen={() => setRunde((r) => r + 1)} />
      {onAnalyse && (
        <button type="button" className="un-tekstlink" onClick={onAnalyse}>
          {TU.iAnalyse()}
        </button>
      )}
    </div>
  );
}

function Spillet({ farve, lykkes, rng: givet, nyt, onIgen }: Omit<SelvBordProps, 'onAnalyse'> & { nyt: boolean; onIgen(): void }) {
  const rng = useRef<Rng | null>(null);
  rng.current ??= givet ?? mulberry32(randomSeed());
  const [spil, setSpil] = useState(() => nytSpil(farve, rng.current!));
  const [nye, setNye] = useState(1);
  const h = begyndelsen(farve, spil);
  const faerdige = spil.tricks.map(stikket);
  const nu = iGang(spil);
  const alle = nu ? [...faerdige, nu] : faerdige;
  const paaFeltet = alle.at(-1);
  const slut = finished(spil);
  const spillet = new Set<Rank>(alle.flatMap((x) => x.kort.map((l) => l.kort)));
  const dom = slut ? TU.dom(dommen(farve, spil), farve.maal, chance(lykkes)) : null;

  function tryk(haand: Hand, kort: Rank) {
    if (!kanLaegge(spil, haand) || spillet.has(kort)) return;
    const efter = laeg(spil, haand, kort, rng.current!);
    const antal = antalTrin(efter.tricks.map(stikket)) + (iGang(efter)?.kort.length ?? 0);
    setNye(antal - spillet.size);
    setSpil(efter);
  }

  const haand = (p: Plads) => {
    if (p === 'W' || p === 'E') {
      const kendt = slut || renonce(spil, p);
      return <Haand plads={p} kort={slut ? h[p] : h[p].filter((k) => spillet.has(k))} spillet={spillet} efter={kendt ? undefined : '?'} />;
    }
    return (
      <span className="un-haand un-spilbar" data-haand={p} role="group" aria-label={p === 'N' ? TU.nord() : TU.syd()}>
        <span aria-hidden="true">♠</span>
        {h[p].map((k) => (
          // aria-disabled i stedet for disabled, så tastaturets fokus bliver stående, når kortet er spillet.
          <button
            key={k}
            type="button"
            data-kort={k}
            className={spillet.has(k) ? 'un-spillet' : undefined}
            aria-disabled={spillet.has(k) || !kanLaegge(spil, p)}
            aria-label={TU.kortFra(p, rankText(k), spillet.has(k))}
            autoFocus={nyt && p === 'N' && k === h.N[0]}
            onClick={() => tryk(p, k)}
          >
            {rankText(k)}
          </button>
        ))}
      </span>
    );
  };

  const linje = nu
    ? TU.dinTur(nu.leder === 'N' ? 'E' : 'W', spil.current!.second || null, nu.leder === 'N' ? 'S' : 'N')
    : !faerdige.length
      ? TU.ditUdspil()
      : `${TU.stik(faerdige.length, stikTekst(faerdige.at(-1)!))}${slut ? '' : ` ${TU.detNaeste()}`}`;

  return (
    <>
      <Bordflade
        trin={spillet.size}
        felt={paaFeltet?.kort ?? []}
        vinder={nu ? undefined : paaFeltet?.vinder}
        forrige={nu ? (faerdige.at(-1) ?? null) : null}
        nummer={alle.length - 1}
        nye={nye}
        haand={haand}
      />
      <JeresStik jeres={spil.won} maal={farve.maal} />
      <div className="un-linje un-linje-selv" role="status">
        <p>{linje}</p>
        {dom && (
          <p>
            <strong>{dom[0]}</strong> {dom[1]}
          </p>
        )}
      </div>
      {slut && (
        <button type="button" className="btn primary" onClick={onIgen}>
          {TU.spilIgen()}
        </button>
      )}
    </>
  );
}
