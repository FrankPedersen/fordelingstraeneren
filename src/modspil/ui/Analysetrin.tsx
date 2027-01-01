import { useEffect, useRef } from 'react';
import { getLang } from '../../i18n';
import { SuitText } from '../../ui/SuitText';
import { UDSAGN_SVAR, type Analyse, type AnalyseTrin, type UdsagnSvar } from '../model/analyse';
import { SYMBOLER } from '../model/tekst';
import { T } from './tekster';

/*
 * Analysetrinene før udspillet (docs/specs/SPEC-analysetrin-og-taet-paa.md). Svarene holdes af den, der viser skærmen, så de
 * bliver, mens Indstillinger er åbne. Facit for hvert trin står i `model/analyse.ts`.
 */

export type AnalyseSvarVaerdi = UdsagnSvar | number;

/** Analysen på skærmen: om den er slået til, svarene indtil nu, og om den er sprunget over. */
export interface AnalyseProps {
  til: boolean;
  svar: readonly AnalyseSvarVaerdi[];
  sprunget: boolean;
  onSvar(svar: AnalyseSvarVaerdi): void;
  onSpring(): void;
  onTil(til: boolean): void;
}

export const erRigtigtTrin = (t: AnalyseTrin, svar: AnalyseSvarVaerdi): boolean => t.facit === svar;

function overskrift(t: AnalyseTrin): string {
  const sprog = getLang();
  if (t.type === 'udsagn') return T.udspil.analyse.udsagn(t.udsagn[sprog], T.udspil.analyse.svar[t.facit]);
  return t.type === 'hp' ? T.udspil.analyse.hp(t.facit) : T.udspil.analyse.farve(SYMBOLER[t.facit]);
}

/** De besvarede trin, ét på hver linje med ✓ eller ✗ og forklaringen. */
export function AnalyseBesvaret({ analyse, svar }: { analyse: Analyse; svar: readonly AnalyseSvarVaerdi[] }) {
  if (!svar.length) return null;
  return (
    <ul className="ms-analyse-liste">
      {svar.map((s, i) => {
        const t = analyse.trin[i];
        const rigtig = erRigtigtTrin(t, s);
        return (
          <li key={t.type} data-rigtig={rigtig ? '' : undefined}>
            <span className="ms-analyse-ikon" role="img" aria-label={rigtig ? T.udspil.analyse.rigtig : T.udspil.analyse.forkert}>
              {rigtig ? '✓' : '✗'}
            </span>
            <span>
              <SuitText text={`${overskrift(t)} ${t.forklaring[getLang()]}`} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Det næste ubesvarede trin med svarknapperne og "Spring til udspillet". */
export function Analysetrin({ analyse, props }: { analyse: Analyse; props: AnalyseProps }) {
  const nr = props.svar.length;
  const t = analyse.trin[nr];
  const spm = useRef<HTMLHeadingElement>(null);
  // Efter et svar flyttes fokus til det næste spørgsmål, fordi knappen, der blev trykket på, forsvinder.
  useEffect(() => {
    if (nr > 0) spm.current?.focus();
  }, [nr]);
  const sprog = getLang();
  const valg: { vaerdi: AnalyseSvarVaerdi; tekst: string; navn?: string }[] =
    t.type === 'udsagn'
      ? UDSAGN_SVAR.map((v) => ({ vaerdi: v, tekst: T.udspil.analyse.svar[v] }))
      : t.type === 'hp'
        ? t.muligheder.map((n) => ({ vaerdi: n, tekst: String(n) }))
        : [0, 1, 2, 3].map((f) => ({ vaerdi: f, tekst: SYMBOLER[f], navn: T.farve(f) }));
  return (
    <div className="ms-analyse-trin" data-trin={t.type}>
      <p className="ms-note">{T.udspil.analyse.trin(nr + 1, analyse.trin.length)}</p>
      {t.type === 'hp' && <p className="ms-note">{t.antagelse[sprog]}</p>}
      <h1 className="ms-spm" ref={spm} tabIndex={-1}>
        <SuitText text={t.type === 'udsagn' ? t.udsagn[sprog] : t.type === 'hp' ? T.udspil.analyse.spmHp : T.udspil.analyse.spmFarve} />
      </h1>
      <div className={`ms-analyse-valg ms-analyse-${t.type}`} role="group" aria-label={T.svar}>
        {valg.map((v) => (
          <button key={v.vaerdi} type="button" className="ms-valg" aria-label={v.navn} onClick={() => props.onSvar(v.vaerdi)}>
            <SuitText text={v.tekst} />
          </button>
        ))}
      </div>
      <button type="button" className="btn small-btn" onClick={props.onSpring}>
        {T.udspil.analyse.spring}
      </button>
    </div>
  );
}
