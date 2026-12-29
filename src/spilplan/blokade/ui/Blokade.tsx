import { useState } from 'react';
import { addXp } from '../../../engine/xp';
import { getLang } from '../../../i18n';
import { BoardColumn } from '../../../ui/BoardColumn';
import { Info, InfoList } from '../../../ui/Info';
import { SuitText } from '../../../ui/SuitText';
import type { Tekst } from '../../model/forklaring';
import type { Loeser } from '../../spil/spil';
import type { SpSaved } from '../../storage';
import { Bord, Selv } from '../../trumf/ui/Trumf';
import { TT } from '../../trumf/ui/tekster';
import { SPIL, XP_FOR_BLOKADE } from '../blokade';
import { BT, SPILTEKST } from './tekster';

/**
 * Indgange og blokader i Spilplan (docs/specs/SPEC-udspil-slem-og-blokader.md): udspillet ligger på bordet, og brugeren
 * vælger, hvordan de første stik spilles. Bordet og "Spil spillet selv" er de samme som i "Træk trumf eller vent?".
 * 10 XP første gang pr. spil; løste spil står i det valgfrie felt `blokade` i `spilplan:v1`.
 */

const tekst = (t: Tekst) => (getLang() === 'en' ? t.en : t.da);
const foersteUloeste = (saved: SpSaved) => Math.max(0, SPIL.findIndex((p) => !(saved.blokade ?? []).includes(p.id)));

export const antalBlokader = (saved: SpSaved) => (saved.blokade ?? []).filter((id) => SPIL.some((p) => p.id === id)).length;
/** Kortet på Spilplans forside. */
export function BlokadeKort({ saved, onAabn }: { saved: SpSaved; onAabn(index: number): void }) {
  const n = antalBlokader(saved);
  const naeste = foersteUloeste(saved);
  const alle = n === SPIL.length;
  return (
    <section className="card sp-trumf" aria-labelledby="sp-blokade">
      <div className="with-info">
        <h2 id="sp-blokade">{BT.titel()}</h2>
        <Info topic={BT.titel()}>
          <InfoList topics={BT.hjaelp()} />
        </Info>
      </div>
      <p>{BT.intro()}</p>
      <p className="sp-fed">{TT.loest(n, SPIL.length)}</p>
      <progress className="sp-fremgang" max={SPIL.length} value={n} aria-label={TT.loest(n, SPIL.length)} />
      <button type="button" className="btn primary wide" onClick={() => onAabn(alle ? 0 : naeste)}>
        {alle ? TT.igen() : n === 0 ? TT.start() : TT.fortsaet(naeste + 1)}
      </button>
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

export function Blokade({ saved, update, start, onTilbage, loeser }: Props) {
  const [indeks, setIndeks] = useState(Math.min(Math.max(start, 0), SPIL.length - 1));
  const [valgt, setValgt] = useState<number | null>(null);
  const [xp, setXp] = useState(0);
  const [spiller, setSpiller] = useState(false);
  const p = SPIL[indeks];
  const loest = saved.blokade ?? [];
  const sidste = indeks === SPIL.length - 1;

  function gaaTil(i: number) {
    setIndeks(i);
    setValgt(null);
    setSpiller(false);
    window.scrollTo?.(0, 0);
  }

  function svar(s: number) {
    if (valgt !== null) return;
    const foersteGang = s === p.svar && !loest.includes(p.id);
    setXp(foersteGang ? XP_FOR_BLOKADE : 0);
    if (foersteGang) update({ ...saved, xp: addXp(saved.xp, XP_FOR_BLOKADE), blokade: [...loest, p.id] });
    setValgt(s);
  }

  const naeste = () => (sidste ? onTilbage() : gaaTil(indeks + 1));
  const f = SPILTEKST[p.id];

  return (
    <>
      <header className="screen-head">
        <h1>{BT.titel()}</h1>
        <Info topic={BT.titel()}>
          <InfoList topics={BT.hjaelp()} />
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
              {valgt === null ? (
                <>
                  {f.foer && (
                    <p>
                      <SuitText text={tekst(f.foer)} />
                    </p>
                  )}
                  <h2 className="sp-spm">{p.forspil ? BT.fortsaettes() : BT.spoergsmaal()}</h2>
                  <div className="sp-trumfsvar">
                    {f.valg.map((v, i) => (
                      <button key={i} type="button" className="btn" data-svar={i} onClick={() => svar(i)}>
                        <span>
                          <SuitText text={tekst(v)} />
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <h2 className="sp-spm" data-rigtigt={valgt === p.svar}>
                    <SuitText text={valgt === p.svar ? TT.rigtigt(xp) : BT.forkert(tekst(f.valg[p.svar]))} />
                  </h2>
                  <p>
                    <SuitText text={tekst(f.hvorfor)} />
                  </p>
                  {/* Et sikkerhedsspil viser alle tre planer, for gevinsten er lille og skal kunne ses. */}
                  {[p.svar, ...(p.id.startsWith('s') ? f.valg.map((_, i) => i).filter((i) => i !== p.svar) : valgt === p.svar ? [] : [valgt])].map((i) => (
                    <p className="sp-note" key={i}>
                      <SuitText text={TT.tal(tekst(f.valg[i]), p.tal.valg[i], p.tal.af)} />
                    </p>
                  ))}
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
