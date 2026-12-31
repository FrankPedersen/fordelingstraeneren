import { useEffect, useRef, useState } from 'react';
import { randomSeed } from '../../../engine/rng';
import { addXp } from '../../../engine/xp';
import { getLang, tx } from '../../../i18n';
import { BoardColumn } from '../../../ui/BoardColumn';
import { Info, InfoList } from '../../../ui/Info';
import { SuitText } from '../../../ui/SuitText';
import { SPIL as BLOKADER } from '../../blokade/blokade';
import { BT, SPILTEKST } from '../../blokade/ui/tekster';
import type { Tekst } from '../../model/forklaring';
import type { Loeser } from '../../spil/spil';
import type { SpSaved } from '../../storage';
import { SPIL as TRAVLT, alleHaender, begyndStilling, forloeb, type TravltSpil } from '../../travlt/travlt';
import { Bord as TravltBord, Forklaring, Planer, TR } from '../../travlt/ui/Travlt';
import { SPIL as TRUMF, SVAR } from '../../trumf/trumf';
import { Bord, Selv, type BordSpil } from '../../trumf/ui/Trumf';
import { FORKLARING, TT } from '../../trumf/ui/tekster';
import { Spil } from '../../ui/Spil';
import { FARER, FARE_TEKST, NYE, XP_FOR_FARE, erFaren, fareFor, kendte, kildeOgId, oplysning, vaelgRunde, type Fare } from '../hovedet';
import { HT } from './tekster';

/**
 * Med hovedet ved bordet (docs/specs/SPEC-hovedet-ved-bordet.md): fem blandede spil, først "Hvad er faren her?" og så
 * spillets eget spørgsmål. Begge domme vises samlet efter trin 2, så trin 1 ikke afslører svaret.
 */

const tekst = (t: Tekst) => (getLang() === 'en' ? t.en : t.da);
const farveTegn = (f: string) => '♠♥♦♣'['SHDC'.indexOf(f)];

type Opgave = {
  /** Oplysningerne, der hører til spillet og vises fra start. */
  fakta: string[];
  spoergsmaal: string;
  svar: string[];
  rigtig: number;
} & ({ kilde: 'trumf' | 'blokade' | 'ny'; bord: BordSpil } | { kilde: 'travlt'; spil: TravltSpil });

export function opgaveFor(noegle: string): Opgave {
  const [kilde, id] = kildeOgId(noegle);
  if (kilde === 'trumf') {
    const p = TRUMF.find((x) => x.id === id)!;
    return {
      kilde,
      bord: p,
      fakta: p.gentager ? [p.taber ? TT.tredje(farveTegn(p.gentager)) : TT.gentager(farveTegn(p.gentager))] : [],
      spoergsmaal: TT.spoergsmaal(),
      svar: SVAR.map((s) => TT.svar(s)),
      rigtig: SVAR.indexOf(p.svar),
    };
  }
  if (kilde === 'ny') {
    const p = NYE.find((x) => x.id === id)!;
    return { kilde, bord: p, fakta: [], spoergsmaal: TT.spoergsmaal(), svar: SVAR.map((s) => TT.svar(s)), rigtig: SVAR.indexOf(p.svar) };
  }
  if (kilde === 'blokade') {
    const p = BLOKADER.find((x) => x.id === id)!;
    const f = SPILTEKST[p.id];
    return {
      kilde,
      bord: p,
      fakta: f.foer ? [tekst(f.foer)] : [],
      spoergsmaal: p.forspil ? BT.fortsaettes() : BT.spoergsmaal(),
      svar: f.valg.map(tekst),
      rigtig: p.svar,
    };
  }
  const p = TRAVLT.find((x) => x.id === id)!;
  return { kilde, spil: p, fakta: [tekst(forloeb(p)), oplysning(tekst(p.spm))].filter(Boolean), spoergsmaal: tekst(p.spm).slice(oplysning(tekst(p.spm)).length).trim(), svar: p.svar.map(tekst), rigtig: p.facit };
}

/** Spillets egen forklaring efter svaret. */
function Facit({ noegle, o, valgt }: { noegle: string; o: Opgave; valgt: number }) {
  const [, id] = kildeOgId(noegle);
  if (o.kilde === 'travlt') return <Forklaring p={o.spil} />;
  if (o.kilde === 'trumf' || o.kilde === 'ny') {
    const p = (o.kilde === 'ny' ? NYE : TRUMF).find((x) => x.id === id)!;
    const f = o.kilde === 'ny' ? NYE.find((x) => x.id === id)! : FORKLARING[id];
    return (
      <>
        <p>
          <SuitText text={tekst(f.hvorfor)} />
        </p>
        <p>
          <strong>{tx('Planen:', 'The plan:')}</strong> <SuitText text={tekst(f.plan)} />
        </p>
        <p className="sp-note">{TT.tal(TT.svar(p.svar), p.tal.rigtig, p.tal.af)}</p>
        <p className="sp-note">{TT.tal(TT.svar(p.fristelse), p.tal.anden, p.tal.af)}</p>
      </>
    );
  }
  const p = BLOKADER.find((x) => x.id === id)!;
  const f = SPILTEKST[id];
  return (
    <>
      <p>
        <SuitText text={tekst(f.hvorfor)} />
      </p>
      {[p.svar, ...(valgt === p.svar ? [] : [valgt])].map((i) => (
        <p className="sp-note" key={i}>
          <SuitText text={TT.tal(tekst(f.valg[i]), p.tal.valg[i], p.tal.af)} />
        </p>
      ))}
    </>
  );
}

interface Props {
  saved: SpSaved;
  update(next: SpSaved): void;
  onTilbage(): void;
  /** DDS til "Spil spillet selv"; i testene en løser i Node. */
  loeser?: Loeser;
  /** Runden (kun testene); ellers vælges fem spil. */
  runde?: string[];
}

export function Hovedet({ saved, update, onTilbage, loeser, runde: given }: Props) {
  const [runde, setRunde] = useState(() => given ?? vaelgRunde(kendte(saved), randomSeed()));
  const [nr, setNr] = useState(0);
  const [fare, setFare] = useState<Fare | null>(null);
  const [valgt, setValgt] = useState<number | null>(null);
  const [xp, setXp] = useState(0);
  const [rigtige, setRigtige] = useState({ farer: 0, planer: 0 });
  const [spiller, setSpiller] = useState(false);
  const kort = useRef<HTMLElement>(null);
  // På en telefon står man nede ved svarknapperne; domme og forklaring rulles frem.
  useEffect(() => {
    if (valgt !== null && kort.current && kort.current.getBoundingClientRect().top < 0) kort.current.scrollIntoView?.({ block: 'start' });
  }, [valgt]);

  function nulstil() {
    setFare(null);
    setValgt(null);
    setSpiller(false);
    setXp(0);
    window.scrollTo?.(0, 0);
  }

  function naeste() {
    nulstil();
    setNr((n) => n + 1);
  }

  function nyRunde() {
    nulstil();
    setRunde(vaelgRunde(kendte(saved), randomSeed()));
    setNr(0);
    setRigtige({ farer: 0, planer: 0 });
  }

  const hoved = (
    <header className="screen-head">
      <h1>{HT.titel()}</h1>
      <Info topic={HT.titel()}>
        <InfoList topics={HT.hjaelp()} />
      </Info>
    </header>
  );
  const tilbage = (
    <div className="sp-indstillinger">
      <button type="button" className="btn wide" onClick={onTilbage}>
        {HT.tilbage()}
      </button>
    </div>
  );

  const noegle = runde[nr];
  if (!noegle) {
    return (
      <>
        {hoved}
        <section className="card sp-status" aria-labelledby="sp-hovedet-status">
          <h2 id="sp-hovedet-status">{HT.faerdig()}</h2>
          <p>{HT.resultat(rigtige.farer, rigtige.planer, runde.length)}</p>
          <button type="button" className="btn primary wide" onClick={nyRunde}>
            {HT.igen()}
          </button>
          <button type="button" className="btn wide" onClick={onTilbage}>
            {HT.tilbage()}
          </button>
        </section>
      </>
    );
  }

  const o = opgaveFor(noegle);
  const sidste = nr === runde.length - 1;

  if (spiller) {
    return (
      <>
        {hoved}
        {o.kilde === 'travlt' ? (
          <div className="cols">
            <Spil
              opgave={{ kontrakt: o.spil.kontrakt, seed: Number(o.spil.id.slice(1)) * 101 + o.spil.id.charCodeAt(0) }}
              start={begyndStilling(o.spil)}
              alle={alleHaender(o.spil)}
              udenXp
              tilbageTekst={TR.tilFacit()}
              xpGivet
              onFaerdig={() => {}}
              onTilbage={() => setSpiller(false)}
              onNaeste={naeste}
              loeser={loeser}
            />
          </div>
        ) : (
          <Selv key={noegle} p={o.bord} loeser={loeser} onTilbage={() => setSpiller(false)} onNaeste={naeste} />
        )}
        {tilbage}
      </>
    );
  }

  const fareRigtig = fare !== null && erFaren(noegle, fare);
  const visFare = fareRigtig ? fare : fareFor(noegle);

  function svar(i: number) {
    if (valgt !== null || fare === null) return;
    setValgt(i);
    setRigtige((r) => ({ farer: r.farer + (fareRigtig ? 1 : 0), planer: r.planer + (i === o.rigtig ? 1 : 0) }));
    const fundet = saved.hovedet ?? [];
    if (fareRigtig && !fundet.includes(noegle)) {
      setXp(XP_FOR_FARE);
      update({ ...saved, xp: addXp(saved.xp, XP_FOR_FARE), hovedet: [...fundet, noegle] });
    }
  }

  return (
    <>
      {hoved}
      <div className="cols">
        <div className="wide-left">
          <BoardColumn>
            {o.kilde === 'travlt' ? (
              <section className="card sp-bordkort">
                <TravltBord p={o.spil} aabent={valgt !== null} />
              </section>
            ) : (
              <Bord p={o.bord} />
            )}
          </BoardColumn>
        </div>
        <div className="wide-right">
          <section ref={kort} className="card sp-sektion" aria-live="polite">
            <span className="eyebrow">{HT.spilAf(nr + 1, runde.length)}</span>
            {o.fakta.map((t) => (
              <p key={t}>
                <SuitText text={t} />
              </p>
            ))}
            {fare === null ? (
              <>
                <h2 className="sp-spm">{HT.faren()}</h2>
                <div className="sp-trumfsvar">
                  {FARER.map((f) => (
                    <button key={f} type="button" className="btn" data-fare={f} onClick={() => setFare(f)}>
                      {tekst(FARE_TEKST[f])}
                    </button>
                  ))}
                </div>
                <p className="sp-note">{HT.bagefter()}</p>
              </>
            ) : valgt === null ? (
              <>
                <p className="sp-note">{HT.dinFare(tekst(FARE_TEKST[fare]))}</p>
                <h2 className="sp-spm">
                  <SuitText text={o.spoergsmaal} />
                </h2>
                <div className="sp-trumfsvar">
                  {o.svar.map((s, i) => (
                    <button key={i} type="button" className="btn" data-svar={i} onClick={() => svar(i)}>
                      <span>
                        <SuitText text={s} />
                      </span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p className="sp-travlt-dom" data-ok={fareRigtig}>
                  {fareRigtig ? HT.fareRigtig(tekst(FARE_TEKST[visFare!]), xp) : HT.fareForkert(tekst(FARE_TEKST[visFare!]))}
                </p>
                <p className="sp-travlt-dom" data-ok={valgt === o.rigtig}>
                  <SuitText text={valgt === o.rigtig ? TR.rigtigt(o.svar[o.rigtig], 0) : TR.forkert(`${tx('Svaret er', 'The answer is')}: ${o.svar[o.rigtig]}.`)} />
                </p>
                <Facit noegle={noegle} o={o} valgt={valgt} />
                <div className="sp-handlinger">
                  <button type="button" className="btn primary" onClick={naeste}>
                    {sidste ? HT.afslut() : HT.naeste()}
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setSpiller(true);
                      window.scrollTo?.(0, 0);
                    }}
                  >
                    {o.kilde === 'travlt' ? TR.spilPlanen() : TT.spilSelv()}
                  </button>
                </div>
              </>
            )}
          </section>
          {valgt !== null && o.kilde === 'travlt' && <Planer p={o.spil} />}
        </div>
      </div>
      {tilbage}
    </>
  );
}
