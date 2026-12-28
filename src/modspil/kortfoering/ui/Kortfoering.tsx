import { useMemo, useState } from 'react';
import { addXp } from '../../../engine/xp';
import { getLang } from '../../../i18n';
import type { Kort, Spiller } from '../../../spilplan/dds/dds';
import type { Tekst } from '../../../spilplan/model/forklaring';
import { kortTekst } from '../../../spilplan/spil/tekster';
import { Felter } from '../../../spilplan/ui/Felter';
import { HaandTekst } from '../../../spilplan/ui/Spil';
import { BoardColumn } from '../../../ui/BoardColumn';
import { FeltKort } from '../../../ui/FeltKort';
import { Info, InfoList } from '../../../ui/Info';
import { SuitText } from '../../../ui/SuitText';
import { meldingTekst } from '../../model/meldinger';
import type { MsSaved } from '../../storage';
import { TEMAER, OPGAVER, XP_FOR_KORTFOERING, eksemplet, erRigtig, forloebet, opgaverI, raekker, situationen, type Opgave } from '../kortfoering';
import { TK } from '../tekster';
import '../../../spilplan/ui/spilplan.css';
import './kortfoering.css';

/**
 * Kortføring (docs/specs/SPEC-kortfoering-i-modspil.md): temaerne med deres opgaver og opgaven selv. Brugeren ser
 * bordet og sin egen hånd og vælger ét kort; facit er regnet på forhånd (`tal`), så skærmen virker uden DDS og offline.
 * 10 XP første gang pr. opgave; løste opgaver står i det valgfrie felt `kortfoering` i `modspil:v1`.
 */

const tekst = (t: Tekst) => (getLang() === 'en' ? t.en : t.da);
const kortNavn = (k: Kort) => kortTekst(k, getLang() !== 'en');
/** "♠7 5" for kort i samme farve. */
const flereKort = (k: readonly Kort[]) => k.map((x, i) => (i ? kortNavn(x).slice(1) : kortNavn(x))).join(' ');

const loeste = (saved: MsSaved) => saved.kortfoering ?? [];
export const antalLoest = (saved: MsSaved, opgaver: readonly Opgave[] = OPGAVER) => opgaver.filter((o) => loeste(saved).includes(o.id)).length;
const foersteUloeste = (saved: MsSaved, opgaver: readonly Opgave[] = OPGAVER) => opgaver.find((o) => !loeste(saved).includes(o.id)) ?? opgaver[0];

/** Kortet på Modspils forside. */
export function KortfoeringKort({ saved, className, onAabn }: { saved: MsSaved; className?: string; onAabn(): void }) {
  const n = antalLoest(saved);
  return (
    <section className={`card${className ? ` ${className}` : ''}`} aria-labelledby="kf-kort">
      <h2 id="kf-kort">{TK.titel()}</h2>
      <p>{TK.intro()}</p>
      <p className="sp-fed">{TK.loest(n, OPGAVER.length)}</p>
      <progress className="sp-fremgang" max={OPGAVER.length} value={n} aria-label={TK.loest(n, OPGAVER.length)} />
      <button type="button" className="btn primary wide" onClick={onAabn}>
        {TK.aabn()}
      </button>
    </section>
  );
}

interface Props {
  saved: MsSaved;
  update(next: MsSaved): void;
  onTilbage(): void;
}

export function Kortfoering({ saved, update, onTilbage }: Props) {
  const [valgt, setValgt] = useState<string | null>(null);
  const opgave = OPGAVER.find((o) => o.id === valgt);

  function gaaTil(id: string | null) {
    setValgt(id);
    window.scrollTo?.(0, 0);
  }

  return (
    <>
      <header className="screen-head">
        <h1>{TK.titel()}</h1>
        <Info topic={TK.titel()}>
          <InfoList topics={TK.hjaelp()} />
        </Info>
      </header>
      {opgave ? <Opgaven key={opgave.id} o={opgave} saved={saved} update={update} onGaaTil={gaaTil} /> : <Temaer saved={saved} onVaelg={gaaTil} onTilbage={onTilbage} />}
    </>
  );
}

/** Oversigten: fremgangen, knappen til den næste opgave og ét kort pr. tema med opgaverne som felter. */
function Temaer({ saved, onVaelg, onTilbage }: { saved: MsSaved; onVaelg(id: string): void; onTilbage(): void }) {
  const n = antalLoest(saved);
  return (
    <>
      <section className="card" aria-label={TK.titel()}>
        <p>{TK.intro()}</p>
        <p className="sp-fed">{TK.loest(n, OPGAVER.length)}</p>
        <progress className="sp-fremgang" max={OPGAVER.length} value={n} aria-label={TK.loest(n, OPGAVER.length)} />
        <button type="button" className="btn primary" onClick={() => onVaelg(foersteUloeste(saved).id)}>
          {n === OPGAVER.length ? TK.igen() : TK.naesteUloeste(n)}
        </button>
      </section>
      <div className="kf-temaer">
        {TEMAER.map((t) => {
          const opgaver = opgaverI(t.id);
          const navn = tekst(t.navn);
          return (
            <section key={t.id} className="card" aria-labelledby={`kf-${t.id}`} data-tema={t.id}>
              <h2 id={`kf-${t.id}`}>{navn}</h2>
              <p>{tekst(t.tekst)}</p>
              <Felter
                antal={opgaver.length}
                navn={(i) => `${navn}, ${TK.opgave(i + 1).toLowerCase()}`}
                loest={(i) => (loeste(saved).includes(opgaver[i].id) ? navn : undefined)}
                data={(i) => ({ 'data-opgave': opgaver[i].id })}
                onAabn={(i) => onVaelg(opgaver[i].id)}
              />
            </section>
          );
        })}
      </div>
      <div className="sp-indstillinger">
        <button type="button" className="btn wide" onClick={onTilbage}>
          {TK.tilbage()}
        </button>
      </div>
    </>
  );
}

const KOLONNER: readonly Spiller[] = ['W', 'N', 'E', 'S'];

/** Meldeforløbet med fire kolonner (Vest, Nord, Øst, Syd); Syd giver, så første linje begynder i sidste kolonne. */
function Meldinger({ o }: { o: Opgave }) {
  const f = forloebet(o);
  const celler: (string | null)[] = [null, null, null, ...f.meldinger.map((m) => meldingTekst(m, getLang()))];
  while (celler.length % 4) celler.push(null);
  return (
    <section className="card ms-meldinger">
      <table className="ms-meldeskema" aria-label={TK.meldeforloebet()}>
        <thead>
          <tr>
            {KOLONNER.map((p) => (
              <th key={p} scope="col">
                {TK.spiller(p)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: celler.length / 4 }, (_, i) => (
            <tr key={i}>
              {celler.slice(i * 4, i * 4 + 4).map((m, j) => (
                <td key={j} className={m && !m.startsWith('pas') ? 'ms-melding' : undefined}>
                  {m && <SuitText text={m} />}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="ms-note">{tekst(f.syd)}</p>
    </section>
  );
}

/** Bordet (docs/DESIGN.md, "Hænder og bord"): under opgaven to åbne hænder, i facit alle fire hænder i ét spil. */
function Bord({ o, aabent }: { o: Opgave; aabent: boolean }) {
  const s = useMemo(() => situationen(o), [o]);
  const alle = useMemo(() => eksemplet(o), [o]);
  const rolle = (p: Spiller) => (p === o.plads ? TK.dig() : TK.makker());
  const haand = (p: Spiller) => {
    if (aabent) return <HaandTekst kort={alle[p]} />;
    if (p === 'N') return <HaandTekst kort={s.nord} />;
    if (p === o.plads) return <HaandTekst kort={s.dig} />;
    return <span className="sp-skjult">{TK.kort(s.antal[p])}</span>;
  };
  const felt = (p: Spiller) => {
    const lagt = aabent ? undefined : s.igang.find((x) => x.spiller === p);
    return lagt ? <FeltKort kort={kortNavn(lagt.kort)} /> : TK.bogstav(p);
  };
  return (
    <section className="card sp-bordkort sp-spilbord kf-bord">
      <figure className="sp-bord" aria-label={aabent ? TK.bordAlle() : TK.bord()}>
        <div className="sp-plads sp-nord">
          <span className="sp-navn">{TK.bordet()}</span>
          {haand('N')}
        </div>
        <div className="sp-plads sp-vest">
          <span className="sp-navn kf-navn">
            <span>{TK.spiller('W')}</span> <span>{rolle('W')}</span>
          </span>
          {haand('W')}
        </div>
        <div className="sp-kompas" role="group" aria-label={TK.midten()}>
          <span className="sp-k-n">{felt('N')}</span>
          <span className="sp-k-v">{felt('W')}</span>
          <span className="sp-k-oe">{felt('E')}</span>
          <span className="sp-k-s">{felt('S')}</span>
        </div>
        <div className="sp-plads sp-oest">
          <span className="sp-navn kf-navn">
            <span>{TK.spiller('E')}</span> <span>{rolle('E')}</span>
          </span>
          {haand('E')}
        </div>
        <div className="sp-plads sp-syd">
          {haand('S')}
          <span className="sp-navn">{TK.spilfoerer()}</span>
        </div>
      </figure>
      {s.stik.length > 0 && (
        <div className="kf-stikkene">
          <h3>{TK.stikkene()}</h3>
          <ol>
            {s.stik.map((t, i) => (
              <li key={i}>
                <SuitText text={TK.stikLinje(i + 1, t.map((x) => `${TK.bogstav(x.spiller)} ${kortNavn(x.kort)}`).join(', '))} />
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

function Opgaven({ o, saved, update, onGaaTil }: { o: Opgave; saved: MsSaved; update(next: MsSaved): void; onGaaTil(id: string | null): void }) {
  const [kort, setKort] = useState<Kort | null>(null);
  const [svaret, setSvaret] = useState(false);
  const [xp, setXp] = useState(0);
  const s = useMemo(() => situationen(o), [o]);
  const tema = TEMAER.find((t) => t.id === o.tema)!;
  const opgaver = opgaverI(o.tema);
  const nr = opgaver.indexOf(o);
  const naeste = OPGAVER[OPGAVER.indexOf(o) + 1];
  const rigtigt = kort !== null && erRigtig(o, kort);

  function svar() {
    if (!kort) return;
    const foersteGang = rigtigt && !loeste(saved).includes(o.id);
    setXp(foersteGang ? XP_FOR_KORTFOERING : 0);
    if (foersteGang) update({ ...saved, xp: addXp(saved.xp, XP_FOR_KORTFOERING), kortfoering: [...loeste(saved), o.id] });
    setSvaret(true);
  }

  return (
    <>
      <div className="cols sp-opgave">
        <div className="wide-left">
          <BoardColumn>
            <Meldinger o={o} />
            <Bord o={o} aabent={svaret} />
          </BoardColumn>
        </div>
        <div className="wide-right">
          <section className="card sp-sektion" aria-live="polite">
            <span className="eyebrow">{TK.opgaveAf(tekst(tema.navn), nr + 1, opgaver.length)}</span>
            {!svaret ? (
              <>
                <h2 className="sp-spm">{TK.spoergsmaal(s.igang.length === 0)}</h2>
                <p>
                  <SuitText text={TK.status(forloebet(o).kontrakt, s.modspil, s.krav)} />
                </p>
                <div className="sp-svarkort" role="group" aria-label={TK.dineKort()}>
                  {s.lovlige.map((k) => (
                    <button key={k} type="button" className={kort === k ? 'sp-spilkort sp-valgt' : 'sp-spilkort'} aria-pressed={kort === k} aria-label={kortNavn(k)} onClick={() => setKort(k)}>
                      <SuitText text={kortNavn(k)} />
                    </button>
                  ))}
                </div>
                <button type="button" className="btn primary wide" disabled={!kort} onClick={svar}>
                  {TK.svar()}
                </button>
              </>
            ) : (
              <Facit o={o} kort={kort!} rigtigt={rigtigt} xp={xp} />
            )}
            {svaret && (naeste || !rigtigt) && (
              <div className="sp-handlinger">
                {!rigtigt && (
                  <button type="button" className="btn primary" onClick={() => (setSvaret(false), setKort(null))}>
                    {TK.proevIgen()}
                  </button>
                )}
                {naeste && (
                  <button type="button" className={rigtigt ? 'btn primary' : 'btn'} onClick={() => onGaaTil(naeste.id)}>
                    {TK.naeste()}
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
      <div className="sp-indstillinger">
        <button type="button" className="btn wide" onClick={() => onGaaTil(null)}>
          {TK.tilTemaer()}
        </button>
      </div>
    </>
  );
}

function Facit({ o, kort, rigtigt, xp }: { o: Opgave; kort: Kort; rigtigt: boolean; xp: number }) {
  const linjer = useMemo(() => raekker(o), [o]);
  const bedste = linjer.filter((r) => r.rigtig).flatMap((r) => r.kort.map(kortNavn));
  return (
    <>
      <h2 className="sp-spm" data-rigtigt={rigtigt}>
        <SuitText text={rigtigt ? TK.rigtigt(xp) : TK.forkert(TK.ellerListe(bedste))} />
      </h2>
      {o.nej && <span className="sp-pille">{TK.modeksempel()}</span>}
      <p>
        <SuitText text={tekst(o.forklaring)} />
      </p>
      <h3>{TK.tabel()}</h3>
      <table className="sp-tabel kf-tal">
        <thead>
          <tr>
            {TK.kol().map((k) => (
              <th key={k} scope="col">
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linjer.map((r) => (
            <tr key={r.kort[0]} data-rigtig={r.rigtig}>
              <th scope="row">
                {r.rigtig && '✓ '}
                <SuitText text={flereKort(r.kort)} />
                {r.kort.includes(kort) && <span className="sp-note"> · {TK.dit()}</span>}
              </th>
              <td className="sp-tal">{TK.snit(r.stik)}</td>
              <td className="sp-tal">{TK.procent(r.bet)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="sp-note">
        {TK.regnet(o.eksempel.af)} {TK.eksempel(o.eksempel.afgoer)}
      </p>
    </>
  );
}
