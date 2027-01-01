import { useState } from 'react';
import { addXp } from '../../../engine/xp';
import { formatInt } from '../../../engine/format';
import { randomSeed } from '../../../engine/rng';
import { getLang, tx } from '../../../i18n';
import { BoardColumn } from '../../../ui/BoardColumn';
import { Info, InfoList } from '../../../ui/Info';
import { SuitText } from '../../../ui/SuitText';
import type { Kort, Spiller } from '../../dds/dds';
import { kontraktNavn, type Tekst } from '../../model/forklaring';
import { kortTekst } from '../../spil/tekster';
import type { Loeser } from '../../spil/spil';
import type { SpSaved } from '../../storage';
import { HaandTekst, Spil } from '../../ui/Spil';
import { SPIL, XP_FOR_SVAR, alleHaender, begyndStilling, erFarvekontrakt, essetHos, forloeb, hvorfor, procent, vaelgRunde, type TravltSpil, type TravltType } from '../travlt';

/**
 * Hvem har travlt? (docs/specs/SPEC-hvem-har-travlt.md): fire spil i en runde, ét spørgsmål pr. spil, facit med to
 * navngivne planer og "Spil planen". 10 XP første gang et spil besvares rigtigt; de løste spil står i det valgfrie felt
 * `travlt` i `spilplan:v1`.
 */

const tekst = (t: Tekst) => (getLang() === 'en' ? t.en : t.da);
const kortNavn = (k: Kort) => kortTekst(k, getLang() !== 'en');
const NAVN: Record<Spiller, Tekst> = {
  N: { da: 'Nord', en: 'North' },
  E: { da: 'Øst', en: 'East' },
  S: { da: 'Syd', en: 'South' },
  W: { da: 'Vest', en: 'West' },
};

export const TR = {
  titel: () => tx('Hvem har travlt?', 'Who is in a hurry?'),
  hjaelp: () => [
    {
      id: 'spil',
      title: tx('Spillene', 'The deals'),
      text: tx(
        'Udspillet ligger på bordet i 3NT eller en udgang i farve, og du svarer på ét spørgsmål om tempo, hold-up, den farlige hånd eller rækkefølgen af chancer. Et spil giver 10 XP, første gang det besvares rigtigt.',
        'The opening lead is on the table in 3NT or a suit game, and you answer one question about tempo, hold-up, the danger hand or the order of chances. A deal gives 10 XP the first time it is answered correctly.',
      ),
    },
    {
      id: 'tal',
      title: tx('Tallene', 'The numbers'),
      text: tx(
        'Hver plan følges uden at se modhænderne og prøves mod 1.000 fordelinger, der passer til udspillet og det, opgaven oplyser. Modspillet ser alle kort, så tallene er forsigtige.',
        'Each plan is followed without seeing the defenders’ hands and tried on 1,000 layouts that fit the lead and what the task tells you. The defenders see all cards, so the numbers are cautious.',
      ),
    },
  ],
  intro: () => tx('Udspillet ligger på bordet i 3NT, 4♥ eller 4♠. Ét spørgsmål pr. spil om tempo, hold-up, den farlige hånd og rækkefølgen af chancer.', 'The opening lead is on the table in 3NT, 4♥ or 4♠. One question per deal about tempo, hold-up, the danger hand and the order of chances.'),
  loest: (n: number, alle: number) => tx(`${n} af ${alle} spil er løst`, `${n} of ${alle} deals solved`),
  start: () => tx('Start (4 spil)', 'Start (4 deals)'),
  opgave: (i: number, n: number, t: string) => tx(`Opgave ${i} af ${n} · ${t}`, `Task ${i} of ${n} · ${t}`),
  typer: (t: TravltType) => ({ farlig: tx('Den farlige hånd', 'The danger hand'), holdup: tx('Hold-up', 'Hold-up'), tempo: tx('Tempo', 'Tempo'), raekkefoelge: tx('Rækkefølge af chancer', 'Order of chances') })[t],
  nord: () => tx('Nord · bordet', 'North · dummy'),
  syd: () => tx('Syd · dig', 'South · you'),
  udspil: (k: string) => tx(`Udspil ${k}`, `Lead ${k}`),
  ukendt: () => '?',
  bordet: () => tx('Spillet', 'The deal'),
  svar: () => tx('Svar', 'Answer'),
  meldeforloeb: () => tx('Meldeforløbet', 'The auction'),
  pas: () => tx('pas', 'pass'),
  rigtigt: (s: string, xp: number) => (xp > 0 ? tx(`✓ Rigtigt: ${s} · +${xp} XP`, `✓ Right: ${s} · +${xp} XP`) : tx(`✓ Rigtigt: ${s}`, `✓ Right: ${s}`)),
  forkert: (s: string) => tx(`✗ Forkert. ${s}`, `✗ Wrong. ${s}`),
  svarTekst: (p: TravltSpil) => {
    const s = tekst(p.svar[p.facit]);
    if (p.type === 'raekkefoelge') return `${s}.`;
    if (p.type === 'farlig') return p.facit === 2 ? tx('Det er lige meget, hvem der kommer ind.', 'It does not matter who gets in.') : tx(`${s} må ikke komme ind.`, `${s} must not get in.`);
    if (p.type === 'holdup') return tx(`Esset tages ${s.toLowerCase()}.`, `The ace is taken ${s.toLowerCase()}.`);
    return tx(`Modparten må komme ind ${s.toLowerCase()}.`, `The opponents may get in ${s.toLowerCase()}.`);
  },
  hvorfor: () => tx('Hvorfor', 'Why'),
  esset: () => tx('Hvem har esset?', 'Who has the ace?'),
  planer: () => tx('Planerne', 'The plans'),
  plan: () => tx('Plan', 'Plan'),
  holder: () => tx('Holder kontrakten', 'Contract makes'),
  anbefalet: () => tx('Anbefalet', 'Recommended'),
  beregnet: (n: number, farve: boolean) =>
    farve
      ? tx(`Beregnet over ${formatInt(n)} fordelinger, der passer til udspillet og det, opgaven oplyser. Modspillet ser alle kort, så tallene er forsigtige.`, `Computed over ${formatInt(n)} layouts that fit the lead and what the task tells you. The defenders see all cards, so the numbers are cautious.`)
      : tx(`Beregnet over ${formatInt(n)} fordelinger, der passer til udspillet og stik 1. Modspillet ser alle kort, så tallene er forsigtige.`, `Computed over ${formatInt(n)} layouts that fit the lead and trick 1. The defenders see all cards, so the numbers are cautious.`),
  spilPlanen: () => tx('Spil planen', 'Play the plan'),
  naeste: () => tx('Næste spil', 'Next deal'),
  afslut: () => tx('Afslut runden', 'Finish the round'),
  tilFacit: () => tx('Tilbage til facit', 'Back to the solution'),
  tilbage: () => tx('Tilbage til Spilplan', 'Back to Game plan'),
  faerdig: () => tx('Runden er gennemført', 'The round is finished'),
  resultat: (r: number, n: number) => tx(`${r} af ${n} rigtige`, `${r} of ${n} correct`),
  igen: () => tx('Ny runde', 'New round'),
};

export const antalTravlt = (saved: SpSaved) => (saved.travlt ?? []).filter((id) => SPIL.some((p) => p.id === id)).length;

/** Kortet på Spilplans forside. */
export function TravltKort({ saved, onAabn }: { saved: SpSaved; onAabn(): void }) {
  const n = antalTravlt(saved);
  return (
    <section className="card sp-travlt" aria-labelledby="sp-travlt">
      <div className="with-info">
        <h2 id="sp-travlt">{TR.titel()}</h2>
        <Info topic={TR.titel()}>
          <InfoList topics={TR.hjaelp()} />
        </Info>
      </div>
      <p>
        <SuitText text={TR.intro()} />
      </p>
      <p className="sp-fed">{TR.loest(n, SPIL.length)}</p>
      <progress className="sp-fremgang" max={SPIL.length} value={n} aria-label={TR.loest(n, SPIL.length)} />
      <button type="button" className="btn primary wide" onClick={onAabn}>
        {TR.start()}
      </button>
    </section>
  );
}

/** Bordet: hænderne (Vest og Øst skjulte før svaret) og kontrakten med udspillet på et hvidt mærke i midten. */
export function Bord({ p, aabent }: { p: TravltSpil; aabent: boolean }) {
  const h = alleHaender(p);
  const side = (s: 'W' | 'E') => (
    <>
      <span className="sp-navn">{tekst(NAVN[s])}</span>
      {aabent ? <HaandTekst kort={h[s]} /> : <span className="sp-skjult">{TR.ukendt()}</span>}
    </>
  );
  return (
    <figure className="sp-bord sp-travlt-bord" aria-label={TR.bordet()}>
      <div className="sp-plads sp-nord">
        <span className="sp-navn">{TR.nord()}</span>
        <HaandTekst kort={h.N} />
      </div>
      <div className="sp-plads sp-vest">{side('W')}</div>
      <div className="sp-kompas sp-felt sp-travlt-midt">
        <span className={erFarvekontrakt(p) ? 'sp-udspil' : undefined}>
          <SuitText text={kontraktNavn(p.kontrakt)} />
        </span>
        <span className="sp-udspil">
          <SuitText text={TR.udspil(kortNavn(p.udspil))} />
        </span>
      </div>
      <div className="sp-plads sp-oest">{side('E')}</div>
      <div className="sp-plads sp-syd">
        <HaandTekst kort={h.S} />
        <span className="sp-navn">{TR.syd()}</span>
      </div>
    </figure>
  );
}

/** Kun 3NT: 1NT af Syd og 3NT af Nord; højst fire meldinger pr. linje med Vest først. */
function Melding() {
  const celler = ['', '', '', '1NT', TR.pas(), '3NT', TR.pas(), TR.pas(), TR.pas()];
  return (
    <div className="sp-travlt-meldinger" role="group" aria-label={TR.meldeforloeb()}>
      {(['W', 'N', 'E', 'S'] as const).map((s) => (
        <b key={s}>{tekst(NAVN[s])}</b>
      ))}
      {celler.map((c, i) => (
        <span key={i}>{c}</span>
      ))}
    </div>
  );
}

/** Facits forklaring og, hvor modparten har et es at holde øje med, hvem der har det; deles med "Med hovedet ved bordet". */
export function Forklaring({ p }: { p: TravltSpil }) {
  const esset = essetHos(p);
  return (
    <>
      <h2>{TR.hvorfor()}</h2>
      {hvorfor(p).map((t, i) => (
        <p key={i}>
          <SuitText text={tekst(t)} />
        </p>
      ))}
      {esset && (
        <>
          <h3>{TR.esset()}</h3>
          {esset.map((t, i) => (
            <p key={i}>
              <SuitText text={tekst(t)} />
            </p>
          ))}
        </>
      )}
    </>
  );
}

/** Planerne med, hvor tit kontrakten holder. */
export function Planer({ p }: { p: TravltSpil }) {
  // Holder alle planer lige tit, er der ingen at anbefale.
  const anbefaling = p.planer.some((x) => x.holdt < p.planer[p.plan].holdt);
  return (
    <section className="card sp-sektion" aria-labelledby="sp-travlt-planer">
      <h2 id="sp-travlt-planer">{TR.planer()}</h2>
      <table className="sp-tabel sp-travlt-planer">
        <thead>
          <tr>
            <th scope="col">{TR.plan()}</th>
            <th scope="col">{TR.holder()}</th>
          </tr>
        </thead>
        <tbody>
          {p.planer.map((plan, i) => (
            <tr key={i} data-anbefalet={anbefaling && i === p.plan}>
              <th scope="row">
                {anbefaling && i === p.plan && <span className="eyebrow">{TR.anbefalet()}</span>}
                <SuitText text={tekst(plan.navn)} />
              </th>
              <td className="sp-tal">{procent(p, plan)} %</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="sp-note">{TR.beregnet(p.antal, erFarvekontrakt(p))}</p>
    </section>
  );
}

interface Props {
  saved: SpSaved;
  update(next: SpSaved): void;
  onTilbage(): void;
  /** DDS til "Spil planen"; i testene en løser i Node. */
  loeser?: Loeser;
  /** Runden (kun testene); ellers vælges fire spil. */
  runde?: TravltSpil[];
  fordelinger?: number;
}

export function Travlt({ saved, update, onTilbage, loeser, runde: given, fordelinger }: Props) {
  const [runde, setRunde] = useState<TravltSpil[]>(() => given ?? vaelgRunde(saved.travlt ?? [], randomSeed()));
  const [nr, setNr] = useState(0);
  const [svar, setSvar] = useState<number | null>(null);
  const [rigtige, setRigtige] = useState(0);
  const [fikXp, setFikXp] = useState(false);
  const [spiller, setSpiller] = useState(false);
  const p = runde[nr];

  function svarPaa(i: number) {
    if (svar !== null) return;
    setSvar(i);
    if (i !== p.facit) return;
    setRigtige((r) => r + 1);
    const foer = saved.travlt ?? [];
    const ny = !foer.includes(p.id);
    setFikXp(ny);
    if (ny) update({ ...saved, xp: addXp(saved.xp, XP_FOR_SVAR), travlt: [...foer, p.id] });
  }

  function naeste() {
    setSvar(null);
    setSpiller(false);
    setFikXp(false);
    setNr(nr + 1);
    window.scrollTo?.(0, 0);
  }

  function nyRunde() {
    setRunde(vaelgRunde(saved.travlt ?? [], randomSeed()));
    setNr(0);
    setRigtige(0);
    setSvar(null);
    window.scrollTo?.(0, 0);
  }

  const hoved = (
    <header className="screen-head">
      <h1>{TR.titel()}</h1>
    </header>
  );
  if (!p) {
    return (
      <>
        {hoved}
        <section className="card sp-status" aria-labelledby="sp-travlt-status">
          <h2 id="sp-travlt-status">{TR.faerdig()}</h2>
          <p>{TR.resultat(rigtige, runde.length)}</p>
          <button type="button" className="btn primary wide" onClick={nyRunde}>
            {TR.igen()}
          </button>
          <button type="button" className="btn wide" onClick={onTilbage}>
            {TR.tilbage()}
          </button>
        </section>
      </>
    );
  }

  const sidst = nr === runde.length - 1;
  if (spiller) {
    return (
      <>
        {hoved}
        <div className="cols">
          <Spil
            opgave={{ kontrakt: p.kontrakt, seed: Number(p.id.slice(1)) * 101 + p.id.charCodeAt(0) }}
            start={begyndStilling(p)}
            alle={alleHaender(p)}
            udenXp
            tilbageTekst={TR.tilFacit()}
            xpGivet
            onFaerdig={() => {}}
            onTilbage={() => setSpiller(false)}
            onNaeste={naeste}
            loeser={loeser}
            fordelinger={fordelinger}
          />
        </div>
      </>
    );
  }

  const korrekt = svar === p.facit;
  return (
    <>
      {hoved}
      <div className="cols">
        <div className="wide-left">
          <BoardColumn>
            <section className="card sp-bordkort">
              <Bord p={p} aabent={svar !== null} />
            </section>
          </BoardColumn>
        </div>
        <div className="wide-right">
          <section className="card sp-sektion">
            <span className="eyebrow">{TR.opgave(nr + 1, runde.length, TR.typer(p.type))}</span>
            {!erFarvekontrakt(p) && <Melding />}
            <p className="sp-note">
              <SuitText text={tekst(forloeb(p))} />
            </p>
            <h2>
              <SuitText text={tekst(p.spm)} />
            </h2>
            <div className="sp-travlt-svar" role="group" aria-label={TR.svar()}>
              {p.svar.map((s, i) => (
                <button key={i} type="button" className="btn wide" aria-pressed={svar === null ? undefined : svar === i} disabled={svar !== null} data-facit={svar !== null && i === p.facit} onClick={() => svarPaa(i)}>
                  {tekst(s)}
                </button>
              ))}
            </div>
          </section>
          {svar !== null && (
            <>
              <section className="card sp-sektion" aria-live="polite">
                <p className="sp-travlt-dom" data-ok={korrekt}>
                  <SuitText text={korrekt ? TR.rigtigt(TR.svarTekst(p), fikXp ? XP_FOR_SVAR : 0) : TR.forkert(TR.svarTekst(p))} />
                </p>
                <Forklaring p={p} />
              </section>
              <Planer p={p} />
              <div className="sp-handlinger sp-spilknapper">
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setSpiller(true);
                    window.scrollTo?.(0, 0);
                  }}
                >
                  {TR.spilPlanen()}
                </button>
                <button type="button" className="btn primary" onClick={naeste}>
                  {sidst ? TR.afslut() : TR.naeste()}
                </button>
              </div>
            </>
          )}
          <button type="button" className="btn wide" onClick={onTilbage}>
            {TR.tilbage()}
          </button>
        </div>
      </div>
    </>
  );
}
