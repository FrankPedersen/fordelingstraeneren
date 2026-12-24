import { useEffect, useMemo, useState } from 'react';
import type { Card } from '../../domain/cards';
import { getLang } from '../../i18n';
import { mulberry32 } from '../../engine/rng';
import { flyvKort } from '../../ui/flyvKort';
import { BoardColumn } from '../../ui/BoardColumn';
import { SuitText } from '../../ui/SuitText';
import { FeltKort, StikSamles } from '../../ui/FeltKort';
import type { Kort, Spiller } from '../dds/dds';
import { ddsSolveBoard } from '../dds/client';
import { kontraktNavn, type Tekst } from '../model/forklaring';
import type { SpilplanOpgave } from '../model/opgaver';
import { lavKoe } from '../spil/koe';
import { bedoemKort, erFaerdig, erNS, kravStik, lovlige, modspilsKort, nyttSpil, spilKort, tur, trumfFra, type Bedoemmelse, type Loeser, type Stilling } from '../spil/spil';
import { FORBEHOLD, kortLinje, kortTekst, slutTekst } from '../spil/tekster';
import { T } from './tekster';

/**
 * Spil spillet selv (SPEC-spilplan-v2.md, trin 3, mock-up'en `mockup-spil-kort-for-kort.html`): brugeren spiller Nords og
 * Syds kort kort for kort, modspillet (Vest og Øst) spiller dobbeltdummy-bedst, og hvert kort bedømmes i baggrunden
 * ("hvad kostede kortet?"). Spillet giver 5 XP, når det er spillet til ende; intet andet gemmes.
 */
export interface SpilProps {
  opgave: Pick<SpilplanOpgave, 'kontrakt' | 'seed'> & Partial<Pick<SpilplanOpgave, 'haender'>>;
  /** Spillet begynder midt i spillet (Hvem har travlt?): stillingen og de fulde hænder til slutbilledet. */
  start?: Stilling;
  alle?: Record<Spiller, Kort[]>;
  /** Uden XP-linjen (Hvem har travlt?). */
  udenXp?: boolean;
  /** Teksten på knappen tilbage; standard er "Tilbage til facit". */
  tilbageTekst?: string;
  /** Har spillet allerede givet XP i denne session? (Et nyt spil af samme opgave giver ikke mere.) */
  xpGivet: boolean;
  /** Kaldes, når spillet er spillet til ende, med Nord–Syds stik. */
  onFaerdig(ns: number): void;
  onTilbage(): void;
  /** Uden værdi vises knappen videre ikke (Dagens spil). */
  onNaeste?(): void;
  /** DDS; i testene en løser i Node, ellers arbejderen. */
  loeser?: Loeser;
  /** Antal blandinger pr. bedømt kort; uden værdi 20 på computer og 8 på telefon. */
  fordelinger?: number;
  /** Hænderne som store overlappende kort i stedet for fire linjer (Dagens spil). */
  vifte?: boolean;
}

const tekst = (t: Tekst) => (getLang() === 'en' ? t.en : t.da);
const RAEKKE: readonly Spiller[] = ['N', 'E', 'S', 'W'];
const RANG = '23456789TJQKA';
const FARVER = 'SHDC';
const kortNavn = (k: Kort) => kortTekst(k, getLang() !== 'en');
export const rangTekst = (k: Kort) => (k[1] === 'A' ? T.honnoerer[0] : k[1] === 'K' ? T.honnoerer[1] : k[1] === 'Q' ? T.honnoerer[2] : k[1] === 'J' ? T.honnoerer[3] : k[1] === 'T' ? '10' : k[1]);

/** Antal blandinger: 8 på en telefon (smal skærm), ellers 20 (trin 3, Franks svar 16. december 2026). */
export function standardFordelinger(): number {
  return typeof window !== 'undefined' && window.matchMedia?.('(max-width: 699.98px)').matches ? 8 : 20;
}

function haandPbn(kort: readonly Card[]): string {
  return [0, 1, 2, 3]
    .map((f) =>
      kort
        .filter((c) => Math.floor(c / 13) === f)
        .map((c) => c % 13)
        .sort((a, b) => b - a)
        .map((v) => RANG[v])
        .join(''),
    )
    .join('.');
}

/** PBN-linjen med Nord først fra opgavens hænder. */
export const opgavePbn = (o: { haender: SpilplanOpgave['haender'] }) => `N:${[o.haender.nord, o.haender.oest, o.haender.syd, o.haender.vest].map(haandPbn).join(' ')}`;

interface Note {
  stik: number;
  kort: Kort;
  b?: Bedoemmelse;
}

export function SpilHaand({ kort, aktiv, lov, onVaelg, valgt, vifte }: { kort: readonly Kort[]; aktiv: boolean; lov: readonly Kort[]; onVaelg(k: Kort, fra: HTMLElement): void; valgt?: Kort | null; vifte?: boolean }) {
  if (vifte) {
    const sorteret = [...kort].sort((a, b) => FARVER.indexOf(a[0]) - FARVER.indexOf(b[0]) || RANG.indexOf(b[1]) - RANG.indexOf(a[1]));
    return (
      <span className="sp-vifte">
        {sorteret.map((k) => {
          const hjoerne = (
            <>
              <span>{rangTekst(k)}</span>
              <SuitText text={'♠♥♦♣'[FARVER.indexOf(k[0])]} />
            </>
          );
          return (
            <button key={k} type="button" className="sp-spilkort sp-vkort" aria-label={kortNavn(k)} disabled={!aktiv || !lov.includes(k)} onClick={(e) => onVaelg(k, e.currentTarget)}>
              <span className="sp-vflade" aria-hidden="true">
                <span className="sp-vhj">{hjoerne}</span>
                <span className="sp-vhj sp-vbund">{hjoerne}</span>
              </span>
            </button>
          );
        })}
      </span>
    );
  }
  return (
    <span className="sp-haand sp-spilhaand">
      {[...FARVER].map((f) => {
        const i = kort.filter((k) => k[0] === f).sort((a, b) => RANG.indexOf(b[1]) - RANG.indexOf(a[1]));
        return (
          <span key={f} className="sp-farvelinje sp-spilfarve">
            <SuitText text={'♠♥♦♣'[FARVER.indexOf(f)]} />
            {i.length === 0 && <span className="sp-renonce">–</span>}
            {i.map((k) => (
              <button key={k} type="button" className={valgt === k ? 'sp-spilkort sp-valgt' : 'sp-spilkort'} aria-pressed={valgt === undefined ? undefined : valgt === k} aria-label={kortNavn(k)} disabled={!aktiv || !lov.includes(k)} onClick={(e) => onVaelg(k, e.currentTarget)}>
                {rangTekst(k)}
              </button>
            ))}
          </span>
        );
      })}
    </span>
  );
}

/** Hånden som tekst ("♠ EK3 ♥ 6542 …") til slutbilledet. */
export function HaandTekst({ kort }: { kort: readonly Kort[] }) {
  return (
    <span className="sp-haand">
      {[...FARVER].map((f) => {
        const i = kort.filter((k) => k[0] === f).sort((a, b) => RANG.indexOf(b[1]) - RANG.indexOf(a[1]));
        return (
          <span key={f} className="sp-farvelinje">
            <SuitText text={'♠♥♦♣'[FARVER.indexOf(f)]} /> {i.length ? i.map(rangTekst).join('') : '–'}
          </span>
        );
      })}
    </span>
  );
}

function Koersel({ opgave: o, start: fraStart, alle, udenXp, tilbageTekst, xpGivet, onFaerdig, onIgen, onTilbage, onNaeste, loeser, fordelinger, vifte }: SpilProps & { onIgen(): void }) {
  const start = useMemo(() => fraStart ?? nyttSpil(opgavePbn({ haender: o.haender! }), trumfFra(o.kontrakt)), [o, fraStart]);
  const krav = kravStik(o.kontrakt);
  const [koe] = useState(() => lavKoe(loeser ?? ddsSolveBoard));
  const [n] = useState(() => fordelinger ?? standardFordelinger());
  const [fikXp] = useState(!xpGivet);
  const [s, setS] = useState<Stilling>(start);
  const [stikVedStart] = useState(() => Math.floor(start.historik.length / 4));
  const [noter, setNoter] = useState<Note[]>([]);
  const [fejl, setFejl] = useState(false);
  const faerdig = erFaerdig(s);
  const minTur = faerdig ? null : tur(s);

  useEffect(() => () => koe.afbryd(), [koe]);

  // Modspillets træk: DDS' bedste, seedet blandt lige gode; hvert træk har sit eget seed ud fra spillets længde.
  useEffect(() => {
    if (faerdig || fejl || erNS(tur(s))) return;
    let aktiv = true;
    modspilsKort(s, koe.hoej, mulberry32((o.seed + s.historik.length * 7919) >>> 0)).then(
      (k) => aktiv && setS((nu) => (nu === s ? spilKort(s, k) : nu)),
      () => aktiv && setFejl(true),
    );
    return () => {
      aktiv = false;
    };
  }, [s, faerdig, fejl, koe, o.seed]);

  useEffect(() => {
    if (faerdig && fikXp) onFaerdig(s.ns);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [faerdig]);

  function vaelg(kort: Kort, fra?: HTMLElement) {
    if (faerdig || !erNS(tur(s))) return;
    if (fra) flyvKort(fra, kortNavn(kort), tur(s) as 'N' | 'S');
    const foer = s;
    const idx = noter.length;
    setNoter((x) => [...x, { stik: Math.floor(foer.historik.length / 4) + 1, kort }]);
    setS(spilKort(foer, kort));
    // Bedømmelsen kører i baggrunden og venter på modspillets træk (lav prioritet).
    bedoemKort(foer, kort, koe.lav, mulberry32((Math.imul(idx + 1, 0x9e3779b1) ^ o.seed) >>> 0), n).then(
      (b) => setNoter((x) => x.map((y, i) => (i === idx ? { ...y, b } : y))),
      (e: Error) => {
        if (e.message !== 'afbrudt') setFejl(true);
      },
    );
  }

  const antalStik = Math.floor(s.historik.length / 4);
  const samles = antalStik > stikVedStart ? s.historik.slice((antalStik - 1) * 4, antalStik * 4) : [];
  const lov = minTur && erNS(minTur) ? lovlige(s) : [];
  const felt: Partial<Record<Spiller, Kort>> = {};
  s.stik.forEach((k, i) => (felt[RAEKKE[(RAEKKE.indexOf(s.udspiller) + i) % 4]] = k));
  const sidste = s.stik.length === 0 && s.historik.length > 0 ? s.historik.slice(-4) : [];
  const alleBedoemt = noter.every((x) => x.b);
  const kostede = noter.filter((x) => x.b && (x.b.art === 'reel' || x.b.art === 'aabne'));
  const tabte = noter.reduce((a, x) => a + (x.b?.kostede ?? 0), 0);
  const reelle = noter.filter((x) => x.b?.art === 'reel').length;
  const stikNr = Math.min(13, Math.floor(s.historik.length / 4) + 1);
  const [n0, v0, oe0, s0] = T.kompas;
  const antal = (p: Spiller) => s.haender[p].length;

  return (
    <>
      <BoardColumn>
        <section className="card sp-bordkort sp-spilbord">
          <span className="eyebrow">
            <SuitText text={T.kontraktLinje(kontraktNavn(o.kontrakt))} />
          </span>
          <figure className="sp-bord" aria-label={T.bordet}>
            <div className="sp-plads sp-nord">
              <span className="sp-navn">{T.nordBordet}</span>
              <SpilHaand kort={s.haender.N} aktiv={minTur === 'N'} lov={lov} onVaelg={vaelg} vifte={vifte} />
            </div>
            <div className="sp-plads sp-vest">
              <span className="sp-navn">{T.vest}</span>
              <span className="sp-skjult">{T.spilKortTal(antal('W'))}</span>
            </div>
            <div className="sp-kompas sp-felt" role="group" aria-label={T.spilFeltet}>
              <span className="sp-k-n">{felt.N ? <FeltKort kort={kortNavn(felt.N)} /> : n0}</span>
              <span className="sp-k-v">{felt.W ? <FeltKort kort={kortNavn(felt.W)} /> : v0}</span>
              <span className="sp-k-oe">{felt.E ? <FeltKort kort={kortNavn(felt.E)} /> : oe0}</span>
              <span className="sp-k-s">{felt.S ? <FeltKort kort={kortNavn(felt.S)} /> : s0}</span>
              {samles.length > 0 && (
                <StikSamles key={antalStik} vinder={s.udspiller} kort={samles.map((x) => ({ plads: x.spiller, tekst: kortNavn(x.kort) }))} />
              )}
            </div>
            <div className="sp-plads sp-oest">
              <span className="sp-navn">{T.oest}</span>
              <span className="sp-skjult">{T.spilKortTal(antal('E'))}</span>
            </div>
            <div className="sp-plads sp-syd">
              <SpilHaand kort={s.haender.S} aktiv={minTur === 'S'} lov={lov} onVaelg={vaelg} vifte={vifte} />
              <span className="sp-navn">{T.sydDig}</span>
            </div>
          </figure>
          {sidste.length > 0 && (
            <p className="sp-note">
              <SuitText text={T.spilSidste(sidste.map((x) => `${T.spilSpiller[x.spiller]} ${kortNavn(x.kort)}`).join(', '))} />
            </p>
          )}
        </section>
      </BoardColumn>
      <div className="wide-right">
        <section className="card sp-spilstatus" aria-live="polite">
          <span className="eyebrow">{T.spilTitel}</span>
          {fejl ? (
            <p role="alert">{T.spilFejl}</p>
          ) : faerdig ? (
            <h1 className="sp-spm">
              <SuitText text={alleBedoemt ? tekst(slutTekst(s.ns, krav, tabte, reelle)) : T.spilResultat(s.ns, krav)} />
            </h1>
          ) : (
            <>
              <h1 className="sp-spm">{minTur && erNS(minTur) ? T.spilDinTur(T.spilSpiller[minTur]) : T.spilModspil}</h1>
              <p className="sp-note">{T.spilStik(stikNr, s.ns, krav)}</p>
            </>
          )}
          {faerdig && !alleBedoemt && !fejl && <p className="sp-note">{T.spilVenter}</p>}
          {faerdig && !udenXp && <p className="sp-note">{fikXp ? T.spilXp : T.spilIngenXp}</p>}
        </section>
        <section className="card sp-sektion" aria-labelledby="sp-dine-kort">
          <h2 id="sp-dine-kort">{T.spilDineKort}</h2>
          {noter.length === 0 ? (
            <p className="sp-note">{T.spilIngenKort}</p>
          ) : (
            <ol className="sp-kortliste">
              {noter.map((x, i) => (
                <li key={i} data-art={x.b?.art ?? 'venter'}>
                  <span className="sp-mark" aria-hidden="true">
                    {!x.b ? '…' : x.b.art === 'ok' ? '✓' : x.b.art === 'tvunget' ? '–' : x.b.art === 'aabne' ? '?' : `−${x.b.kostede}`}
                  </span>{' '}
                  <span>{x.b ? <SuitText text={tekst(kortLinje(x.b))} /> : T.spilRegner}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
        {faerdig && alleBedoemt && !fejl && (
          <section className="card sp-sektion" aria-labelledby="sp-kostede">
            <h2 id="sp-kostede">{T.spilKostede}</h2>
            {kostede.length === 0 ? (
              <p>{T.spilIngenKostede}</p>
            ) : (
              <table className="sp-tabel sp-kostetabel">
                <thead>
                  <tr>
                    {T.spilKolonner.map((c) => (
                      <th key={c} scope="col">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {kostede.map((x, i) => (
                    <tr key={i} data-art={x.b!.art}>
                      <th scope="row">{x.stik}</th>
                      <td>
                        <SuitText text={kortNavn(x.kort)} />
                      </td>
                      <td>
                        <SuitText text={kortNavn(x.b!.bedste)} />
                      </td>
                      <td>{T.spilArt[x.b!.art]}</td>
                      <td className="sp-tal">{x.b!.kostede}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className="sp-note">{tekst(FORBEHOLD)}</p>
          </section>
        )}
        {faerdig && (
          <section className="card sp-alle" aria-labelledby="sp-spil-alle">
            <h2 id="sp-spil-alle">{T.spilAlle}</h2>
            <div className="sp-fire">
              {(['N', 'E', 'S', 'W'] as const).map((p) => (
                <div key={p} className="sp-plads">
                  <span className="sp-navn">{T.spilSpiller[p]}</span>
                  <HaandTekst kort={(alle ?? start.haender)[p]} />
                </div>
              ))}
            </div>
          </section>
        )}
        <div className="sp-handlinger sp-spilknapper">
          {faerdig && onNaeste && (
            <button type="button" className="btn primary" onClick={onNaeste}>
              {T.naeste}
            </button>
          )}
          {(faerdig || fejl) && (
            <button type="button" className="btn" onClick={onIgen}>
              {T.spilIgen}
            </button>
          )}
          <button type="button" className="btn" onClick={onTilbage}>
            {tilbageTekst ?? T.spilTilbage}
          </button>
        </div>
      </div>
    </>
  );
}

/** Et spil; "Spil det igen" starter forfra med samme seed (samme modspil), så kortene kan prøves anderledes. */
export function Spil(props: SpilProps) {
  const [koersel, setKoersel] = useState(0);
  return <Koersel key={koersel} {...props} onIgen={() => setKoersel((k) => k + 1)} />;
}
