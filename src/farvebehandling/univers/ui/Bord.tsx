import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { rankText, type Rank } from '../../model/cards';
import { antalTrin, stikketsSlut, stillingen, type Haender, type Lagt, type Plads, type Stik } from '../spil';
import { stikTekst, TU } from '../tekster';

/** Så længe ligger et kort på bordet, før det næste kommer, og så længe står et færdigt stik (ms). */
const TEMPO = { kort: 750, stik: 1500 };
/** Kortets vej fra hånden til feltet; i Helt stik kommer kortene lige efter hinanden (docs/DESIGN.md, "Bevægelse"). */
const FLYV = { varighed: 350, imellem: 150 };

const bevaegelse = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches;

const KLASSE: Record<Plads, string> = { N: 'un-n', E: 'un-oe', S: 'un-s', W: 'un-v' };

/** Hånden på én linje; de spillede kort bliver stående i en svag farve. */
function Haand({ plads, kort, spillet }: { plads: Plads; kort: readonly Rank[]; spillet: ReadonlySet<Rank> }) {
  return (
    <span className="un-haand" data-haand={plads}>
      <span aria-hidden="true">♠</span>
      {kort.map((k) => (
        <span key={k} data-kort={k} className={spillet.has(k) ? 'un-spillet' : undefined}>
          {rankText(k)}
          {spillet.has(k) && <span className="un-skjult"> {TU.spillet()}</span>}
        </span>
      ))}
    </span>
  );
}

/** Kortene på feltet. */
function Felt({ felt, vinder }: { felt: readonly Lagt[]; vinder?: Plads }) {
  return (
    <>
      {felt.map((l) => (
        <span key={`${l.plads}${l.kort}`} className={`un-kort ${KLASSE[l.plads]}${l.plads === vinder ? ' un-vinder' : ''}`} data-felt={l.plads}>
          {rankText(l.kort)}
        </span>
      ))}
    </>
  );
}

interface BordProps {
  h: Haender;
  stik: readonly Stik[];
  maal: number;
  /** Vest og Øst er skjult, og der kan ikke spilles (spørgsmålet, før der er svaret). */
  skjult?: boolean;
  /** Spillet begynder af sig selv (efter svaret i Spørg mig). */
  auto?: boolean;
}

/**
 * Bordet, hvor farven spilles kort for kort. Hvert trin er ét kort, der flyver fra hånden til feltet; et færdigt stik
 * samles mod vinderen, når det næste begynder. Uden tilladelse til bevægelse lægges kortene med det samme.
 */
export function Bord({ h, stik, maal, skjult = false, auto = false }: BordProps) {
  const [trin, setTrin] = useState(0);
  /** Kortene, det seneste tryk lagde: vinderens ramme venter, til det sidste af dem ligger. */
  const [nye, setNye] = useState(1);
  const [spiller, setSpiller] = useState(() => auto && bevaegelse());
  const rod = useRef<HTMLDivElement>(null);
  const vist = useRef(0);
  const sidste = antalTrin(stik);
  const s = stillingen(stik, trin);
  const nu = s.nummer >= 0 ? stik[s.nummer] : null;
  const forrige = s.nummer > 0 && !s.faerdigt ? stik[s.nummer - 1] : null;
  const slut = trin >= sidste;

  useEffect(() => {
    if (!spiller) return;
    if (slut) {
      setSpiller(false);
      return;
    }
    const id = setTimeout(() => setTrin((t) => t + 1), trin === 0 ? TEMPO.kort / 2 : s.faerdigt ? TEMPO.stik : TEMPO.kort);
    return () => clearTimeout(id);
  }, [spiller, trin, slut, s.faerdigt]);

  // De nye kort begynder ved deres plads i hånden og flyver til feltet.
  useLayoutEffect(() => {
    const foer = vist.current;
    vist.current = trin;
    if (trin <= foer || !bevaegelse()) return;
    const nye = s.felt.slice(-Math.min(trin - foer, s.felt.length));
    nye.forEach((l, i) => {
      const fra = rod.current?.querySelector(`[data-kort="${l.kort}"]`);
      const til = rod.current?.querySelector<HTMLElement>(`.un-felt > [data-felt="${l.plads}"]`);
      if (!fra || !til || typeof til.animate !== 'function') return;
      const [a, b] = [fra.getBoundingClientRect(), til.getBoundingClientRect()];
      const dx = a.left + a.width / 2 - b.left - b.width / 2;
      const dy = a.top + a.height / 2 - b.top - b.height / 2;
      til.animate([{ transform: `translate(${dx}px, ${dy}px) scale(0.5)`, opacity: 0.6 }, { opacity: 1, offset: 0.3 }, { transform: 'none', opacity: 1 }], {
        duration: FLYV.varighed,
        delay: i * FLYV.imellem,
        easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
        fill: 'backwards',
      });
    });
    // Stillingen følger af `trin`; et nyt sit får et nyt bord (key).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trin]);

  const gaa = (til: number) => {
    setSpiller(false);
    setNye(Math.max(1, til - trin));
    setTrin(til);
  };
  const plads = (p: Plads, navn: string) => (
    <div className={`un-plads ${KLASSE[p]}`}>
      <span className="un-navn">{navn}</span>
      {skjult && (p === 'W' || p === 'E') ? <span className="un-haand">?</span> : <Haand plads={p} kort={h[p]} spillet={s.spillet} />}
    </div>
  );
  const linje = !nu
    ? TU.klar()
    : !s.faerdigt
      ? TU.igang(s.nummer + 1)
      : `${TU.stik(s.nummer + 1, stikTekst(nu))}${slut ? ` ${s.jeres >= maal ? TU.naaet(s.jeres) : TU.ikkeNaaet(s.jeres, maal)}` : ''}`;

  return (
    <div className="un-spil" ref={rod}>
      <figure className="un-bord" aria-label={TU.bordet()}>
        {plads('N', TU.nord())}
        {plads('W', TU.vest())}
        <div className="un-felt" style={{ '--un-vent': `${FLYV.varighed + (nye - 1) * FLYV.imellem}ms` } as CSSProperties}>
          {(['N', 'W', 'E', 'S'] as const).map((p) => (
            <span key={p} className={`un-bogstav ${KLASSE[p]}`} aria-hidden="true">
              {TU.bogstav(p)}
            </span>
          ))}
          {forrige && (
            <div key={s.nummer} className={`un-samles un-til-${forrige.vinder}`} aria-hidden="true">
              <Felt felt={forrige.kort} vinder={forrige.vinder} />
            </div>
          )}
          <Felt felt={s.felt} vinder={s.faerdigt ? nu?.vinder : undefined} />
        </div>
        {plads('E', TU.oest())}
        {plads('S', TU.syd())}
      </figure>
      {!skjult && (
        <>
          <p className="un-maal">
            <span className="un-stik" aria-hidden="true">
              {Array.from({ length: Math.max(maal, s.jeres) }, (_, i) => (
                <span key={i} className={i < s.jeres ? 'un-prik un-prik-vundet' : 'un-prik'} />
              ))}
            </span>
            {TU.jeresStik(s.jeres, maal)}
          </p>
          <p className="un-linje" role="status">
            {linje}
          </p>
          <div className="un-styring" role="group" aria-label={TU.styring()}>
            <button
              type="button"
              className="btn primary un-afspil"
              onClick={() => {
                setNye(1);
                if (slut) setTrin(0);
                setSpiller(slut || !spiller);
              }}
            >
              {spiller ? TU.pause() : slut ? TU.forfra() : TU.afspil()}
            </button>
            <button type="button" className="btn" disabled={trin === 0} onClick={() => gaa(trin - 1)}>
              {TU.forrige()}
            </button>
            <button type="button" className="btn" disabled={slut} onClick={() => gaa(trin + 1)}>
              {TU.naeste()}
            </button>
            <button type="button" className="btn" disabled={slut} onClick={() => gaa(stikketsSlut(stik, trin))}>
              {TU.heltStik()}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
