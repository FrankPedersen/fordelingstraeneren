import { useEffect, useState, type ReactNode } from 'react';
import type { Card } from '../../domain/cards';
import { getLang } from '../../i18n';
import { BoardColumn } from '../../ui/BoardColumn';
import { FarveTegn } from '../../ui/FarveTegn';
import { SuitText } from '../../ui/SuitText';
import { bedoem, type Dom, type Svar } from '../model/dom';
import {
  BOG_NOTER,
  dobbeltdummyLinjer,
  FARVE,
  farveForklaring,
  forbehold,
  kildeLinjer,
  bedsteKilde,
  chanceKort,
  kontraktNavn,
  regelTekst,
  TEMPO_LINJE,
  tempoGaelder,
  underskudGaelder,
  UNDERSKUD_LINJE,
  underskudTekst,
  VED_FLERE,
  type Tekst,
} from '../model/forklaring';
import type { Kilde } from '../model/kilder';
import { BOGENS_SPIL, type SpilplanOpgave } from '../model/opgaver';
import { farvensValoerer, type Regnskab } from '../model/regnskab';
import type { SpArt } from '../storage';
import type { Loeser } from '../spil/spil';
import { Spil } from './Spil';
import { T } from './tekster';

/**
 * Opgaven og facit i samme HTML ved alle bredder (SPEC-spilplan.md, trin 3, board 3–12 og 14–15 i mock-up'en; board 11C
 * er facit). Grænsefladen står øverst i `src/spilplan/skaerme/hjaelp.tsx`.
 *
 * Roden er `.cols` som de andre spors opgaver: hovedet står over hele bredden, bordet i venstre spalte (`BoardColumn`) og
 * spørgsmålet eller facit i højre (`.wide-right`). I facit for opgave 1–3 står bordet ikke øverst (ved 390 px kommer
 * Alle fire hænder efter kilderne); fra 1000 px står Alle fire hænder i venstre spalte, kun med CSS.
 */
export interface OpgaveProps {
  opgave: SpilplanOpgave;
  /** Hovedet: "Dagens session · opgave 2 af 4" eller "Vælg selv · opgave 1 af 4". */
  art: SpArt;
  nummer: number;
  antal: number;
  /** Med svaret viser skærmen facit. */
  svar?: Svar;
  onSvar(svar: Svar): void;
  onNaeste(): void;
  /** Spil spillet selv (SPEC-spilplan-v2.md, trin 3): har spillet givet XP i sessionen, og hvad sker der, når det er færdigt. */
  spilXpGivet?: boolean;
  onSpilFaerdig?(): void;
  /** DDS og antal blandinger i testene; ellers arbejderen. */
  spilLoeser?: Loeser;
  spilFordelinger?: number;
}

const tekst = (t: Tekst) => (getLang() === 'en' ? t.en : t.da);
const VALOER = (v: number) => (v >= 11 ? T.honnoerer[14 - v] : String(v));

/** Kortene i farven som "D105" ("Q105" på engelsk); en renonce er "–". */
function kortTekst(haand: readonly Card[], farve: number): string {
  const v = farvensValoerer(haand, farve);
  return v.length ? v.map(VALOER).join('') : '–';
}

/** Hånden farve for farve, fx "♠ K73 ♥ 6542 ♦ K92 ♣ EB3"; kun ♥ og ♦ er røde. */
function Haand({ kort, farver = [0, 1, 2, 3] }: { kort: readonly Card[]; farver?: readonly number[] }) {
  return (
    <span className="sp-haand">
      {farver.map((f) => (
        <span key={f} className="sp-farvelinje">
          <FarveTegn tegn={FARVE[f]} /> {kortTekst(kort, f)}
        </span>
      ))}
    </span>
  );
}

/** Bogens spil (5, 2 eller 1) for en opgave fra datasættets faste hænder; ellers null. */
const bogensSpil = (o: SpilplanOpgave): number | null => (o.ref.liste === 'faste' && o.nr !== 0 ? BOGENS_SPIL[o.nr] : null);


/** Modpartens kort i farven (opgave 0), fx "K B 10 7 4 3". */
function mangler(o: SpilplanOpgave, farve: number): string {
  const har = new Set([...farvensValoerer(o.haender.nord, farve), ...farvensValoerer(o.haender.syd, farve)]);
  const ud: string[] = [];
  for (let v = 14; v >= 2; v--) if (!har.has(v)) ud.push(VALOER(v));
  return ud.join(' ');
}

/**
 * Bordet som klassisk diagram: Nord · bordet øverst, Vest og Øst ved siderne og Syd · dig nederst. I opgaven er Vest og
 * Øst "?"; med `alle` står deres kort. I opgave 0 står kun farven, og midten viser modpartens kort.
 */
function Bord({ o, alle, farver, midte }: { o: SpilplanOpgave; alle: boolean; farver?: readonly number[]; midte: string }) {
  const [n, v, oe, s] = T.kompas;
  return (
    <figure className="sp-bord" aria-label={T.bordet}>
      <div className="sp-plads sp-nord">
        <span className="sp-navn">{T.nordBordet}</span>
        <Haand kort={o.haender.nord} farver={farver} />
      </div>
      <div className="sp-plads sp-vest">
        <span className="sp-navn">{T.vest}</span>
        {alle ? <Haand kort={o.haender.vest} /> : <span className="sp-skjult">?</span>}
      </div>
      {/* Bogstaverne står før midten, så kontrakten ikke står op ad et bogstav i teksten (fx "4♠E"); grid placerer dem. */}
      <div className="sp-kompas" aria-hidden="true">
        <span className="sp-k-n">{n}</span>
        <span className="sp-k-v">{v}</span>
        <span className="sp-k-oe">{oe}</span>
        <span className="sp-k-s">{s}</span>
        <span className="sp-k-midte">
          <SuitText text={midte} />
        </span>
      </div>
      <div className="sp-plads sp-oest">
        <span className="sp-navn">{T.oest}</span>
        {alle ? <Haand kort={o.haender.oest} /> : <span className="sp-skjult">?</span>}
      </div>
      <div className="sp-plads sp-syd">
        <Haand kort={o.haender.syd} farver={farver} />
        <span className="sp-navn">{T.sydDig}</span>
      </div>
    </figure>
  );
}

/** Noten om trumfhånden under bordet i 4♥/4♠. */
function trumfNote(r: Regnskab, o: SpilplanOpgave): string | null {
  if (r.art !== 'farve') return null;
  const nord = r.trumfhaand === 'N';
  const lang = farvensValoerer(nord ? o.haender.nord : o.haender.syd, r.trumf).length;
  const kort = farvensValoerer(nord ? o.haender.syd : o.haender.nord, r.trumf).length;
  return T.trumfhaand(nord, lang > kort);
}

/** Bordet øverst i opgaven (og i facit for opgave 0) med kontrakten eller farven over det. */
function BordKort({ o }: { o: SpilplanOpgave }) {
  const r = o.facit.regnskab;
  if (o.nr === 0 && o.farve !== null) {
    const f = FARVE[o.farve];
    const etiket = r.art === 'sans' ? T.farven : T.farvenFarve(kontraktNavn(r.kontrakt), r.trumfhaand === 'N');
    return (
      <section className="card sp-bordkort">
        <span className="eyebrow">
          <SuitText text={etiket} />
        </span>
        <Bord o={o} alle={false} farver={[o.farve]} midte={T.mangler(mangler(o, o.farve))} />
        <p className="sp-note">
          <SuitText text={T.kunFarven(f, r.art === 'sans')} />
        </p>
      </section>
    );
  }
  const note = trumfNote(r, o);
  return (
    <section className="card sp-bordkort">
      <span className="eyebrow">
        <SuitText text={T.kontraktLinje(kontraktNavn(o.kontrakt))} />
      </span>
      <Bord o={o} alle={false} midte={kontraktNavn(o.kontrakt)} />
      {note && <p className="sp-note">{note}</p>}
    </section>
  );
}

/** Talpanelet: display, 1–9, ⌫, 0 og Svar (som Håndevalueringens, uden ½ og ¼). Højst to cifre. */
export function Talpanel({ onSvar }: { onSvar(tal: number): void }) {
  const [tal, setTal] = useState('');
  const tast = (c: string) => setTal((t) => (t.length >= 2 ? t : t === '0' ? c : t + c));
  const slet = () => setTal((t) => t.slice(0, -1));
  const svar = () => {
    if (tal !== '') onSvar(Number(tal));
  };
  useEffect(() => {
    const tryk = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      if (/^[0-9]$/.test(e.key)) tast(e.key);
      else if (e.key === 'Backspace') slet();
      else if (e.key === 'Enter' && (e.target === document.body || (e.target as HTMLElement).tabIndex === -1)) svar();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', tryk);
    return () => window.removeEventListener('keydown', tryk);
  });
  return (
    <div className="sp-talpanel">
      <output className="sp-display" aria-live="polite" aria-label={T.dinTal}>
        {tal === '' ? '·' : tal}
      </output>
      <div className="sp-taster">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((c) => (
          <button key={c} type="button" className="sp-tast" onClick={() => tast(c)}>
            {c}
          </button>
        ))}
        <button type="button" className="sp-tast" aria-label={T.slet} onClick={slet}>
          ⌫
        </button>
        <button type="button" className="sp-tast" onClick={() => tast('0')}>
          0
        </button>
        <button type="button" className="sp-tast sp-svar btn primary" disabled={tal === ''} onClick={svar}>
          {T.svar}
        </button>
      </div>
    </div>
  );
}

/** Farvens tilstand efter svaret i Find kilden. */
type Tilstand = 'kilde' | 'mangler' | 'ikke-kilde' | 'valgt-ikke-kilde';
function tilstand(f: number, kilderne: readonly number[], valgt: readonly number[]): Tilstand {
  if (kilderne.includes(f)) return valgt.includes(f) ? 'kilde' : 'mangler';
  return valgt.includes(f) ? 'valgt-ikke-kilde' : 'ikke-kilde';
}

/**
 * Farveknapperne i Find kilden: flervalg med `aria-pressed`. Efter svaret (`kilderne`) står de stadig med tilstanden og
 * dens tekst ("✓ kilde", "kilde · mangler", "ikke kilde" eller "ikke kilde · valgt") og kan ikke trykkes.
 */
function Farveknapper({ valgt, onSkift, kilderne }: { valgt: readonly number[]; onSkift?(f: number): void; kilderne?: readonly number[] }) {
  return (
    <div className="sp-farveknapper" role="group" aria-label={T.farverne}>
      {[0, 1, 2, 3].map((f) => {
        const t = kilderne ? tilstand(f, kilderne, valgt) : undefined;
        return (
          <button
            key={f}
            type="button"
            className="sp-farveknap"
            aria-pressed={valgt.includes(f)}
            data-tilstand={t}
            disabled={!onSkift}
            onClick={() => onSkift?.(f)}
          >
            <span className="sp-farvesymbol">
              <SuitText text={FARVE[f]} />
            </span>
            {t && <span className="sp-tilstand"> {T.tilstand[t]}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Spørgsmålet med talpanelet eller farveknapperne (før svaret). */
function Spoergsmaal({ o, onSvar }: { o: SpilplanOpgave; onSvar(svar: Svar): void }) {
  const [valgt, setValgt] = useState<number[]>([]);
  const skift = (f: number) => setValgt((v) => (v.includes(f) ? v.filter((x) => x !== f) : [...v, f].sort((a, b) => a - b)));
  return (
    <section className="card sp-spoergsmaal">
      <span className="eyebrow">{T.typer[o.nr]}</span>
      <h1 className="sp-spm">
        <SuitText text={tekst(o.tekst)} />
      </h1>
      {o.nr === 3 ? (
        <>
          <p className="sp-note">{T.flereFarver}</p>
          <Farveknapper valgt={valgt} onSkift={skift} />
          <button type="button" className="btn primary wide" onClick={() => onSvar({ farver: [...valgt] })}>
            {T.svar}
          </button>
        </>
      ) : (
        <Talpanel onSvar={(tal) => onSvar({ tal })} />
      )}
    </section>
  );
}

/** Procenten i tabellen over kilderne: "95,16 %", "sikker" eller "–". */
function chanceCelle(k: Kilde, ekstra: number): string {
  const c = k.chancer.find((x) => x.ekstra === ekstra)?.chance;
  return c === undefined ? '–' : c === 1 ? T.sikker : tekst(chanceKort(c));
}

/** Dommen med ✓, ½ eller ✕, overskriften og "Dit svar"/"Dit valg". */
function Dommen({ dom, overskrift, svar }: { dom: Dom; overskrift: Tekst; svar: Svar }) {
  return (
    <div className="sp-dom" data-dom={dom}>
      <div className="sp-dom-linje">
        <span className="sp-dom-ikon" aria-hidden="true">
          {T.ikon[dom]}
        </span>
        <h1 className="sp-dom-tekst">
          <SuitText text={tekst(overskrift)} />
        </h1>
      </div>
      <span className="sp-dit-svar">
        <SuitText text={'tal' in svar ? T.ditSvar(svar.tal) : T.ditValg(svar.farver.map((f) => FARVE[f]).join(', '))} />
      </span>
    </div>
  );
}

/** En linje fra modellen i et afsnit. */
const Linje = ({ t, className }: { t: Tekst; className?: string }) => (
  <p className={className}>
    <SuitText text={tekst(t)} />
  </p>
);

/** Regnskabet: regellinjen, tabellen farve for farve med I alt og underskuddet. */
function Regnskabet({ o }: { o: SpilplanOpgave }) {
  const r = o.facit.regnskab;
  const tal = (f: number) => (r.art === 'sans' ? r.sikre[f] : r.tabere[f]);
  return (
    <section className="card sp-sektion">
      <h2>{T.regnskabet}</h2>
      <Linje t={regelTekst(r)} />
      <table className="sp-tabel sp-regnskab">
        <thead>
          <tr>
            <th scope="col" />
            <th scope="col">{T.nord}</th>
            <th scope="col">{T.syd}</th>
            <th scope="col">{r.art === 'sans' ? T.sikre : T.tabere}</th>
          </tr>
        </thead>
        <tbody>
          {[0, 1, 2, 3].map((f) => (
            <tr key={f} className={r.art === 'farve' && r.trumf === f ? 'sp-trumf' : undefined}>
              <th scope="row">
                <SuitText text={FARVE[f]} />
                {r.art === 'farve' && r.trumf === f && <span className="sp-under"> {T.trumf}</span>}
              </th>
              <td>{kortTekst(o.haender.nord, f)}</td>
              <td>{kortTekst(o.haender.syd, f)}</td>
              <td className="sp-tal">{tal(f)}</td>
            </tr>
          ))}
          <tr className="sp-sum">
            <th scope="row" colSpan={3}>
              {T.iAlt}
            </th>
            <td className="sp-tal">{r.iAlt}</td>
          </tr>
        </tbody>
      </table>
      <Linje t={underskudTekst(r)} />
    </section>
  );
}

/** Farverne, der kan give flere stik: den bedste og hvorfor, tabellen (bedste først), og hvad chancerne gælder. */
function Kilderne({ o, valgt }: { o: SpilplanOpgave; valgt: readonly number[] | null }) {
  const r = o.facit.regnskab;
  const k = o.facit.kilder;
  const linjer = kildeLinjer(k, r);
  // Modellens linjer efter overskriften og én linje pr. kilde: afkastet og trumfningernes loft. "Ved flere kilder …" siger
  // linjen om den bedste farve allerede.
  const ekstra = k.length ? linjer.slice(1 + k.length).filter((t) => t.da !== VED_FLERE.da) : [];
  return (
    <section className="card sp-sektion">
      <h2>{T.kilderne}</h2>
      {k.length === 0 ? (
        <Linje t={linjer[0]} />
      ) : (
        <>
          <Linje t={bedsteKilde(k)} />
          <table className="sp-tabel sp-kildetabel">
            <thead>
              <tr>
                <th scope="col">{T.farve}</th>
                <th scope="col">{T.type}</th>
                <th scope="col">{T.plusEt}</th>
                <th scope="col">{T.plusTo}</th>
              </tr>
            </thead>
            <tbody>
              {k.map((x) => (
                <tr key={x.farve} className={valgt?.includes(x.farve) ? 'sp-valgt' : undefined}>
                  <th scope="row">
                    <SuitText text={FARVE[x.farve]} />
                  </th>
                  <td>
                    {T.kildeType[x.type]}
                    {r.art === 'sans' && x.sikker && <span className="sp-under"> {T.afgiver}</span>}
                    {valgt && <span className={`sp-markering${valgt.includes(x.farve) ? ' sp-ja' : ''}`}> {valgt.includes(x.farve) ? T.valgt : T.ikkeValgt}</span>}
                  </td>
                  <td className="sp-tal">{chanceCelle(x, 1)}</td>
                  <td className="sp-tal">{chanceCelle(x, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="sp-note">{T.kolonner}</p>
          {underskudGaelder(r) && <Linje t={UNDERSKUD_LINJE} />}
          {ekstra.map((t) => (
            <Linje key={t.da} t={t} />
          ))}
        </>
      )}
    </section>
  );
}

/** En fremhævet boks: Tempoet (rettelse 2) eller Pointen. */
const Boks = ({ titel, children }: { titel: string; children: ReactNode }) => (
  <section className="sp-boks">
    <h2>{titel}</h2>
    {children}
  </section>
);

/** Facit for opgave 1–3 i højre spalte (board 11C): dommen, farvernes tilstand, Regnskabet, Kilderne og boksene. */
function FacitHaand({ o, svar, vist }: { o: SpilplanOpgave; svar: Svar; vist: boolean }) {
  const b = bedoem(o, svar);
  const r = o.facit.regnskab;
  const valgt = 'farver' in svar ? [...new Set(svar.farver)].sort((a, b) => a - b) : null;
  const spil = bogensSpil(o);
  return (
    <>
      <section className="card sp-facit">
        <Dommen dom={b.dom} overskrift={b.tekst} svar={svar} />
        {valgt && <Farveknapper valgt={valgt} kilderne={o.svar as number[]} />}
      </section>
      <Regnskabet o={o} />
      <Kilderne o={o} valgt={valgt} />
      {tempoGaelder(r, o.facit.dd) && (
        <Boks titel={T.tempoet}>
          <Linje t={TEMPO_LINJE} />
        </Boks>
      )}
      {vist && spil !== null && BOG_NOTER[spil] && (
        <Boks titel={T.pointen}>
          <Linje t={BOG_NOTER[spil]} />
        </Boks>
      )}
    </>
  );
}

/** Facit for opgave 0 (board 4): dommen, reglen og linjen, der forklarer farven. */
function FacitFarve({ o, svar }: { o: SpilplanOpgave; svar: Svar }) {
  const b = bedoem(o, svar);
  const r = o.facit.regnskab;
  return (
    <section className="card sp-facit">
      <Dommen dom={b.dom} overskrift={b.tekst} svar={svar} />
      <Linje t={regelTekst(r)} />
      <Linje t={farveForklaring(r, o.farve ?? 0, o.haender.nord, o.haender.syd)} />
    </section>
  );
}

export function Opgave({ opgave: o, art, nummer, antal, svar, onSvar, onNaeste, spilXpGivet = false, onSpilFaerdig, spilLoeser, spilFordelinger }: OpgaveProps) {
  const [spiller, setSpiller] = useState(false);
  // Vest og Øst er skjult i facit, til spillet er spillet til ende eller brugeren beder om dem (SPEC-udspil-og-skjulte-haender.md).
  const [vist, setVist] = useState(false);
  const facit = svar !== undefined;
  const haand = o.nr !== 0;
  const r = o.facit.regnskab;
  return (
    <section
      className="sp-opgave cols"
      data-opgavetype={o.nr}
      data-ref={`${o.ref.type}:${o.ref.liste}:${o.ref.indeks}`}
      data-seed={o.seed}
      data-farve={o.nr === 0 ? (o.farve ?? undefined) : undefined}
      data-facit={facit ? '' : undefined}
    >
      <div className="sp-hoved wide-full">
        <span>{T.hoved(art === 'dagens', nummer, antal)}</span>
        <span className="sp-maerke">{T.typer[o.nr]}</span>
      </div>
      {spiller ? (
        <Spil
          opgave={o}
          xpGivet={spilXpGivet}
          onFaerdig={() => {
            setVist(true);
            onSpilFaerdig?.();
          }}
          onTilbage={() => setSpiller(false)}
          onNaeste={onNaeste}
          loeser={spilLoeser}
          fordelinger={spilFordelinger}
        />
      ) : null}
      {!spiller && (!facit || !haand) && (
        <BoardColumn>
          <BordKort o={o} />
        </BoardColumn>
      )}
      {!spiller && <div className="wide-right">{!facit ? <Spoergsmaal o={o} onSvar={onSvar} /> : haand ? <FacitHaand o={o} svar={svar} vist={vist} /> : <FacitFarve o={o} svar={svar} />}</div>}
      {!spiller && facit && haand && (
        <BoardColumn>
          <section className="card sp-alle">
            <h2>{vist ? T.alleFireHaender : T.haenderne}</h2>
            <span className="sp-kontrakt">
              <SuitText text={T.kontraktLinje(kontraktNavn(o.kontrakt))} />
            </span>
            <Bord o={o} alle={vist} midte={kontraktNavn(o.kontrakt)} />
            {vist ? (
              dobbeltdummyLinjer(r, o.facit.dd).map((t) => <Linje key={t.da} t={t} className="sp-note" />)
            ) : (
              <>
                <p className="sp-note">{T.skjultNote}</p>
                <button type="button" className="btn wide" onClick={() => setVist(true)}>
                  {T.visAlle}
                </button>
              </>
            )}
          </section>
        </BoardColumn>
      )}
      {!spiller && facit && haand && (
        <details className="card sp-om">
          <summary>{T.omTallene}</summary>
          {forbehold(r).map((t) => (
            <Linje key={t.da} t={t} className="sp-note" />
          ))}
        </details>
      )}
      {!spiller && facit && haand && (
        <section className="card sp-spilkortet">
          <p className="sp-note">{T.spilNote}</p>
          <button type="button" className="btn wide sp-spilknap" onClick={() => setSpiller(true)}>
            {T.spilKnap}
          </button>
        </section>
      )}
      {!spiller && facit && (
        <button type="button" className="btn primary wide sp-naeste" onClick={onNaeste}>
          {T.naeste}
        </button>
      )}
    </section>
  );
}
