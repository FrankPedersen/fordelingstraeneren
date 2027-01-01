import { useEffect, useMemo, useState } from 'react';
import { mulberry32 } from '../../../engine/rng';
import { addXp } from '../../../engine/xp';
import { getLang, tx } from '../../../i18n';
import { BoardColumn } from '../../../ui/BoardColumn';
import { Info, InfoList } from '../../../ui/Info';
import { SuitText } from '../../../ui/SuitText';
import { haender, type Kort, type Spiller } from '../../dds/dds';
import { ddsSolveBoard } from '../../dds/client';
import type { Tekst } from '../../model/forklaring';
import { lavKoe } from '../../spil/koe';
import { erFaerdig, erNS, kravStik, lovlige, modspilsKort, nyttSpil, spilKort, tur, trumfFra, type Loeser, type Stilling } from '../../spil/spil';
import { kortTekst } from '../../spil/tekster';
import type { SpSaved } from '../../storage';
import { HaandTekst, SpilHaand } from '../../ui/Spil';
import { SPIL, SVAR, XP_FOR_TRUMF, type Svar, type TrumfSpil } from '../trumf';
import { FORKLARING, TT } from './tekster';

/**
 * Træk trumf eller vent? i Spilplan (docs/specs/SPEC-traek-trumf.md): udspillet ligger på bordet, og brugeren vælger,
 * hvad der sker først. Facit forklarer valget, og spillet kan spilles selv mod DDS-modspil. 10 XP første gang pr. spil;
 * løste spil står i det valgfrie felt `trumf` i `spilplan:v1`.
 */

const tekst = (t: Tekst) => (getLang() === 'en' ? t.en : t.da);
const kortNavn = (k: Kort) => kortTekst(k, getLang() !== 'en');
const FARVER = 'SHDC';
const farveTegn = (f: string) => '♠♥♦♣'[FARVER.indexOf(f)];
/** Det, bordet og "Spil spillet selv" skal bruge; deles med "Indgange og blokader". */
export type BordSpil = Pick<TrumfSpil, 'id' | 'kontrakt' | 'udspil' | 'fordeling'> & { forspil?: string[] };
const kontraktNavn = (p: BordSpil) => (p.kontrakt.endsWith('NT') ? p.kontrakt : `${p.kontrakt[0]}${farveTegn(p.kontrakt[1])}`);
const RAEKKE: readonly Spiller[] = ['N', 'E', 'S', 'W'];

/** Stillingen, hvor valget står: efter udspillet og de viste stik. Nord og Syd er ens i alle fordelinger. */
const stillingen = (p: BordSpil): Stilling =>
  [p.udspil, ...(p.forspil ?? [])].reduce((s, k) => spilKort(s, k as Kort), nyttSpil(p.fordeling, trumfFra(p.kontrakt), 'W'));

export const antalLoest = (saved: SpSaved) => (saved.trumf ?? []).filter((id) => SPIL.some((p) => p.id === id)).length;
const foersteUloeste = (saved: SpSaved) => Math.max(0, SPIL.findIndex((p) => !(saved.trumf ?? []).includes(p.id)));

/** Kortet på Spilplans forside. */
export function TrumfKort({ saved, onAabn }: { saved: SpSaved; onAabn(index: number): void }) {
  const n = antalLoest(saved);
  const naeste = foersteUloeste(saved);
  const alle = n === SPIL.length;
  return (
    <section className="card sp-trumf" aria-labelledby="sp-trumf">
      <div className="with-info">
        <h2 id="sp-trumf">{TT.titel()}</h2>
        <Info topic={TT.titel()}>
          <InfoList topics={TT.hjaelp()} />
        </Info>
      </div>
      <p>{TT.intro()}</p>
      <p className="sp-fed">{TT.loest(n, SPIL.length)}</p>
      <progress className="sp-fremgang" max={SPIL.length} value={n} aria-label={TT.loest(n, SPIL.length)} />
      <button type="button" className="btn primary wide" onClick={() => onAabn(alle ? 0 : naeste)}>
        {alle ? TT.igen() : n === 0 ? TT.start() : TT.fortsaet(naeste + 1)}
      </button>
    </section>
  );
}

function Midte({ p, stik }: { p: BordSpil; stik?: Partial<Record<Spiller, Kort>> }) {
  const felt = (s: Spiller, bogstav: string) => (stik?.[s] ? <SuitText text={kortNavn(stik[s]!)} /> : bogstav);
  return (
    <div className="sp-kompas sp-trumfmidte" role="group" aria-label={tx('Midten af bordet', 'The middle of the table')}>
      <span className="sp-k-n">{felt('N', 'N')}</span>
      <span className="sp-k-v">{felt('W', tx('V', 'W'))}</span>
      {!stik && (
        <span className="sp-k-midte">
          <span className="sp-midtlinje">
            <SuitText text={kontraktNavn(p)} />
          </span>
          <span className="sp-midtlinje">
            <SuitText text={TT.udspil(kortNavn(p.udspil))} />
          </span>
        </span>
      )}
      <span className="sp-k-oe">{felt('E', tx('Ø', 'E'))}</span>
      <span className="sp-k-s">{felt('S', 'S')}</span>
    </div>
  );
}

export function Bord({ p }: { p: BordSpil }) {
  // Efter viste stik er det kun de kort, der er tilbage.
  const h = useMemo(() => (p.forspil ? stillingen(p).haender : haender(p.fordeling)), [p]);
  return (
    <section className="card sp-bordkort sp-spilbord">
      <figure className="sp-bord" aria-label={tx('Bordet', 'The table')}>
        <div className="sp-plads sp-nord">
          <span className="sp-navn">{TT.bordet()}</span>
          <HaandTekst kort={h.N} />
        </div>
        <div className="sp-plads sp-vest">
          <span className="sp-navn">{TT.vest()}</span>
          <span className="sp-skjult">{TT.kort(h.W.length)}</span>
        </div>
        <Midte p={p} />
        <div className="sp-plads sp-oest">
          <span className="sp-navn">{TT.oest()}</span>
          <span className="sp-skjult">{TT.kort(h.E.length)}</span>
        </div>
        <div className="sp-plads sp-syd">
          <HaandTekst kort={h.S} />
          <span className="sp-navn">{TT.syd()}</span>
        </div>
      </figure>
    </section>
  );
}

interface Props {
  saved: SpSaved;
  update(next: SpSaved): void;
  /** Spillet, skærmen åbner med (indeks i rækken). */
  start: number;
  onTilbage(): void;
  /** DDS; i testene en løser i Node, ellers arbejderen. */
  loeser?: Loeser;
}

export function Trumf({ saved, update, start, onTilbage, loeser }: Props) {
  const [indeks, setIndeks] = useState(Math.min(Math.max(start, 0), SPIL.length - 1));
  const [valgt, setValgt] = useState<Svar | null>(null);
  const [xp, setXp] = useState(0);
  const [spiller, setSpiller] = useState(false);
  const p = SPIL[indeks];
  const loest = saved.trumf ?? [];
  const sidste = indeks === SPIL.length - 1;

  function gaaTil(i: number) {
    setIndeks(i);
    setValgt(null);
    setSpiller(false);
    window.scrollTo?.(0, 0);
  }

  function svar(s: Svar) {
    if (valgt) return;
    const foersteGang = s === p.svar && !loest.includes(p.id);
    setXp(foersteGang ? XP_FOR_TRUMF : 0);
    if (foersteGang) update({ ...saved, xp: addXp(saved.xp, XP_FOR_TRUMF), trumf: [...loest, p.id] });
    setValgt(s);
  }

  const naeste = () => (sidste ? onTilbage() : gaaTil(indeks + 1));
  const f = FORKLARING[p.id];

  return (
    <>
      <header className="screen-head">
        <h1>{TT.titel()}</h1>
        <Info topic={TT.titel()}>
          <InfoList topics={TT.hjaelp()} />
        </Info>
      </header>
      {spiller ? (
        <Selv key={p.id} p={p} loeser={loeser} onTilbage={() => setSpiller(false)} onNaeste={naeste} />
      ) : (
        <div className="cols">
          <div className="wide-left">
            <BoardColumn>
              <Bord p={p} />
            </BoardColumn>
          </div>
          <div className="wide-right">
            <section className="card sp-sektion" aria-live="polite">
              <span className="eyebrow">{TT.spilAf(indeks + 1, SPIL.length)}</span>
              {!valgt ? (
                <>
                  {p.gentager && (
                    <p>
                      <SuitText text={p.taber ? TT.tredje(farveTegn(p.gentager)) : TT.gentager(farveTegn(p.gentager))} />
                    </p>
                  )}
                  <h2 className="sp-spm">{TT.spoergsmaal()}</h2>
                  <div className="sp-trumfsvar">
                    {SVAR.map((s) => (
                      <button key={s} type="button" className="btn" data-svar={s} onClick={() => svar(s)}>
                        {TT.svarI(s, p)}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <h2 className="sp-spm" data-rigtigt={valgt === p.svar}>
                    {valgt === p.svar ? TT.rigtigt(xp) : TT.forkert(TT.svarI(p.svar, p))}
                  </h2>
                  {p.svar === 'kryds' && <span className="sp-pille">{TT.kryds()}</span>}
                  {p.gentager && <span className="sp-pille">{p.taber ? TT.taber() : TT.kontrol()}</span>}
                  {p.svar === 'omvendt' && <span className="sp-pille">{TT.omvendt()}</span>}
                  <p>
                    <SuitText text={tekst(f.hvorfor)} />
                  </p>
                  <p>
                    <strong>{tx('Planen:', 'The plan:')}</strong> <SuitText text={tekst(f.plan)} />
                  </p>
                  <p className="sp-note">{TT.tal(TT.svarI(p.svar, p), p.tal.rigtig, p.tal.af)}</p>
                  <p className="sp-note">{TT.tal(TT.svarI(p.fristelse, p), p.tal.anden, p.tal.af)}</p>
                  <div className="sp-handlinger">
                    {valgt !== p.svar && (
                      <button type="button" className="btn primary" onClick={() => setValgt(null)}>
                        {TT.proevIgen()}
                      </button>
                    )}
                    <button type="button" className={valgt === p.svar ? 'btn primary' : 'btn'} onClick={naeste}>
                      {sidste ? TT.tilbage() : TT.naeste()}
                    </button>
                    <button type="button" className="btn" onClick={() => setSpiller(true)}>
                      {TT.spilSelv()}
                    </button>
                  </div>
                </>
              )}
            </section>
          </div>
        </div>
      )}
      <div className="sp-indstillinger">
        <button type="button" className="btn wide" onClick={onTilbage}>
          {TT.tilbage()}
        </button>
      </div>
    </>
  );
}

interface SelvProps {
  p: BordSpil;
  loeser?: Loeser;
  onTilbage(): void;
  onNaeste(): void;
}

/** Spillet selv: brugeren spiller Nord og Syd efter udspillet; modspillet er DDS-bedste (seedet) med skjulte hænder. */
export function Selv(props: SelvProps) {
  const [kors, setKors] = useState(0);
  return <Koersel key={kors} {...props} onIgen={() => setKors((k) => k + 1)} />;
}

function Koersel({ p, loeser, onTilbage, onNaeste, onIgen }: SelvProps & { onIgen(): void }) {
  const [koe] = useState(() => lavKoe(loeser ?? ddsSolveBoard));
  useEffect(() => () => koe.afbryd(), [koe]);
  const start = useMemo(() => stillingen(p), [p]);
  const [s, setS] = useState<Stilling>(start);
  const [fejl, setFejl] = useState(false);
  const faerdig = erFaerdig(s);
  const minTur = faerdig ? null : tur(s);
  const krav = kravStik(p.kontrakt);
  const seed = useMemo(() => [...p.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7), [p.id]);

  useEffect(() => {
    if (faerdig || fejl || erNS(tur(s))) return;
    let aktiv = true;
    modspilsKort(s, koe.hoej, mulberry32((seed + s.historik.length * 7919) >>> 0)).then(
      (k) => aktiv && setS((nu) => (nu === s ? spilKort(s, k) : nu)),
      () => aktiv && setFejl(true),
    );
    return () => {
      aktiv = false;
    };
  }, [s, faerdig, fejl, koe, seed]);

  const lov = minTur && erNS(minTur) ? lovlige(s) : [];
  const felt: Partial<Record<Spiller, Kort>> = {};
  s.stik.forEach((k, i) => (felt[RAEKKE[(RAEKKE.indexOf(s.udspiller) + i) % 4]] = k));
  const vaelg = (k: Kort) => {
    if (!faerdig && erNS(tur(s))) setS(spilKort(s, k));
  };
  const sidsteStik = s.stik.length === 0 && s.historik.length > 0 ? s.historik.slice(-4) : [];
  const navn: Record<Spiller, string> = { N: tx('Nord', 'North'), E: TT.oest(), S: tx('Syd', 'South'), W: TT.vest() };
  return (
    <div className="cols">
      <div className="wide-left">
        <BoardColumn>
          <section className="card sp-bordkort sp-spilbord">
            <figure className="sp-bord" aria-label={tx('Spillet', 'The play')}>
              <div className="sp-plads sp-nord">
                <span className="sp-navn">{TT.bordet()}</span>
                <SpilHaand kort={s.haender.N} aktiv={minTur === 'N'} lov={lov} onVaelg={vaelg} />
              </div>
              <div className="sp-plads sp-vest">
                <span className="sp-navn">{TT.vest()}</span>
                <span className="sp-skjult">{TT.kort(s.haender.W.length)}</span>
              </div>
              <Midte p={p} stik={felt} />
              <div className="sp-plads sp-oest">
                <span className="sp-navn">{TT.oest()}</span>
                <span className="sp-skjult">{TT.kort(s.haender.E.length)}</span>
              </div>
              <div className="sp-plads sp-syd">
                <SpilHaand kort={s.haender.S} aktiv={minTur === 'S'} lov={lov} onVaelg={vaelg} />
                <span className="sp-navn">{TT.syd()}</span>
              </div>
            </figure>
            {sidsteStik.length > 0 && (
              <p className="sp-note">
                <SuitText text={`${tx('Sidste stik', 'Last trick')}: ${sidsteStik.map((x) => `${navn[x.spiller]} ${kortNavn(x.kort)}`).join(', ')}`} />
              </p>
            )}
          </section>
        </BoardColumn>
      </div>
      <div className="wide-right">
        <section className="card sp-sektion" aria-live="polite">
          <span className="eyebrow">
            <SuitText text={TT.midte(kontraktNavn(p), kortNavn(p.udspil))} />
          </span>
          {fejl ? (
            <p role="alert">{TT.fejl()}</p>
          ) : faerdig ? (
            <h2 className="sp-spm">{TT.resultat(s.ns, krav)}</h2>
          ) : (
            <>
              <h2 className="sp-spm">{minTur && erNS(minTur) ? TT.dinTur(navn[minTur]) : TT.modspil()}</h2>
              <p className="sp-note">{TT.stik(s.ns, krav)}</p>
            </>
          )}
          <div className="sp-handlinger">
            {(faerdig || fejl) && (
              <button type="button" className="btn" onClick={onIgen}>
                {TT.spilIgen()}
              </button>
            )}
            {faerdig && (
              <button type="button" className="btn primary" onClick={onNaeste}>
                {TT.naeste()}
              </button>
            )}
            <button type="button" className="btn" onClick={onTilbage}>
              {TT.tilFacit()}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
