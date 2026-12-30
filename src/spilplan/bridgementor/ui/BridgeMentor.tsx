import { useEffect, useRef, useState } from 'react';
import { FireHaender } from '../../ui/FireHaender';
import { dayOf } from '../../../engine/dates';
import { isDue } from '../../../engine/leitner';
import { addXp } from '../../../engine/xp';
import { getLang, tx } from '../../../i18n';
import { BoardColumn } from '../../../ui/BoardColumn';
import { FeltKort, StikSamles } from '../../../ui/FeltKort';
import { Info } from '../../../ui/Info';
import { SuitText } from '../../../ui/SuitText';
import type { Kort, Spiller } from '../../dds/dds';
import { ddsSolveBoard } from '../../dds/client';
import { haender } from '../../dds/dds';
import type { Parti, Vendepunkt } from '../../helespil/helespil';
import { spilEget } from '../../helespil/helespil';
import type { Tekst } from '../../model/forklaring';
import { lavKoe, type Koe } from '../../spil/koe';
import { erFaerdig, erNS, kravStik, lovlige, spilKort, tur, type Loeser } from '../../spil/spil';
import { kortTekst } from '../../spil/tekster';
import type { SpSaved } from '../../storage';
import { Felter } from '../../ui/Felter';
import { flyvKort } from '../../../ui/flyvKort';
import { AT, Analysen, analyseSlut, rigtige, tomtSvar, type AnalyseSvar } from './Analysen';
import { Vifte } from './Vifte';
import {
  MAX_STOP, PARNAVNE, SPIL, XP_LOEST, afslut, begynd, forbi, modspillet, somHelt, stopFor, tomtBm,
  type Spil, type Stop, type Zone,
} from '../bridgementor';
import './bridgementor.css';

/** Ventetid, før modspillerens plads viser, at der tænkes. */
export const TAENKER_EFTER_MS = 500;

const tekst = (t: Tekst) => (getLang() === 'en' ? t.en : t.da);
const kortNavn = (k: Kort) => kortTekst(k, getLang() !== 'en');
const NAVN: Record<Spiller, Tekst> = {
  N: { da: 'Nord', en: 'North' },
  E: { da: 'Øst', en: 'East' },
  S: { da: 'Syd', en: 'South' },
  W: { da: 'Vest', en: 'West' },
};
const RAEKKE: readonly Spiller[] = ['N', 'E', 'S', 'W'];
const SYMBOL: Record<string, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };
const kontrakten = (k: string) => (k.endsWith('NT') ? k : `${k[0]}${SYMBOL[k[1]]}`);
const niveauNavn = (n: number) => [tx('Begynder', 'Beginner'), tx('Øvet', 'Intermediate'), tx('Rutineret', 'Advanced')][n - 1];
const bud = (b: string) => (b === 'Pas' ? tx('Pas', 'Pass') : b === 'X' ? tx('D', 'X') : b);

export const BM = {
  titel: () => tx('BridgeMentor', 'BridgeMentor'),
  slogan: () => tx('Spil. Tænk. Lær.', 'Play. Think. Learn.'),
  intro: () => tx('Otte spil, hvor planen lægges før første kort, og kun de kritiske øjeblikke stopper spillet.', 'Eight deals where you make the plan before the first card, and only the critical moments stop the play.'),
  hjaelp: () => tx(
    'Spillet er en moderne udgave af Autobridge. Med hjælp stoppes et kort, der ødelægger planen, og forklaringen vises. Uden hjælp spilles der til ende, og gennemgangen kommer bagefter.',
    'A modern take on Autobridge. With help, a card that ruins the plan is stopped and explained. Without help you play to the end and get the review afterwards.',
  ),
  underOpbygning: () => tx('Under opbygning: de første otte spil.', 'Under construction: the first eight deals.'),
  spil: (n: number) => tx(`Spil ${n}`, `Deal ${n}`),
  fremgang: (n: number, af: number) => tx(`${n} af ${af} løst`, `${n} of ${af} solved`),
  vaerktoej: () => tx('Min værktøjskasse', 'My toolbox'),
  tomKasse: () => tx('Læringspunkterne samles her, efterhånden som spillene er spillet.', 'The learning points collect here as you play the deals.'),
  gentag: () => tx('Til gentagelse', 'Due again'),
  gentagTekst: (n: number) => tx(`Tvillingen, spil ${n}, er klar igen`, `The twin, deal ${n}, is due again`),
  nr: (n: number) => tx(`BridgeMentor · ${n} af ${SPIL.length}`, `BridgeMentor · ${n} of ${SPIL.length}`),
  kontrakt: (k: string, udspil: string) => tx(`${k} af Syd. Vest spiller ${udspil} ud.`, `${k} by South. West leads the ${udspil}.`),
  meldinger: () => tx('Meldingerne', 'The bidding'),
  zonen: (z: Zone) => ({
    ingen: tx('Zonen: ingen', 'Vulnerable: none'),
    ns: tx('Zonen: Nord–Syd', 'Vulnerable: North–South'),
    oev: tx('Zonen: Øst–Vest', 'Vulnerable: East–West'),
    alle: tx('Zonen: alle', 'Vulnerable: all'),
  })[z],
  igenTryk: (k: string) => tx(`${k} er løftet. Et tryk mere spiller kortet.`, `The ${k} is lifted. Tap it again to play it.`),
  plan: () => tx('Din spilleplan', 'Your plan'),
  planSpm: () => tx('Hvad gør du?', 'What will you do?'),
  hjaelpValg: () => tx('Med hjælp', 'With help'),
  udenValg: () => tx('Uden hjælp', 'Without help'),
  start: () => tx('Spil kortene', 'Play the cards'),
  dinTur: (p: Spiller) => tx(`${tekst(NAVN[p])} skal spille et kort`, `${tekst(NAVN[p])} to play a card`),
  modspil: () => tx('Modspillet spiller …', 'The defenders play …'),
  taenker: () => tx('tænker …', 'thinking …'),
  stik: (i: number, ns: number, k: number) => tx(`Stik ${i}. Nord–Syd har ${ns} af de ${k} stik, der kræves.`, `Trick ${i}. North–South have ${ns} of the ${k} tricks needed.`),
  sidste: (t: string) => tx(`Sidste stik: ${t}`, `Last trick: ${t}`),
  stoppet: (k: string) => tx(`Stop: ${k} ødelægger planen.`, `Stop: the ${k} ruins the plan.`),
  vaelgAndet: () => tx('Et andet kort vælges.', 'Choose another card.'),
  hint: (n: number) => tx(`Hint ${n} af 3`, `Hint ${n} of 3`),
  hintKnap: (n: number) => [tx('Point', 'Points'), tx('Fordeling', 'Shape'), tx('Teknik', 'Technique')][n],
  vundet: (ns: number, k: number) => tx(`✓ Kontrakten holdt: ${ns} stik, ${k} krævet`, `✓ Contract made: ${ns} tricks, ${k} needed`),
  tabt: (ns: number, k: number) => tx(`✗ Kontrakten gik ned: ${ns} stik, ${k} krævet`, `✗ Contract defeated: ${ns} tricks, ${k} needed`),
  ikkeLoest: () => tx('Spillet tæller ikke som løst efter to stop.', 'The deal does not count as solved after two stops.'),
  xp: (n: number) => tx(`+${n} XP`, `+${n} XP`),
  valgt: () => tx('Din plan', 'Your plan'),
  vinder: () => tx('Den vindende plan', 'The winning plan'),
  gjorde: () => tx('Det gjorde du', 'What you did'),
  trumfrunder: (n: number) => tx(`Trumf blev spillet ud ${n} gange af Nord–Syd.`, `North–South led trumps ${n} times.`),
  trumfninger: (n: number) => tx(`Bordet trumfede ${n} gange.`, `Dummy ruffed ${n} times.`),
  udspil: (l: string) => tx(`Farverne blev spillet ud i rækkefølgen ${l}.`, `The suits were led in this order: ${l}.`),
  stopListe: (stik: number, kort: string) => tx(`Stoppet i stik ${stik} ved ${kort}.`, `Stopped in trick ${stik} on the ${kort}.`),
  vendepunkt: (stik: number, kort: string) => tx(`Vendepunktet var stik ${stik}, dit kort: ${kort}.`, `The turning point was trick ${stik}, your card: ${kort}.`),
  laert: () => tx('Det tager du med', 'What to take with you'),
  kritisk: () => tx('Det kritiske øjeblik', 'The critical moment'),
  alle: () => tx('Alle fire hænder', 'All four hands'),
  igen: () => tx('Prøv igen', 'Try again'),
  naeste: () => tx('Næste spil', 'Next deal'),
  oversigt: () => tx('Til oversigten', 'To the overview'),
  tilbage: () => tx('Tilbage til Spilplan', 'Back to Game plan'),
  fejl: () => tx('Modspillet kunne ikke regnes; spillet kan spilles igen.', 'The defence could not be computed; the deal can be played again.'),
  bordet: () => tx('Spillet', 'The play'),
  stikket: () => tx('Stikket', 'The trick'),
  antal: (n: number) => tx(`${n} kort`, `${n} cards`),
};

interface Props {
  saved: SpSaved;
  update(next: SpSaved): void;
  onTilbage(): void;
  /** DDS; i testene en løser i Node, ellers arbejderen. */
  loeser?: Loeser;
}

export function BridgeMentor({ saved, update, onTilbage, loeser }: Props) {
  const [indeks, setIndeks] = useState<number | null>(null);
  const [koersel, setKoersel] = useState(0);
  const bm = saved.bridgementor ?? tomtBm();
  const today = dayOf(Date.now(), saved.settings.dayStartsAtHour);
  const aabn = (i: number) => {
    setIndeks(i);
    setKoersel((k) => k + 1);
    window.scrollTo?.(0, 0);
  };

  if (indeks === null) {
    const due = SPIL.map((p, i) => [p, i] as const).filter(([p]) => bm.igen[p.id] && isDue(bm.igen[p.id], today));
    const punkter = [...new Map(SPIL.flatMap((p) => p.laering).map((l) => [l.id, l])).values()].filter((l) => bm.vaerktoej.includes(l.id));
    return (
      <>
        <header className="screen-head">
          <h1>{BM.titel()}</h1>
          <Info topic={BM.titel()}>{BM.hjaelp()}</Info>
        </header>
        <p className="sp-fed">{BM.slogan()}</p>
        <p className="sp-intro">{BM.intro()}</p>
        <p className="sp-note">{BM.underOpbygning()}</p>
        {due.length > 0 && (
          <section className="card sp-sektion" aria-labelledby="bm-gentag">
            <h2 id="bm-gentag">{BM.gentag()}</h2>
            {due.map(([p, i]) => (
              <button key={p.id} type="button" className="btn primary wide" onClick={() => aabn(i)}>
                {BM.gentagTekst(i + 1)}
              </button>
            ))}
          </section>
        )}
        <section className="card sp-helespil" aria-labelledby="bm-spil">
          <h2 id="bm-spil">{BM.fremgang(bm.loest.length, SPIL.length)}</h2>
          <progress className="sp-fremgang" max={SPIL.length} value={bm.loest.length} aria-label={BM.fremgang(bm.loest.length, SPIL.length)} />
          <Felter
            faa
            antal={SPIL.length}
            navn={(i) => BM.spil(i + 1)}
            loest={(i) => (bm.loest.includes(SPIL[i].id) ? tekst(PARNAVNE[SPIL[i].par - 1]) : undefined)}
            data={(i) => ({ 'data-bm': SPIL[i].id })}
            onAabn={aabn}
          />
        </section>
        <section className="card sp-sektion" aria-labelledby="bm-kasse">
          <h2 id="bm-kasse">{BM.vaerktoej()}</h2>
          {punkter.length === 0 ? (
            <p className="sp-note">{BM.tomKasse()}</p>
          ) : (
            <ul className="bm-liste">
              {punkter.map((l) => (
                <li key={l.id}>
                  <strong>{tekst(l.titel)}</strong>
                  <span>
                    <SuitText text={tekst(l.tekst)} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <button type="button" className="btn wide" onClick={onTilbage}>
          {BM.tilbage()}
        </button>
      </>
    );
  }

  const p = SPIL[indeks];
  return (
    <>
      <header className="screen-head">
        <h1>{BM.titel()}</h1>
      </header>
      <Forsoeg
        key={koersel}
        p={p}
        nr={indeks + 1}
        loeser={loeser ?? ddsSolveBoard}
        onSlut={(f) => {
          const r = afslut(saved.bridgementor ?? tomtBm(), p, f, today);
          update({ ...saved, xp: addXp(saved.xp, r.xp), bridgementor: r.gemt });
          return r.xp;
        }}
        onIgen={() => aabn(indeks)}
        onNaeste={() => (indeks === SPIL.length - 1 ? setIndeks(null) : aabn(indeks + 1))}
      />
      <button type="button" className="btn wide" onClick={() => setIndeks(null)}>
        {BM.oversigt()}
      </button>
    </>
  );
}

interface ForsoegProps {
  p: Spil;
  nr: number;
  loeser: Loeser;
  /** Gemmer forsøget og giver de XP, det gav. */
  onSlut(f: { holdt: boolean; stop: number; hint: number }): number;
  onIgen(): void;
  onNaeste(): void;
}

interface StopNote {
  stik: number;
  kort: Kort;
  stop: Stop;
}

function Forsoeg({ p, nr, loeser, onSlut, onIgen, onNaeste }: ForsoegProps) {
  const [koe] = useState<Koe>(() => lavKoe(loeser));
  const [fase, setFase] = useState<'plan' | 'spil'>('plan');
  const [planValg, setPlanValg] = useState<number | null>(null);
  const [analyse, setAnalyse] = useState<AnalyseSvar>(() => tomtSvar(p.analyse));
  const [hjaelp, setHjaelp] = useState(true);
  const [parti, setParti] = useState<Parti>(() => begynd(p));
  const [stops, setStops] = useState<StopNote[]>([]);
  const [aktivStop, setAktivStop] = useState<Stop | null>(null);
  const [valgt, setValgt] = useState<Kort | null>(null);
  const [hint, setHint] = useState(0);
  const [tabt, setTabt] = useState<(Vendepunkt & { nr: number }) | null>(null);
  const [fejl, setFejl] = useState(false);
  const [taenker, setTaenker] = useState(false);
  const [xp, setXp] = useState<number | null>(null);
  const levende = useRef(true);
  const s = parti.s;
  const [stikVedStart] = useState(() => Math.floor(parti.s.historik.length / 4));
  const faerdig = erFaerdig(s);
  const minTur = faerdig || fase === 'plan' ? null : tur(s);
  const krav = kravStik(p.kontrakt);
  const holdt = faerdig && s.ns >= krav;

  useEffect(() => {
    levende.current = true;
    return () => {
      levende.current = false;
      koe.afbryd();
    };
  }, [koe]);

  useEffect(() => {
    if (fase !== 'spil' || faerdig || fejl || erNS(tur(parti.s))) return;
    let aktiv = true;
    const ur = setTimeout(() => aktiv && setTaenker(true), TAENKER_EFTER_MS);
    modspillet(p, parti, koe.hoej).then(
      (n) => {
        if (!aktiv) return;
        setTaenker(false);
        setParti(n);
      },
      () => aktiv && setFejl(true),
    );
    return () => {
      aktiv = false;
      clearTimeout(ur);
      setTaenker(false);
    };
  }, [p, parti, faerdig, fejl, fase, koe]);

  useEffect(() => {
    if (faerdig && xp === null) setXp(onSlut({ holdt: s.ns >= krav, stop: stops.length, hint }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [faerdig]);

  function vaelg(k: Kort, fra: HTMLElement) {
    if (faerdig || !erNS(tur(s))) return;
    const st = hjaelp ? stopFor(p, s, k) : null;
    if (st) {
      setAktivStop(st);
      setStops((x) => [...x, { stik: Math.floor(s.historik.length / 4) + 1, kort: k, stop: st }]);
      return;
    }
    setAktivStop(null);
    flyvKort(fra, kortNavn(k), tur(s) as 'N' | 'S');
    const foer = parti;
    const nrKort = foer.s.historik.length;
    setParti({ ...foer, s: spilKort(foer.s, k) });
    spilEget(somHelt(p), foer, k, koe.lav).then(
      (r) => {
        if (levende.current && r.tabt) setTabt((t) => (t && t.nr < nrKort ? t : { ...r.tabt!, nr: nrKort }));
      },
      (e: Error) => {
        if (levende.current && e.message !== 'afbrudt') setFejl(true);
      },
    );
  }

  /** Første tryk løfter kortet, andet tryk spiller det (kortene i viften ligger tæt). */
  function tryk(k: Kort, fra: HTMLElement) {
    if (valgt !== k) return setValgt(k);
    setValgt(null);
    vaelg(k, fra);
  }

  const antalStik = Math.floor(s.historik.length / 4);
  const samles = antalStik > stikVedStart ? s.historik.slice((antalStik - 1) * 4, antalStik * 4) : [];
  const lov = minTur && erNS(minTur) ? lovlige(s) : [];
  const felt: Partial<Record<Spiller, Kort>> = {};
  s.stik.forEach((k, i) => (felt[RAEKKE[(RAEKKE.indexOf(s.udspiller) + i) % 4]] = k));
  const sidsteStik = s.stik.length === 0 && s.historik.length > 0 ? s.historik.slice(-4) : [];
  const stikNr = Math.min(13, Math.floor(s.historik.length / 4) + 1);
  const skjult = (m: 'E' | 'W') => (
    <>
      <span className="sp-navn">{tekst(NAVN[m])}</span>
      <span className="sp-skjult">{taenker && minTur === m ? BM.taenker() : BM.antal(s.haender[m].length)}</span>
    </>
  );

  const zone = (
    <p className="bm-zone" data-i-zonen={p.meld.zone === 'ingen' ? undefined : true}>
      {BM.zonen(p.meld.zone)}
    </p>
  );

  const meld = (
    <section className="card sp-sektion" aria-labelledby="bm-meld">
      <h2 id="bm-meld">{BM.meldinger()}</h2>
      {zone}
      <div className="bm-meld">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="sp-navn">
            {tekst(NAVN[RAEKKE[(RAEKKE.indexOf(p.meld.giver as Spiller) + i) % 4]])}
          </span>
        ))}
        {p.meld.bud.map((b, i) => (
          <span key={i}>
            <SuitText text={bud(b)} />
          </span>
        ))}
      </div>
      <p>
        <SuitText text={tekst(analyseSlut(analyse) ? p.meldtekst : p.analyse.meldtekst)} />
      </p>
    </section>
  );

  return (
    <div className="cols">
      <div className="wide-left">
        <BoardColumn>
          <section className="card sp-bordkort sp-spilbord sp-kortbord bm-bord">
            <span className="eyebrow">
              <SuitText text={BM.kontrakt(kontrakten(p.kontrakt), kortNavn(p.udspil))} />
            </span>
            {zone}
            <figure className="sp-bord" aria-label={BM.bordet()}>
              <div className="sp-plads sp-nord">
                <span className="sp-navn">{tekst(NAVN.N)}</span>
                <Vifte kort={s.haender.N} aktiv={minTur === 'N'} lov={lov} valgt={valgt} onVaelg={tryk} />
              </div>
              <div className="sp-plads sp-vest">{skjult('W')}</div>
              <div className="sp-kompas sp-felt" role="group" aria-label={BM.stikket()}>
                <span className="sp-k-n">{felt.N ? <FeltKort kort={kortNavn(felt.N)} /> : 'N'}</span>
                <span className="sp-k-v">{felt.W ? <FeltKort kort={kortNavn(felt.W)} /> : tx('V', 'W')}</span>
                <span className="sp-k-oe">{felt.E ? <FeltKort kort={kortNavn(felt.E)} /> : tx('Ø', 'E')}</span>
                <span className="sp-k-s">{felt.S ? <FeltKort kort={kortNavn(felt.S)} /> : 'S'}</span>
                {samles.length > 0 && (
                  <StikSamles key={antalStik} vinder={s.udspiller} kort={samles.map((x) => ({ plads: x.spiller, tekst: kortNavn(x.kort) }))} />
                )}
              </div>
              <div className="sp-plads sp-oest">{skjult('E')}</div>
              <div className="sp-plads sp-syd">
                <Vifte kort={s.haender.S} aktiv={minTur === 'S'} lov={lov} valgt={valgt} onVaelg={tryk} />
                <span className="sp-navn">{tx('Syd · dig', 'South · you')}</span>
              </div>
            </figure>
            {valgt && (
              <p className="sp-note" role="status">
                <SuitText text={BM.igenTryk(kortNavn(valgt))} />
              </p>
            )}
            {sidsteStik.length > 0 && !faerdig && (
              <p className="sp-note">
                <SuitText text={BM.sidste(sidsteStik.map((x) => `${tekst(NAVN[x.spiller])} ${kortNavn(x.kort)}`).join(', '))} />
              </p>
            )}
          </section>
        </BoardColumn>
      </div>
      <div className="wide-right">
        {fase === 'plan' ? (
          <>
            {meld}
            <Analysen analyse={p.analyse} svar={analyse} onSvar={setAnalyse} />
            {analyseSlut(analyse) && (
              <section className="card sp-sektion" aria-labelledby="bm-plan">
                <span className="eyebrow">{`${BM.nr(nr)} · ${niveauNavn(p.niveau)}`}</span>
                <h2 id="bm-plan">{BM.planSpm()}</h2>
                <div className="bm-valg" role="radiogroup" aria-label={BM.plan()}>
                  {p.planer.map((t, i) => (
                    <button key={i} type="button" role="radio" aria-checked={planValg === i} className="bm-svar" onClick={() => setPlanValg(i)}>
                      <SuitText text={tekst(t)} />
                    </button>
                  ))}
                </div>
                <div className="bm-valg bm-hjaelp" role="radiogroup" aria-label={tx('Hjælp', 'Help')}>
                  {[true, false].map((h) => (
                    <button key={String(h)} type="button" role="radio" aria-checked={hjaelp === h} className="bm-svar" onClick={() => setHjaelp(h)}>
                      {h ? BM.hjaelpValg() : BM.udenValg()}
                    </button>
                  ))}
                </div>
                <button type="button" className="btn primary wide" disabled={planValg === null} onClick={() => setFase('spil')}>
                  {BM.start()}
                </button>
              </section>
            )}
          </>
        ) : (
          <>
            <section className="card sp-sektion" aria-live="polite">
              <span className="eyebrow">{BM.nr(nr)}</span>
              {fejl ? (
                <p role="alert">{BM.fejl()}</p>
              ) : faerdig ? (
                <>
                  <h2 className="sp-spm" data-rigtigt={holdt}>
                    {holdt ? BM.vundet(s.ns, krav) : BM.tabt(s.ns, krav)}
                  </h2>
                  {stops.length >= MAX_STOP && <p className="sp-note">{BM.ikkeLoest()}</p>}
                  {!!xp && <p className="sp-note">{BM.xp(XP_LOEST)}</p>}
                  {!holdt && tabt && (
                    <p>
                      <SuitText text={BM.vendepunkt(tabt.stik, kortNavn(tabt.kort))} />
                    </p>
                  )}
                </>
              ) : (
                <>
                  <h2 className="sp-spm">{minTur && erNS(minTur) ? BM.dinTur(minTur) : BM.modspil()}</h2>
                  <p className="sp-note">{BM.stik(stikNr, s.ns, krav)}</p>
                  {aktivStop && (
                    <div className="bm-stop" role="alert">
                      <p className="sp-fed">
                        <SuitText text={BM.stoppet(kortNavn(stops[stops.length - 1].kort))} />
                      </p>
                      <p>
                        <SuitText text={tekst(aktivStop.tekst)} />
                      </p>
                      <p>{BM.vaelgAndet()}</p>
                    </div>
                  )}
                </>
              )}
            </section>
            {!faerdig && hjaelp && (
              <section className="card sp-sektion" aria-live="polite">
                {Array.from({ length: hint }, (_, i) => (
                  <p key={i}>
                    <strong>{BM.hint(i + 1)}: </strong>
                    <SuitText text={tekst(forbi(p, s) && i === 2 ? p.efter : p.hint[i])} />
                  </p>
                ))}
                {hint < 3 && (
                  <button type="button" className="btn wide" onClick={() => setHint(hint + 1)}>
                    {`${BM.hint(hint + 1)}: ${BM.hintKnap(hint)}`}
                  </button>
                )}
              </section>
            )}
            {faerdig && <Facit p={p} s={s} planValg={planValg!} stops={stops} analyse={analyse} />}
            {(faerdig || fejl) && (
              <div className="sp-handlinger">
                {faerdig && !fejl && (
                  <button type="button" className="btn primary" onClick={onNaeste}>
                    {nr === SPIL.length ? BM.oversigt() : BM.naeste()}
                  </button>
                )}
                <button type="button" className="btn" onClick={onIgen}>
                  {BM.igen()}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Facit({ p, s, planValg, stops, analyse }: { p: Spil; s: Parti['s']; planValg: number; stops: StopNote[]; analyse: AnalyseSvar }) {
  const trumf = s.trumf;
  const udspil: { spiller: Spiller; kort: Kort }[] = [];
  let ruffs = 0;
  for (let i = 0; i < s.historik.length; i += 4) {
    const stik = s.historik.slice(i, i + 4);
    if (erNS(stik[0].spiller)) udspil.push(stik[0]);
    ruffs += stik.filter((x) => x.spiller === 'N' && x.kort[0] === trumf && stik[0].kort[0] !== trumf).length;
  }
  const farver = udspil.map((x) => SYMBOL[x.kort[0]]).join(' ');
  const alle = haender(p.fordeling);
  return (
    <>
      <section className="card sp-sektion">
        {!analyse.sprunget && <p>{AT.resultat(rigtige(p.analyse, analyse), p.analyse.udsagn.length + 2)}</p>}
        <p>
          <SuitText text={tekst(p.meldtekst)} />
        </p>
        <p>
          <strong>{BM.valgt()}: </strong>
          <SuitText text={tekst(p.planer[planValg])} /> {planValg === p.rigtig ? '✓' : '✗'}
        </p>
        {planValg !== p.rigtig && (
          <p>
            <strong>{BM.vinder()}: </strong>
            <SuitText text={tekst(p.planer[p.rigtig])} />
          </p>
        )}
        <h3>{BM.gjorde()}</h3>
        <p>
          <SuitText text={BM.udspil(farver)} />
        </p>
        {trumf !== 'NT' && (
          <p>
            {BM.trumfrunder(udspil.filter((x) => x.kort[0] === trumf).length)} {BM.trumfninger(ruffs)}
          </p>
        )}
        {stops.map((x, i) => (
          <p key={i}>
            <SuitText text={BM.stopListe(x.stik, kortNavn(x.kort))} />
          </p>
        ))}
        <h3>{BM.kritisk()}</h3>
        <p>
          <SuitText text={tekst(p.stop[0].tekst)} />
        </p>
        <h3>{BM.laert()}</h3>
        <ul className="bm-liste">
          {p.laering.map((l) => (
            <li key={l.id}>
              <strong>{tekst(l.titel)}</strong>
              <span>
                <SuitText text={tekst(l.tekst)} />
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="card sp-alle">
        <h2>{BM.alle()}</h2>
        <FireHaender haender={alle} navn={(h) => tekst(NAVN[h])} />
      </section>
    </>
  );
}
