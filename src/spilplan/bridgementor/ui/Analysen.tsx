import { useEffect, useRef } from 'react';
import { getLang, tx } from '../../../i18n';
import { Info, InfoList } from '../../../ui/Info';
import { SuitText } from '../../../ui/SuitText';
import type { Tekst } from '../../model/forklaring';
import { Talpanel } from '../../ui/Opgave';
import { regnskabIAlt, type Analyse, type Svar } from '../analyse';

/** Analysen før planen (docs/specs/SPEC-analysetrin.md): tre udsagn, modpartens hp og regnskabet, ét trin ad gangen. */

export interface AnalyseSvar {
  udsagn: (Svar | null)[];
  hp: number | null;
  regnskab: number | null;
  sprunget: boolean;
}

export const tomtSvar = (a: Analyse): AnalyseSvar => ({ udsagn: a.udsagn.map(() => null), hp: null, regnskab: null, sprunget: false });
export const analyseSlut = (s: AnalyseSvar) => s.sprunget || s.regnskab !== null;

export const rigtige = (a: Analyse, s: AnalyseSvar) =>
  a.udsagn.filter((u, i) => s.udsagn[i] === u.svar).length + Number(s.hp === a.hp) + Number(s.regnskab === regnskabIAlt(a.regnskab));

const tekst = (t: Tekst) => (getLang() === 'en' ? t.en : t.da);
const SVAR: readonly Svar[] = ['ja', 'nej', 'ukendt'];
const svarNavn = (s: Svar) => ({ ja: tx('Ja', 'Yes'), nej: tx('Nej', 'No'), ukendt: tx('Kan ikke vides', 'Cannot tell') })[s];

export const AT = {
  titel: () => tx('Analysen', 'The analysis'),
  udsagn: () => tx('1. Udspil og meldinger', '1. Lead and bidding'),
  udsagnSpm: () => tx('Hvad ved du om modpartens kort?', 'What do you know about the defenders’ cards?'),
  point: () => tx('2. Point', '2. Points'),
  pointSpm: () => tx('Hvor mange hp har modparten?', 'How many HCP do the defenders have?'),
  pointFacit: (ns: number, m: number) => tx(`Nord–Syd har ${ns} hp, så modparten har ${m}.`, `North–South have ${ns} HCP, so the defenders have ${m}.`),
  regnskab: () => tx('3. Regnskab', '3. Count'),
  sikreSpm: () => tx('Hvor mange sikre stik har Nord–Syd, når forbindelserne holder?', 'How many sure tricks do North–South have if the entries hold?'),
  taberSpm: () => tx('Hvor mange tabere har Syd, før der gøres noget?', 'How many losers does South have before doing anything?'),
  antal: (n: number, art: 'sikre' | 'tabere') =>
    art === 'sikre' ? tx(`${n} sikre stik.`, `${n} sure tricks.`) : tx(n === 1 ? '1 taber.' : `${n} tabere.`, n === 1 ? '1 loser.' : `${n} losers.`),
  ditSvar: (s: string) => tx(`Dit svar: ${s}.`, `Your answer: ${s}.`),
  spring: () => tx('Spring til planen', 'Skip to the plan'),
  resultat: (n: number, af: number) => tx(`Analysen: ${n} af ${af} rigtige`, `The analysis: ${n} of ${af} correct`),
  info: () => [
    {
      id: 'udsagn',
      title: tx('Udsagnene', 'The statements'),
      text: tx(
        'Svaret bygger kun på det, der kan ses: Syds og bordets kort, meldingerne og udspillet. Er begge dele mulige, er svaret Kan ikke vides.',
        'The answer rests only on what can be seen: South’s and dummy’s cards, the bidding and the lead. If both are possible, the answer is Cannot tell.',
      ),
    },
    {
      id: 'tabere',
      title: tx('Tabere', 'Losers'),
      text: tx(
        'Taberne tælles farve for farve i Syds hånd med modpartens kort så lige fordelt som muligt og honnørerne værst, uden knibning og trumfning. Tallet kan derfor være et andet end i Tæl taberne.',
        'Losers are counted suit by suit in South’s hand, with the defenders’ cards split as evenly as possible and the honours placed badly, without finesses or ruffs. The number can therefore differ from Count the losers.',
      ),
    },
  ],
};

interface Props {
  analyse: Analyse;
  svar: AnalyseSvar;
  onSvar(s: AnalyseSvar): void;
}

function Dom({ rigtigt, children }: { rigtigt: boolean; children: string }) {
  return (
    <p className="bm-dom" data-rigtigt={rigtigt} tabIndex={-1}>
      <span role="img" aria-label={rigtigt ? tx('Rigtigt', 'Right') : tx('Forkert', 'Wrong')}>
        {rigtigt ? '✓' : '✗'}
      </span>{' '}
      <SuitText text={children} />
    </p>
  );
}

export function Analysen({ analyse, svar, onSvar }: Props) {
  const slut = analyseSlut(svar);
  const udsagnSvaret = svar.udsagn.every((s) => s !== null);
  const facit = regnskabIAlt(analyse.regnskab);
  const art = analyse.regnskab.art;
  const kort = useRef<HTMLElement>(null);
  // Forsvinder den knap, der har fokus, går fokus til næste spørgsmål (ellers til den sidste dom).
  useEffect(() => {
    if (document.activeElement !== document.body || svar === null) return;
    if (svar.udsagn.every((x) => x === null) && !svar.sprunget) return;
    const domme = kort.current?.querySelectorAll<HTMLElement>('.bm-dom');
    const naeste = kort.current?.querySelector<HTMLElement>('[data-naeste]') ?? domme?.[domme.length - 1];
    naeste?.focus({ preventScroll: true });
  }, [svar]);
  return (
    <section ref={kort} className="card sp-sektion bm-analyse" aria-labelledby="bm-analyse" aria-live="polite">
      <div className="with-info">
        <h2 id="bm-analyse">{AT.titel()}</h2>
        <Info topic={AT.titel()}>
          <InfoList topics={AT.info()} />
        </Info>
      </div>
      {(!svar.sprunget || svar.udsagn.some((s) => s !== null)) && (
        <>
          <h3>{AT.udsagn()}</h3>
          {!udsagnSvaret && !slut && <p className="sp-note">{AT.udsagnSpm()}</p>}
          {analyse.udsagn.map((u, i) => {
            const s = svar.udsagn[i];
            if (s !== null) {
              const dit = s === u.svar ? `${svarNavn(u.svar)}.` : `${AT.ditSvar(svarNavn(s))} ${tx('Facit', 'Answer')}: ${svarNavn(u.svar)}.`;
              return <Dom key={i} rigtigt={s === u.svar}>{`${tekst(u.tekst)} ${dit} ${tekst(u.hvorfor)}`}</Dom>;
            }
            if (slut) return null;
            return (
              <div key={i} className="bm-udsagn" data-naeste tabIndex={-1} role="group" aria-label={tekst(u.tekst)}>
                <p>
                  <SuitText text={tekst(u.tekst)} />
                </p>
                <div className="bm-tre">
                  {SVAR.map((v) => (
                    <button key={v} type="button" className="bm-svar" onClick={() => onSvar({ ...svar, udsagn: svar.udsagn.map((x, j) => (j === i ? v : x)) })}>
                      {svarNavn(v)}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </>
      )}
      {udsagnSvaret && (svar.hp !== null || !slut) && (
        <>
          <h3>{AT.point()}</h3>
          {svar.hp === null ? (
            <>
              <p data-naeste tabIndex={-1}>
                {AT.pointSpm()}
              </p>
              <Talpanel key="hp" onSvar={(hp) => onSvar({ ...svar, hp })} />
            </>
          ) : (
            <Dom rigtigt={svar.hp === analyse.hp}>
              {`${svar.hp === analyse.hp ? '' : `${AT.ditSvar(String(svar.hp))} `}${AT.pointFacit(40 - analyse.hp, analyse.hp)}`}
            </Dom>
          )}
        </>
      )}
      {svar.hp !== null && (svar.regnskab !== null || !slut) && (
        <>
          <h3>{AT.regnskab()}</h3>
          {svar.regnskab === null ? (
            <>
              <p data-naeste tabIndex={-1}>
                {art === 'sikre' ? AT.sikreSpm() : AT.taberSpm()}
              </p>
              <Talpanel key="regnskab" onSvar={(regnskab) => onSvar({ ...svar, regnskab })} />
            </>
          ) : (
            <Dom rigtigt={svar.regnskab === facit}>
              {`${svar.regnskab === facit ? '' : `${AT.ditSvar(String(svar.regnskab))} ${tx('Facit', 'Answer')}: `}${AT.antal(facit, art)} ${tekst(analyse.regnskab.hvorfor)}`}
            </Dom>
          )}
        </>
      )}
      {!slut && (
        <button type="button" className="btn wide" onClick={() => onSvar({ ...svar, sprunget: true })}>
          {AT.spring()}
        </button>
      )}
    </section>
  );
}
