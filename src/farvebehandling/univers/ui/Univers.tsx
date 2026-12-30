import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { mulberry32, randomSeed, type Rng } from '../../../engine/rng';
import { aabn, gaaTil } from '../../../ui/adresse';
import { rankText, parseCards } from '../../model/cards';
import type { FbSaved } from '../../storage';
import { aktuelPakke, antalMed, naesteSituation, nyRunde, resultatet, rundensLaengde, setGennemgang, statusFor, svar, type Runde } from '../fremgang';
import { PAKKER, SITUATIONER, type Farve, type Situation, type Spoergsmaal } from '../situationer';
import { fordelingen, haenderne, laesStik, spilPlanen, vundne } from '../spil';
import tal from '../tal.json';
import { chance, erSjaelden, procent, tekst, TU } from '../tekster';
import { Bord } from './Bord';
import { SelvBord } from './SelvBord';
import './univers.css';

/**
 * De 10 hyppigste (SPEC-de-10-hyppigste.md): et læringsunivers for sig ved siden af Farvebehandlings træning, med en
 * forside, en gennemgang pr. situation og Spørg mig. Ingen XP og ingen dage i træk.
 */

const FORSIDE = 'farvebehandling/hyppigste';
const SPOERG = 'farvebehandling/spoerg-mig';
const adressen = (i: number) => `farvebehandling/situation-${i + 1}`;

const HYPPIGHED = tal.hyppighed as Record<string, number>;
const FARVER = tal.farver as Record<string, { bedst: number; planer: Record<string, number> }>;
const talFor = (f: Farve, plan = f.plan) => FARVER[`${f.nord}/${f.syd}:${f.maal}`].planer[plan];
const chancen = (f: Farve, plan = f.plan) => chance(talFor(f, plan));
const kortene = (h: string) => `♠ ${parseCards(h).map(rankText).join(' ')}`;

/** Er underskærmen af Farvebehandling en del af universet? */
export const iUniverset = (under: string) => under === 'hyppigste' || under === 'spoerg-mig' || /^situation-\d+$/.test(under);

interface Props {
  saved: FbSaved;
  update(next: FbSaved): void;
  /** Åbner fanen Analyse med farven. */
  onAnalyse?(farve: Farve): void;
}

/** Forælderen, når brødkrummen ikke viser den: linket er kun synligt under 600 px (`univers.css`). */
function Tilbage({ maal, children }: { maal: string; children: ReactNode }) {
  const tilbage = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    gaaTil(maal);
  };
  return (
    <a className="un-tilbage" href={`#${maal}`} onClick={tilbage}>
      {children}
    </a>
  );
}

/** Boksen på fanen Træning, som fører ind i universet. */
export function UniversBoks({ saved }: { saved: FbSaved }) {
  return (
    <section className="card un-boks" aria-labelledby="un-boks">
      <p className="un-overtitel">{TU.overtitel()}</p>
      <h2 id="un-boks">{TU.titel()}</h2>
      <p>{TU.boks()}</p>
      <Fremgang saved={saved} pakke={aktuelPakke(saved)} />
      <p className="un-lille">{fremgangen(saved, aktuelPakke(saved))}</p>
      <button type="button" className="btn wide" onClick={() => aabn(FORSIDE)}>
        {TU.gaaInd()}
      </button>
    </section>
  );
}

/** Ét felt pr. situation: tomt, halvt (i gang) eller fyldt (lært). Tallene står som tekst ved siden af. */
function Fremgang({ saved, pakke }: { saved: FbSaved; pakke: readonly Situation[] }) {
  return (
    <span className="un-fremgang" aria-hidden="true">
      {pakke.map((s) => (
        <span key={s.id} data-status={statusFor(saved, s.id)} />
      ))}
    </span>
  );
}

/** Pakkens første og sidste nummer. */
const numrene = (pakke: readonly Situation[]): [number, number] => {
  const fra = SITUATIONER.indexOf(pakke[0]) + 1;
  return [fra, fra + pakke.length - 1];
};
/** "0 af 10 lært · 0 i gang"; ved de næste pakker med numrene foran. */
const fremgangen = (saved: FbSaved, pakke: readonly Situation[]) =>
  (pakke === PAKKER[0] ? '' : TU.numre(...numrene(pakke))) + TU.fremgang(antalMed(saved, 'laert', pakke), antalMed(saved, 'i-gang', pakke), pakke.length);

/** Pakkens situationer med hyppighed og status; hver række åbner gennemgangen. */
function Liste({ saved, pakke }: { saved: FbSaved; pakke: readonly Situation[] }) {
  const [fra] = numrene(pakke);
  return (
    <ol className="un-liste" start={fra}>
      {pakke.map((s, i) => {
        const status = statusFor(saved, s.id);
        return (
          <li key={s.id}>
            <button type="button" onClick={() => aabn(adressen(fra - 1 + i))}>
              <span className="un-nr">{fra + i}</span>
              <span className="un-tekst">
                <span className="un-navnet">{tekst(s.navn)}</span>
                <span className="un-lille">{tekst(s.har)}</span>
              </span>
              <span className="un-tal">
                <span>{chance(HYPPIGHED[s.id])}</span>
                <span className="un-lille" data-status={status}>
                  {TU.status[status]()}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function Univers({ under, saved, update, onAnalyse }: Props & { under: string }) {
  // Runden i Spørg mig bliver her, så den fortsætter efter et kig i en gennemgang.
  const rng = useRef<Rng | null>(null);
  rng.current ??= mulberry32(randomSeed());
  const [runde, setRunde] = useState<Runde>(() => nyRunde(saved, rng.current!));
  useEffect(() => {
    // Nyere browsere svarer med et løfte, som en effekt ikke må returnere.
    void window.scrollTo?.(0, 0);
  }, [under]);
  const spoerg = (id?: string) => {
    setRunde(nyRunde(saved, rng.current!, { kun: id, foer: id ? undefined : runde }));
    aabn(SPOERG);
  };
  const nr = Number(/^situation-(\d+)$/.exec(under)?.[1] ?? 0);
  if (nr) return <Gennemgang key={nr} nr={nr} saved={saved} update={update} onSpoerg={spoerg} onAnalyse={onAnalyse} />;
  if (under === 'spoerg-mig') return <SpoergMig saved={saved} update={update} runde={runde} setRunde={setRunde} onNy={() => setRunde(nyRunde(saved, rng.current!, { foer: runde }))} />;
  // En runde, der er begyndt og ikke færdig, fortsættes fra forsiden.
  const igang = runde.svar.length > 0 && runde.nr < runde.spoergsmaal.length;
  return <Forside saved={saved} igang={igang} onSpoerg={() => (igang ? aabn(SPOERG) : spoerg())} />;
}

function Forside({ saved, igang, onSpoerg }: { saved: FbSaved; igang: boolean; onSpoerg(): void }) {
  const alle = antalMed(saved, 'laert', SITUATIONER) === SITUATIONER.length;
  const naeste = naesteSituation(saved);
  return (
    <div className="un un-forside">
      <Tilbage maal="farvebehandling">{TU.tilbageTilTraening()}</Tilbage>
      <header className="un-hoved">
        <p className="un-overtitel">{TU.overtitel()}</p>
        <h1 className="sidetitel">{TU.titel()}</h1>
      </header>
      <section className="card un-kort-luft un-fremgangskort" aria-label={TU.dinFremgang()}>
        <p>{fremgangen(saved, aktuelPakke(saved))}</p>
        <Fremgang saved={saved} pakke={aktuelPakke(saved)} />
        {!alle && (
          <button type="button" className="btn primary" onClick={() => aabn(adressen(naeste))}>
            {TU.begynd(naeste + 1, statusFor(saved, SITUATIONER[naeste].id) === 'ny')}
          </button>
        )}
      </section>
      <section className="card un-kort-luft" aria-labelledby="un-liste">
        <h2 id="un-liste">{TU.situationerne()}</h2>
        <Liste saved={saved} pakke={PAKKER[0]} />
        <p className="un-lille">{TU.procentNote()}</p>
      </section>
      <div className="un-side">
        <section className="card un-kort-luft" aria-labelledby="un-spoerg">
          <h2 id="un-spoerg">{TU.spoergMig()}</h2>
          <p>{TU.spoergIntro(rundensLaengde(saved))}</p>
          <p className="un-lille">{TU.laertNaar()}</p>
          <button type="button" className="btn wide" onClick={onSpoerg}>
            {TU.blivSpurgt(igang)}
          </button>
        </section>
        <Pakkekort saved={saved} pakke={PAKKER[1]} intro />
      </div>
      <div className="un-flere">
        {PAKKER.slice(2).map((pakke) => (
          <Pakkekort key={pakke[0].id} saved={saved} pakke={pakke} />
        ))}
      </div>
    </div>
  );
}

function Pakkekort({ saved, pakke, intro }: { saved: FbSaved; pakke: (typeof PAKKER)[number]; intro?: boolean }) {
  const [fra, til] = numrene(pakke);
  const sjaeldne = pakke.every((s) => erSjaelden(HYPPIGHED[s.id]));
  return (
    <section className="card un-kort-luft" aria-labelledby={`un-pakke-${fra}`}>
      <div className="un-maerket">
        <h2 id={`un-pakke-${fra}`}>{TU.pakken(fra, til)}</h2>
        {sjaeldne && <span className="un-sjaelden">{TU.sjaeldne()}</span>}
      </div>
      {intro && <p>{TU.pakkeIntro()}</p>}
      {sjaeldne && <p>{TU.sjaeldneIntro(pakke.reduce((sum, s) => sum + HYPPIGHED[s.id], 0) / pakke.length)}</p>}
      <Liste saved={saved} pakke={pakke} />
    </section>
  );
}

/** Farvens fordeling på de fire hænder med en stille henvisning til Fordelingstræneren. */
function Fordelt({ f, vest, oest }: { f: Farve; vest: string; oest: string }) {
  const h = haenderne(f, vest, oest);
  const d = fordelingen(h);
  return (
    <div className="un-stille">
      <h3>{TU.fordeling()}</h3>
      <p>{TU.fordelt(h.S.length, h.W.length, h.N.length, h.E.length, d.moenster.id.replaceAll('-', '\u2011'), procent(d.procent))}</p>
      <p>{TU.sidder(h.N.length, h.S.length, h.W.length, h.E.length, procent(d.sidder))}</p>
      <a href="#fordeling">{TU.oevFordelinger()}</a>
    </div>
  );
}

function Gennemgang({ nr, saved, update, onSpoerg, onAnalyse }: Props & { nr: number; onSpoerg(id: string): void }) {
  const s = SITUATIONER[nr - 1];
  const sjaelden = erSjaelden(HYPPIGHED[s.id]);
  const [valgt, setValgt] = useState(0);
  /** Spil selv i stedet for afspilningen; et tryk på et sit går tilbage til den. */
  const [selv, setSelv] = useState(false);
  const vis = (i: number) => {
    setValgt(i);
    setSelv(false);
  };
  const sit = s.sits[valgt];
  const stik = useMemo(() => sit.stik.map(laesStik), [sit]);
  // Gennemgangen er åbnet: situationen er i gang.
  useEffect(() => {
    if (statusFor(saved, s.id) === 'ny') update(setGennemgang(saved, s.id));
  }, [saved, s.id, update]);
  return (
    <div className="un un-gennemgang">
      <div className="un-vej">
        <Tilbage maal={FORSIDE}>{TU.tilbage()}</Tilbage>
        <nav aria-label={TU.situationer()}>
          {nr > 1 && (
            <button type="button" className="btn un-bagud" onClick={() => aabn(adressen(nr - 2))}>
              {TU.forrigeSituation(nr - 1)}
            </button>
          )}
          {nr < SITUATIONER.length && (
            <button type="button" className="btn" onClick={() => aabn(adressen(nr))}>
              {TU.naesteSituation(nr + 1)}
            </button>
          )}
        </nav>
      </div>
      <header className="un-hoved">
        <p className="un-overtitel un-maerket">
          <span>{TU.nummer(nr, chance(HYPPIGHED[s.id]))}</span>
          {sjaelden && <span className="un-sjaelden">{TU.sjaelden(HYPPIGHED[s.id])}</span>}
        </p>
        <h1 className="sidetitel">{tekst(s.navn)}</h1>
        <p className="un-regel">{tekst(s.regel)}</p>
        <p className="un-lille">{TU.maal(s.eksempel.maal, chancen(s.eksempel))}</p>
      </header>
      <section className="card un-kort-luft un-bordkort" aria-label={TU.bordet()}>
        <div className="un-skift" role="group" aria-label={TU.maade()}>
          {[false, true].map((x) => (
            <button key={String(x)} type="button" className="un-chip" aria-pressed={selv === x} onClick={() => setSelv(x)}>
              {x ? TU.spilSelv() : TU.visMig()}
            </button>
          ))}
        </div>
        {selv ? (
          <SelvBord farve={s.eksempel} lykkes={talFor(s.eksempel)} onAnalyse={onAnalyse && (() => onAnalyse(s.eksempel))} />
        ) : (
          <Bord key={valgt} h={haenderne(s.eksempel, sit.vest, sit.oest)} stik={stik} maal={s.eksempel.maal} />
        )}
      </section>
      <section className="card un-kort-luft un-sits" aria-labelledby="un-sits">
        <h2 id="un-sits">{TU.sits()}</h2>
        <div className="un-valg">
          {s.sits.map((x, i) => {
            const naar = vundne(x.stik.map(laesStik)) >= s.eksempel.maal;
            return (
              <button key={i} type="button" className="un-chip" aria-pressed={!selv && i === valgt} onClick={() => vis(i)}>
                <span className={naar ? 'un-ja' : 'un-nej'}>{naar ? '✓' : '✗'}</span> {tekst(x.navn)}
              </button>
            );
          })}
        </div>
        {selv ? (
          <p>{TU.sitsVises()}</p>
        ) : (
          <>
            <p>{tekst(sit.forklaring)}</p>
            <Fordelt f={s.eksempel} vest={sit.vest} oest={sit.oest} />
          </>
        )}
      </section>
      <div className="un-resten">
        <section className="card un-kort-luft" aria-labelledby="un-hvorfor">
          <h2 id="un-hvorfor">{TU.hvorfor()}</h2>
          {s.hvorfor.map((t, i) => (
            <p key={i}>{tekst(t)}</p>
          ))}
          <h3>{TU.faelde()}</h3>
          <p>{tekst(s.faelde)}</p>
        </section>
        <section className="card un-kort-luft" aria-labelledby="un-ogsaa">
          <h2 id="un-ogsaa">{TU.ogsaa()}</h2>
          <ul className="un-ogsaa">
            {s.ogsaa.map((f) => (
              <li key={`${f.nord}/${f.syd}`}>
                <span>{TU.overFor(kortene(f.nord), kortene(f.syd))}</span>
                <span className="un-lille">{TU.stikOgChance(f.maal, chancen(f))}</span>
              </li>
            ))}
          </ul>
          <button type="button" className="btn wide" onClick={() => onSpoerg(s.id)}>
            {TU.spoergOm()}
          </button>
        </section>
      </div>
    </div>
  );
}

const planer = (s: Situation, f: Spoergsmaal) => [f.rigtig ?? s.rigtig, ...s.forkerte];

interface RundeProps extends Props {
  runde: Runde;
  setRunde(r: Runde): void;
  /** En ny, blandet runde. */
  onNy(): void;
}

function SpoergMig(props: RundeProps) {
  const { runde } = props;
  useEffect(() => {
    void window.scrollTo?.(0, 0);
  }, [runde.nr, runde.spoergsmaal]);
  return runde.nr < runde.spoergsmaal.length ? <Spoergsmaalet key={runde.nr} {...props} /> : <Resultat {...props} />;
}

/** Runden er slut: hvad der sidder, og hvad der er værd at se igen. */
function Resultat({ saved, runde, onNy }: RundeProps) {
  const { rigtige, igen, sidder } = resultatet(runde);
  const liste = (id: string, titel: string, situationer: Situation[], hoejre: (s: Situation) => string) =>
    situationer.length > 0 && (
      <>
        <h2 id={id}>{titel}</h2>
        <ul className="un-liste" aria-labelledby={id}>
          {situationer.map((s) => {
            const i = SITUATIONER.indexOf(s);
            return (
              <li key={s.id}>
                <button type="button" onClick={() => aabn(adressen(i))}>
                  <span className="un-nr">{i + 1}</span>
                  <span className="un-tekst">
                    <span className="un-navnet">{tekst(s.navn)}</span>
                    <span className="un-lille">{tekst(s.har)}</span>
                  </span>
                  <span className="un-tal un-lille" data-status={statusFor(saved, s.id)}>
                    {hoejre(s)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </>
    );
  return (
    <div className="un un-spoerg">
      <Tilbage maal={FORSIDE}>{TU.tilbage()}</Tilbage>
      <header className="un-hoved">
        <p className="un-overtitel">{TU.resultat()}</p>
        <h1 className="sidetitel">{TU.antalSvar(rigtige, runde.spoergsmaal.length)}</h1>
        <p className="un-regel">{TU.resultatNote(igen.length)}</p>
      </header>
      <section className="card un-kort-luft un-resultat" aria-label={TU.resultat()}>
        {liste('un-igen', TU.igen(), igen, () => TU.tilGennemgang())}
        {liste('un-sidder', TU.sidderNu(), sidder, (s) => (statusFor(saved, s.id) === 'laert' ? TU.status.laert() : TU.naestenLaert()))}
        <div className="un-videre">
          <button type="button" className="btn primary" onClick={onNy}>
            {TU.nyRunde()}
          </button>
          <button type="button" className="btn" onClick={() => gaaTil(FORSIDE)}>
            {TU.faerdig()}
          </button>
        </div>
      </section>
    </div>
  );
}

function Spoergsmaalet({ saved, update, runde, setRunde }: RundeProps) {
  const q = runde.spoergsmaal[runde.nr];
  const svaret = runde.nr < runde.svar.length;
  const { plan: valgt, laert } = runde.svar[runde.nr] ?? { plan: null, laert: false };
  const bord = useRef<HTMLElement>(null);
  const { situation: s } = q;
  const f = s.spoergsmaal[q.nummer];
  const h = haenderne(f, f.vest, f.oest);
  const stik = useMemo(() => spilPlanen(f, f.vest, f.oest), [f]);

  function svarer(plan: number) {
    const naeste = svar(saved, s.id, plan === 0);
    setRunde({ ...runde, svar: [...runde.svar, { plan, laert: statusFor(saved, s.id) !== 'laert' && statusFor(naeste, s.id) === 'laert' }] });
    update(naeste);
  }
  // Bordet, hvor planen nu spilles, skal kunne ses.
  useEffect(() => {
    if (svaret) bord.current?.scrollIntoView?.({ block: 'nearest' });
  }, [svaret]);

  return (
    <div className="un un-spoerg">
      <Tilbage maal={FORSIDE}>{TU.tilbage()}</Tilbage>
      <header className="un-hoved">
        <p className="un-overtitel">{TU.spoergsmaalNr(runde.nr + 1, runde.spoergsmaal.length)}</p>
        <h1 className="sidetitel">{TU.spoergMig()}</h1>
      </header>
      <section ref={bord} className="card un-kort-luft un-bordkort" aria-label={svaret ? TU.spilles() : TU.bordet()}>
        <Bord key={String(svaret)} h={h} stik={stik} maal={f.maal} skjult={!svaret} auto={svaret} />
      </section>
      <section className="card un-kort-luft un-svar" aria-labelledby="un-q">
        <h2 id="un-q">{TU.spoergsmaal(f.maal)}</h2>
        <div className="un-planer">
          {q.orden.map((plan) => {
            const tilstand = !svaret ? '' : plan === 0 ? ' right' : plan === valgt ? ' wrong' : '';
            return (
              <button key={plan} type="button" className={`choice un-plan${tilstand}`} disabled={svaret} onClick={() => svarer(plan)}>
                <span>
                  {svaret && plan === 0 ? '✓ ' : svaret && plan === valgt ? '✗ ' : ''}
                  {tekst(planer(s, f)[plan])}
                </span>
                {svaret && <span className="un-tal">{chancen(f, plan === 0 ? f.plan : f.forkerte[plan - 1])}</span>}
              </button>
            );
          })}
        </div>
        <div role="status" className="un-dom">
          {/* Fælden handler om den første forkerte plan; ellers forklares den rigtige. */}
          {svaret && (
            <p>
              <strong>{valgt === 0 ? TU.rigtigt() : TU.forkert()}</strong> {tekst(valgt === 1 ? s.faelde : s.hvorfor[0])}
              {laert && <strong> {TU.laertNu(tekst(s.navn))}</strong>}
            </p>
          )}
        </div>
        {svaret && (
          <div className="un-videre">
            <button type="button" className="btn primary" onClick={() => setRunde({ ...runde, nr: runde.nr + 1 })}>
              {runde.nr + 1 < runde.spoergsmaal.length ? TU.naesteSpoergsmaal() : TU.seResultat()}
            </button>
            <button type="button" className="btn" onClick={() => aabn(adressen(SITUATIONER.indexOf(s)))}>
              {TU.seGennemgang()}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

