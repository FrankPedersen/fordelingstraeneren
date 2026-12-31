import { useMemo, useState, type ReactNode } from 'react';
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
import { TEMAER, OPGAVER, XP_FOR_KORTFOERING, eksemplet, erRigtig, forloebet, kortene, opgaverI, raekker, situationen, valgene, type Hos, type Opgave, type Situation } from '../kortfoering';
import { iAlt, makkersHp, sikreStik, svarTal, udfyldt } from '../optaelling';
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
function Bord({ o, aabent, hele }: { o: Opgave; aabent: boolean; hele?: boolean }) {
  const s = useMemo(() => situationen(o), [o]);
  const alle = useMemo(() => eksemplet(o), [o]);
  const rolle = (p: Spiller) => (p === o.plads ? TK.dig() : TK.makker());
  const haand = (p: Spiller) => {
    if (o.aaben) return <HaandTekst kort={alle[p].filter((k) => !o.spillet.includes(k))} />;
    if (aabent) return <HaandTekst kort={alle[p]} />;
    if (p === 'N') return <HaandTekst kort={s.nord} />;
    if (p === o.plads) return <HaandTekst kort={s.dig} />;
    return <span className="sp-skjult">{TK.kort(s.antal[p])}</span>;
  };
  const felt = (p: Spiller) => {
    const lagt = aabent && !o.aaben ? undefined : s.igang.find((x) => x.spiller === p);
    return lagt ? <FeltKort kort={kortNavn(lagt.kort)} /> : TK.bogstav(p);
  };
  return (
    <section className="card sp-bordkort sp-spilbord kf-bord">
      <figure className="sp-bord" aria-label={aabent && !o.aaben ? TK.bordAlle() : TK.bord()}>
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
          <h3>{hele ? TK.heleLinjen() : TK.stikkene()}</h3>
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

/** Svaret i et af de første trin: spørgsmålet med fire tal, og bagefter dommen med det rigtige tal. */
function TalTrin({ spm, svar, facit, valgt, tekst: t, onVaelg }: { spm: string; svar: readonly number[]; facit: number; valgt: number | null; tekst: string; onVaelg(n: number): void }) {
  if (valgt !== null)
    return (
      <p className="kf-trin" data-rigtigt={valgt === facit}>
        <SuitText text={TK.dommen(valgt === facit, t)} />
      </p>
    );
  return (
    <>
      <h2 className="sp-spm">{spm}</h2>
      <div className="ms-svar ms-tal" role="group" aria-label={spm}>
        {svar.map((n) => (
          <button key={n} type="button" className="ms-valg" onClick={() => onVaelg(n)}>
            {n}
          </button>
        ))}
      </div>
    </>
  );
}

/** Planlægning i stik 1: makkers hp og bordets sikre stik, før kortet vælges. */
function Stik1({ o, s, children }: { o: Opgave; s: Situation; children: ReactNode }) {
  const [hp, setHp] = useState<number | null>(null);
  const [sikre, setSikre] = useState<number | null>(null);
  const regnskab = makkersHp(o);
  const n = sikreStik(o);
  const trin = hp === null ? 1 : sikre === null ? 2 : 3;
  return (
    <>
      <span className="sp-note">{TK.trin(trin, 3)}</span>
      <TalTrin spm={TK.makkersHp()} svar={svarTal(o, regnskab.makker)} facit={regnskab.makker} valgt={hp} tekst={TK.makkersHpFacit(regnskab)} onVaelg={setHp} />
      {hp !== null && <TalTrin spm={TK.sikre()} svar={[0, 1, 2, 3]} facit={n} valgt={sikre} tekst={TK.sikreFacit(n, s.krav)} onVaelg={setSikre} />}
      {sikre !== null && children}
    </>
  );
}

const FARVER = ['S', 'H', 'D', 'C'] as const;

/** Tæl spilføreren ned: Syds længder, de viste hp og til sidst nøglekortets plads. */
function Optaelling({ o, onSvar }: { o: Opgave; onSvar(hos: Hos): void }) {
  const [valgt, setValgt] = useState<(number | null)[]>([null, null, null, null]);
  const [afgivet, setAfgivet] = useState(false);
  const [vist, setVist] = useState<number | null>(null);
  const f = o.optael!;
  const laengder = udfyldt(valgt);
  const skift = (i: number, d: number) => setValgt(laengder.map((x, j) => (j === i ? (x === null ? 3 : x + d) : valgt[j])));
  const rigtig = laengder.every((x, i) => x === f.form[i]);
  return (
    <>
      <span className="sp-note">{TK.trin(!afgivet ? 1 : vist === null ? 2 : 3, 3)}</span>
      {!afgivet ? (
        <>
          <h2 className="sp-spm">{TK.laengder()}</h2>
          <p>{TK.laengderNote()}</p>
          <div className="kf-laengder">
            {FARVER.map((x, i) => {
              const navn = TK.farve(x);
              const n = laengder[i];
              return (
                <div key={x} className="kf-laengde" role="group" aria-label={navn}>
                  <span className="sp-fed" aria-hidden="true">
                    <SuitText text={'♠♥♦♣'[i]} />
                  </span>
                  <button type="button" className="btn small-btn" aria-label={TK.faerre(navn)} disabled={n === 0} onClick={() => skift(i, -1)}>
                    −
                  </button>
                  <output aria-label={navn}>{n ?? TK.tom()}</output>
                  <button type="button" className="btn small-btn" aria-label={TK.flere(navn)} disabled={n === 13} onClick={() => skift(i, 1)}>
                    +
                  </button>
                </div>
              );
            })}
          </div>
          <p className="sp-note">{TK.sum(iAlt(laengder))}</p>
          <button type="button" className="btn primary wide" disabled={laengder.includes(null) || iAlt(laengder) !== 13} onClick={() => setAfgivet(true)}>
            {TK.svar()}
          </button>
        </>
      ) : (
        <>
          <p className="kf-trin" data-rigtigt={rigtig}>
            <SuitText text={TK.dommen(rigtig, TK.laengderFacit(f.form))} />
          </p>
          <TalTrin spm={TK.vist()} svar={svarTal(o, f.vist)} facit={f.vist} valgt={vist} tekst={TK.vistFacit(f.vist, forloebet(o).hp)} onVaelg={setVist} />
          {vist !== null && (
            <>
              <h2 className="sp-spm">
                <SuitText text={TK.hvor(kortNavn(o.noegle!))} />
              </h2>
              <div className="ms-svar">
                {(['S', 'M', null] as const).map((h) => (
                  <button key={h ?? 'x'} type="button" className={h ? 'ms-valg' : 'ms-valg ms-kan-ikke'} data-hos={h ?? ''} onClick={() => onSvar(h)}>
                    {TK.hos(h)}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </>
  );
}

/** Spørgsmålet om kortet: ét kort vælges blandt de lovlige og afleveres. */
function VaelgKort({ o, s, onSvar }: { o: Opgave; s: Situation; onSvar(kort: Kort): void }) {
  const [kort, setKort] = useState<Kort | null>(null);
  return (
    <>
      <h2 className="sp-spm">{TK.spoergsmaal(s.igang.length === 0)}</h2>
      {o.tema !== 'stik1' && <Status o={o} s={s} />}
      <div className="sp-svarkort" role="group" aria-label={TK.dineKort()}>
        {s.lovlige.map((k) => (
          <button key={k} type="button" className={kort === k ? 'sp-spilkort sp-valgt' : 'sp-spilkort'} aria-pressed={kort === k} aria-label={kortNavn(k)} onClick={() => setKort(k)}>
            <SuitText text={kortNavn(k)} />
          </button>
        ))}
      </div>
      <button type="button" className="btn primary wide" disabled={!kort} onClick={() => kort && onSvar(kort)}>
        {TK.svar()}
      </button>
    </>
  );
}

const Status = ({ o, s }: { o: Opgave; s: Situation }) => (
  <p>
    <SuitText text={o.aaben ? TK.statusAaben(o.aaben.trumf, s.krav, kortene(o.dig).length) : TK.status(forloebet(o).kontrakt, s.modspil, s.krav)} />
  </p>
);

interface Svaret {
  rigtigt: boolean;
  xp: number;
  /** Mangler i Tæl spilføreren ned. */
  kort?: Kort;
}

function Opgaven({ o, saved, update, onGaaTil }: { o: Opgave; saved: MsSaved; update(next: MsSaved): void; onGaaTil(id: string | null): void }) {
  const [svaret, setSvaret] = useState<Svaret | null>(null);
  /** Flere valg i samme spil: de kort, der er valgt indtil nu. */
  const [valgte, setValgte] = useState<Kort[]>([]);
  /** Sand, når forsøget på denne skærm er det første. */
  const [frisk, setFrisk] = useState(false);
  const alleValg = useMemo(() => valgene(o), [o]);
  const flere = alleValg.length > 1;
  const nuValg = alleValg[Math.min(valgte.length, alleValg.length - 1)];
  const s = useMemo(() => situationen(nuValg), [nuValg]);
  const tema = TEMAER.find((t) => t.id === o.tema)!;
  const opgaver = opgaverI(o.tema);
  const nr = opgaver.indexOf(o);
  const naeste = OPGAVER[OPGAVER.indexOf(o) + 1];
  const facitBord = useMemo(() => (o.slut ? { ...o, spillet: medValgte(o.slut, alleValg, valgte) } : null), [o, alleValg, valgte]);

  function svar(rigtigt: boolean, kort?: Kort) {
    const foersteGang = rigtigt && !loeste(saved).includes(o.id);
    if (foersteGang) update({ ...saved, xp: addXp(saved.xp, XP_FOR_KORTFOERING), kortfoering: [...loeste(saved), o.id] });
    setSvaret({ rigtigt, xp: foersteGang ? XP_FOR_KORTFOERING : 0, kort });
  }

  /** Ét af flere valg. XP gives kun, når alle valg er rigtige i det allerførste forsøg, også efter en genindlæsning. */
  function svarFlere(kort: Kort) {
    const nye = [...valgte, kort];
    const forsoegt = saved.kortfoeringForsoegt ?? [];
    const erFrisk = valgte.length === 0 ? !forsoegt.includes(o.id) && !loeste(saved).includes(o.id) : frisk;
    let next = forsoegt.includes(o.id) ? saved : { ...saved, kortfoeringForsoegt: [...forsoegt, o.id] };
    if (nye.length === alleValg.length) {
      const rigtigt = nye.every((k, i) => erRigtig(alleValg[i], k));
      const giver = rigtigt && erFrisk;
      if (rigtigt && !loeste(saved).includes(o.id)) next = { ...next, kortfoering: [...loeste(saved), o.id] };
      if (giver) next = { ...next, xp: addXp(next.xp, XP_FOR_KORTFOERING) };
      setSvaret({ rigtigt, xp: giver ? XP_FOR_KORTFOERING : 0, kort });
      window.scrollTo?.(0, 0);
    }
    setFrisk(erFrisk);
    setValgte(nye);
    if (next !== saved) update(next);
  }

  function forfra() {
    setSvaret(null);
    setValgte([]);
  }
  const vaelgKort = <VaelgKort key={valgte.length} o={nuValg} s={s} onSvar={(k) => (flere ? svarFlere(k) : svar(erRigtig(o, k), k))} />;
  const forrige = flere && !svaret && valgte.length > 0 ? alleValg[valgte.length - 1] : null;

  return (
    <>
      <div className="cols sp-opgave">
        <div className="wide-left">
          <BoardColumn>
            {!o.aaben && <Meldinger o={o} />}
            {svaret && facitBord ? <Bord o={facitBord} aabent hele /> : <Bord o={nuValg} aabent={svaret !== null} />}
          </BoardColumn>
        </div>
        <div className="wide-right">
          <section className="card sp-sektion" aria-live="polite">
            <span className="eyebrow">{TK.opgaveAf(tekst(tema.navn), nr + 1, opgaver.length)}</span>
            {flere && !svaret && <span className="sp-note">{TK.valgAf(valgte.length + 1, alleValg.length)}</span>}
            {forrige && <Forrige o={forrige} naeste={nuValg} kort={valgte[valgte.length - 1]} />}
            {svaret && flere ? (
              <FlereFacit valg={alleValg} valgte={valgte} {...svaret} />
            ) : svaret ? (
              <Facit o={o} {...svaret} />
            ) : o.optael ? (
              <Optaelling o={o} onSvar={(h) => svar(h === o.optael!.hos)} />
            ) : o.tema === 'stik1' ? (
              <Stik1 o={o} s={s}>
                {vaelgKort}
              </Stik1>
            ) : (
              vaelgKort
            )}
            {svaret && (naeste || !svaret.rigtigt) && (
              <div className="sp-handlinger">
                {!svaret.rigtigt && (
                  <button type="button" className="btn primary" onClick={forfra}>
                    {TK.proevIgen()}
                  </button>
                )}
                {naeste && (
                  <button type="button" className={svaret.rigtigt ? 'btn primary' : 'btn'} onClick={() => onGaaTil(naeste.id)}>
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

/** Forløbet med det valgte kort, når et andet rigtigt kort blev valgt end det, forløbet bruger. */
function medValgte(slut: readonly Kort[], valg: readonly Opgave[], valgte: readonly Kort[]): Kort[] {
  return valgte.reduce<Kort[]>(
    (linje, k, i) => {
      const brugt = linje[valg[i].spillet.length];
      return erRigtig(valg[i], k) && k !== brugt ? linje.map((x) => (x === brugt ? k : x === k ? brugt : x)) : linje;
    },
    [...slut],
  );
}

/** Dommen over det forrige valg, uden tal, så makkers hånd ikke røbes før facit. */
function Forrige({ o, naeste, kort }: { o: Opgave; naeste: Opgave; kort: Kort }) {
  const rigtig = erRigtig(o, kort);
  const rigtige = o.tal.filter((t) => t.rigtig).map((t) => kortNavn(t.kort));
  // Kortene siden det forrige valg, så de kan ses, uden at der rulles op til bordet
  const s = situationen(naeste);
  const siden = [...s.stik.flat(), ...s.igang].slice(o.spillet.length).map((x) => `${TK.bogstav(x.spiller)} ${kortNavn(x.kort)}`);
  return (
    <div className="kf-trin" data-rigtigt={rigtig}>
      <p>
        <SuitText text={rigtig ? TK.videreRigtigt(kortNavn(kort)) : TK.videreForkert(TK.ellerListe(rigtige))} />
      </p>
      <p className="sp-note">
        <SuitText text={TK.sidenSidst(siden.join(', '))} />
      </p>
    </div>
  );
}

/** Tabellen med kortene i tal. */
function Tal({ o, kort }: { o: Opgave; kort?: Kort }) {
  const linjer = useMemo(() => raekker(o), [o]);
  return (
    <table className="sp-tabel kf-tal">
      <thead>
        <tr>
          {(o.aaben ? TK.kolAaben() : TK.kol()).map((k) => (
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
              {kort && r.kort.includes(kort) && <span className="sp-note"> · {TK.dit()}</span>}
            </th>
            <td className="sp-tal">{o.aaben ? r.stik : TK.snit(r.stik)}</td>
            {!o.aaben && <td className="sp-tal">{TK.procent(r.bet)}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Facit for flere valg: hvert valg med forklaring og tal. */
function FlereFacit({ valg, valgte, rigtigt, xp }: { valg: Opgave[]; valgte: Kort[] } & Svaret) {
  const antal = valg.filter((v, i) => erRigtig(v, valgte[i])).length;
  return (
    <>
      <h2 className="sp-spm" data-rigtigt={rigtigt}>
        <SuitText text={rigtigt ? TK.alleRigtige(xp) : TK.nogleRigtige(antal, valg.length)} />
      </h2>
      <p className="sp-note">{TK.saet()}</p>
      {valg.map((v, i) => (
        <section key={i} className="kf-valg">
          <h3>{TK.valgAf(i + 1, valg.length)}</h3>
          <p>
            <SuitText text={tekst(v.forklaring)} />
          </p>
          <Tal o={v} kort={valgte[i]} />
          <p className="sp-note">{TK.regnet(i === 0 ? v.eksempel.af : v.videre![i - 1].af)}</p>
        </section>
      ))}
    </>
  );
}

function Facit({ o, kort, rigtigt, xp }: { o: Opgave } & Svaret) {
  const bedste = raekker(o).filter((r) => r.rigtig).flatMap((r) => r.kort.map(kortNavn));
  const forkert = o.optael ? TK.hosFacit(kortNavn(o.noegle!), o.optael.hos) : TK.forkert(TK.ellerListe(bedste));
  return (
    <>
      <h2 className="sp-spm" data-rigtigt={rigtigt}>
        <SuitText text={rigtigt ? TK.rigtigt(xp) : forkert} />
      </h2>
      {o.nej && <span className="sp-pille">{TK.modeksempel()}</span>}
      <p>
        <SuitText text={tekst(o.forklaring)} />
      </p>
      {o.optael ? (
        <>
          <p className="sp-fed">
            <SuitText text={TK.laengderFacit(o.optael.form)} />
          </p>
          <p className="sp-note">{TK.passer()}</p>
        </>
      ) : (
        <>
          <h3>{TK.tabel()}</h3>
          <Tal o={o} kort={kort} />
          <p className="sp-note">
            {o.aaben ? TK.regnetAaben() : `${TK.regnet(o.eksempel.af)} ${TK.eksempel(o.eksempel.afgoer)}`}
          </p>
        </>
      )}
    </>
  );
}
