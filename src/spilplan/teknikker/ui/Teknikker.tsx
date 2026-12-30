import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { mulberry32 } from '../../../engine/rng';
import { addXp } from '../../../engine/xp';
import { getLang, tx } from '../../../i18n';
import { BoardColumn } from '../../../ui/BoardColumn';
import { Info, InfoList, type InfoTopic } from '../../../ui/Info';
import { SuitText } from '../../../ui/SuitText';
import { FeltKort } from '../../../ui/FeltKort';
import type { Kort, Spiller } from '../../dds/dds';
import { ddsSolveBoard } from '../../dds/client';
import type { Tekst } from '../../model/forklaring';
import { lavKoe } from '../../spil/koe';
import { erFaerdig, erNS, lovlige, modspilsKort, spilKort, tur, type Loeser, type Stilling } from '../../spil/spil';
import { kortTekst } from '../../spil/tekster';
import type { SpSaved } from '../../storage';
import { HaandTekst, SpilHaand } from '../../ui/Spil';
import { Felter } from '../../ui/Felter';
import { AABNE_NAVNE, SLUTSTILLINGER, fastModspil, slutstilling, vurder, type Slutstilling, type Vurdering } from '../aabne';
import { STILLINGER, TEKNIKNAVNE, XP_RIGTIGT, antalStik, dom, facit, stillingen, type Dom, type Facit, type Teknikstilling } from '../teknikker';

/**
 * Avancerede teknikker i Spilplan (SPEC-avancerede-teknikker.md, trin 2, mock-up'en `mockup-teknikker.html`): en fast
 * række af håndplukkede stillinger med åbne kort. Syd er inde; brugeren vælger ét af Syds kort, facit kommer fra DDS, og
 * stillingen kan spilles færdig. 10 XP første gang pr. stilling og kun for et nøglekort; løste stillinger står i det
 * valgfrie felt `teknikker` i `spilplan:v1`.
 */

const RANG = '23456789TJQKA';
const tekst = (t: Tekst) => (getLang() === 'en' ? t.en : t.da);
const da = () => getLang() !== 'en';
const kortNavn = (k: Kort) => kortTekst(k, da());
const SPILLER: Record<Spiller, Tekst> = {
  N: { da: 'Nord', en: 'North' },
  E: { da: 'Øst', en: 'East' },
  S: { da: 'Syd', en: 'South' },
  W: { da: 'Vest', en: 'West' },
};
const spillerNavn = (p: Spiller) => tekst(SPILLER[p]);

export const TK = {
  titel: () => tx('Avancerede teknikker', 'Advanced techniques'),
  intro: () => tx('Håndplukkede stillinger med åbne kort. Du finder kortet, der holder kontrakten.', 'Hand-picked positions with all cards open. You find the card that makes the contract.'),
  loest: (n: number, af: number) => tx(`${n} af ${af} løst`, `${n} of ${af} solved`),
  stilling: (n: number) => tx(`Stilling ${n}`, `Position ${n}`),
  men: (navn: string) => tx(`${navn}, men …`, `${navn}, but …`),
  fortsaet: (n: number) => tx(`Fortsæt med stilling ${n}`, `Continue with position ${n}`),
  start: () => tx('Start med stilling 1', 'Start with position 1'),
  igen: () => tx('Gå igennem stillingerne igen', 'Go through the positions again'),
  hjaelpTitel: () => tx('Avancerede teknikker', 'Advanced techniques'),
  hjaelp: (): InfoTopic[] => [
    {
      id: 'hvad',
      title: tx('Hvad er det?', 'What is it?'),
      text: tx(
        'Stillinger, hvor teknikken afgør, om kontrakten holder: skvis, indspil, trumfkup, taber på taber og andre spilteknikker. Alle fire hænder er åbne, og Syd er inde.',
        'Positions where the technique decides whether the contract makes: squeezes, endplays, trump coups, loser on loser and other card play techniques. All four hands are open, and South is on lead.',
      ),
    },
    {
      id: 'taeller',
      title: tx('Hvordan tæller det?', 'How does it count?'),
      text: tx(
        'Et kort, der holder kravet, er rigtigt og giver 10 XP første gang. Stillingerne står i fast rækkefølge uden for dagens session.',
        'A card that holds the requirement is right and gives 10 XP the first time. The positions come in a fixed order, outside the daily session.',
      ),
    },
    {
      id: 'aabne',
      title: tx('Stiktallene', 'The trick counts'),
      text: tx(
        'Stiktallene i facit er regnet med åbne kort. Det rigtige kort kan kun findes, når alle hænderne kan ses.',
        'The trick counts in the answer are computed with open cards. The right card can only be found when all hands can be seen.',
      ),
    },
    {
      id: 'kort',
      title: tx('Kortene spillet ud', 'Playing the cards'),
      text: tx(
        'I Åbne kort spilles alle Nord–Syds kort, og efter hvert kort står der, om det holder. XP gives kun, når første forsøg går igennem uden et kort, der koster.',
        'In Open cards every North–South card is played, and after each card it says whether it holds. XP is only given when the first attempt goes through without a costly card.',
      ),
    },
    {
      id: 'hele',
      title: tx('Hele spil', 'Whole deals'),
      text: tx(
        'Modhænderne er skjulte, og teknikken navngives først efter spillet. I enkelte spil vælger appen til sidst, hvor en honnør sidder, så et gæt ikke redder spillet.',
        "The defenders' hands are hidden, and the technique is named only after the deal. In some deals the app decides last where an honour is, so a guess doesn't save the deal.",
      ),
    },
  ],
  tilbageFacit: () => tx('Tilbage til facit', 'Back to the answer'),
  tilbage: () => tx('Tilbage til Spilplan', 'Back to Game plan'),
  stillingAf: (n: number, af: number) => tx(`Avancerede teknikker · ${n} af ${af}`, `Advanced techniques · ${n} of ${af}`),
  sydInde: () => tx('Syd er inde', 'South is on lead'),
  krav: (p: Pick<Teknikstilling, 'trumf' | 'kraev' | 'pbn'>, antal?: number) => {
    const n = antal ?? antalStik(p as Teknikstilling);
    const trumf = p.trumf === 'NT' ? tx('Sans', 'No trump') : tx(`${'♠♥♦♣'['SHDC'.indexOf(p.trumf)]} som trumf`, `${'♠♥♦♣'['SHDC'.indexOf(p.trumf)]} as trumps`);
    const stik = p.kraev === n ? tx(`alle ${n} stik`, `all ${n} tricks`) : tx(`${p.kraev} af de ${n} stik`, `${p.kraev} of the ${n} tricks`);
    return tx(`${trumf}. Nord–Syd skal have ${stik}. Alle kort er åbne.`, `${trumf}. North–South need ${stik}. All cards are open.`);
  },
  spoergsmaal: () => tx('Hvilket kort spiller Syd?', 'Which card does South play?'),
  sydsKort: () => tx('Syds kort', "South's cards"),
  svar: () => tx('Svar', 'Answer'),
  henter: () => tx('Regner med DDS …', 'Computing with DDS …'),
  fejl: () => tx('Facit kunne ikke regnes; svaret kan afgives igen.', 'The answer could not be computed; the answer can be submitted again.'),
  rigtigt: (xp: number) => (xp > 0 ? tx(`✓ Rigtigt · +${xp} XP`, `✓ Right · +${xp} XP`) : tx('✓ Rigtigt', '✓ Right')),
  forkert: (kostede: number) => tx(`✗ Ikke nøglekortet · kostede ${kostede} ${kostede === 1 ? 'stik' : 'stik'}`, `✗ Not the key card · cost ${kostede} ${kostede === 1 ? 'trick' : 'tricks'}`),
  noegle: (k: string) => tx(`Nøglekortet er ${k}.`, `The key card is ${k}.`),
  negativ: () => tx('Her virker teknikken ikke.', "Here the technique doesn't work."),
  stik: (n: number) => tx(`${n} ${n === 1 ? 'stik' : 'stik'}`, `${n} ${n === 1 ? 'trick' : 'tricks'}`),
  kortTabel: () => tx('Kort og stik', 'Cards and tricks'),
  forbehold: () => tx('Stiktallene er med åbne kort: det rigtige kort kan kun findes, når man kan se alle hænderne.', 'The trick counts are with open cards: the right card can only be found when all hands can be seen.'),
  proevIgen: () => tx('Prøv igen', 'Try again'),
  naeste: () => tx('Næste stilling', 'Next position'),
  tilListen: () => tx('Tilbage til listen', 'Back to the list'),
  spilFaerdig: () => tx('Spil stillingen færdig', 'Play the position out'),
  spilTitel: () => tx('Spil stillingen færdig', 'Playing the position out'),
  spilDinTur: (p: Spiller) => tx(`${spillerNavn(p)} skal spille et kort`, `${spillerNavn(p)} to play a card`),
  spilModspil: () => tx('Modspillet spiller …', 'The defenders play …'),
  spilStik: (ns: number, krav: number, i: number) => tx(`Stik ${i}. Nord–Syd har ${ns} af de ${krav} stik, der kræves.`, `Trick ${i}. North–South have ${ns} of the ${krav} tricks needed.`),
  spilResultat: (ns: number, krav: number, i: number) =>
    ns >= krav
      ? tx(`Nord–Syd tog ${ns} af de ${i} stik. Kravet på ${krav} er nået.`, `North–South took ${ns} of the ${i} tricks. The requirement of ${krav} is met.`)
      : tx(`Nord–Syd tog ${ns} af de ${i} stik. Kravet på ${krav} blev ikke nået.`, `North–South took ${ns} of the ${i} tricks. The requirement of ${krav} was not met.`),
  aabneTitel: () => tx('Åbne kort', 'Open cards'),
  aabneIntro: () => tx('Slutstillinger, hvor alle Nord–Syds kort spilles, og hvert kort bedømmes.', 'End positions where every North–South card is played and each card is judged.'),
  aabneStart: () => tx('Start med åbne kort', 'Start with open cards'),
  aabneFortsaet: (n: number) => tx(`Fortsæt med åbne kort ${n}`, `Continue with open cards ${n}`),
  aabneIgen: () => tx('Gå igennem de åbne kort igen', 'Go through the open cards again'),
  aabneFelt: (n: number) => tx(`Åbne kort ${n}`, `Open cards ${n}`),
  aabneAf: (n: number, af: number) => tx(`Åbne kort · ${n} af ${af}`, `Open cards · ${n} of ${af}`),
  holder: (k: string) => tx(`✓ ${k} holder.`, `✓ The ${k} holds.`),
  koster: (k: string, n: number) => tx(`✗ ${k} koster ${n} stik.`, `✗ The ${k} costs ${n} ${n === 1 ? 'trick' : 'tricks'}.`),
  fortryd: () => tx('Fortryd', 'Undo'),
  spilVidere: () => tx('Spil videre', 'Play on'),
  tabt: (krav: number) => tx(`Kravet på ${krav} stik kan ikke længere nås.`, `The requirement of ${krav} tricks can no longer be met.`),
  vendepunkt: (stik: number, k: string, bedste: string) =>
    tx(`Vendepunktet var i stik ${stik}: ${k} kostede stik, og ${bedste} holdt.`, `The turning point was trick ${stik}: the ${k} cost tricks, and ${bedste} held.`),
  ikkeLoest: () => tx('Stillingen er ikke løst.', 'The position is not solved.'),
  loestNu: (xp: number) => (xp > 0 ? tx(`✓ Løst · +${xp} XP`, `✓ Solved · +${xp} XP`) : tx('✓ Løst', '✓ Solved')),
  kunFoerste: () => tx('XP gives kun for første forsøg.', 'XP is only given for the first attempt.'),
  spilSidste: (t: string) => tx(`Sidste stik: ${t}`, `Last trick: ${t}`),
  spilFejl: () => tx('Modspillet kunne ikke regnes; stillingen kan spilles igen.', 'The defence could not be computed; the position can be played again.'),
  spilIgen: () => tx('Spil det igen', 'Play it again'),
  handNord: () => tx('Nord', 'North'),
  skjult: (n: number) => tx(`${n} kort`, `${n} cards`),
};

/** Antal løste stillinger. */
export const antalLoest = (saved: SpSaved) => (saved.teknikker ?? []).filter((id) => STILLINGER.some((p) => p.id === id)).length;
/** Første stilling, der ikke er løst; ellers den første. */
export const foersteUloeste = (saved: SpSaved) => {
  const i = STILLINGER.findIndex((p) => !(saved.teknikker ?? []).includes(p.id));
  return i < 0 ? 0 : i;
};
const navnPaa = (p: Teknikstilling) => (p.negativ ? TK.men(tekst(TEKNIKNAVNE[p.teknik])) : tekst(TEKNIKNAVNE[p.teknik]));

/** Kortet på Spilplans forside: fremgang, felterne med stillingerne og knappen til den næste. */
export function TeknikKort({ saved, onAabn }: { saved: SpSaved; onAabn(index: number): void }) {
  const loest = saved.teknikker ?? [];
  const n = antalLoest(saved);
  const naeste = foersteUloeste(saved);
  const alle = n === STILLINGER.length;
  return (
    <section className="card sp-teknikker" aria-labelledby="sp-teknikker">
      <div className="with-info">
        <h2 id="sp-teknikker">{TK.titel()}</h2>
        <Info topic={TK.hjaelpTitel()}>
          <InfoList topics={TK.hjaelp()} />
        </Info>
      </div>
      <p>{TK.intro()}</p>
      <p className="sp-fed">{TK.loest(n, STILLINGER.length)}</p>
      <progress className="sp-fremgang" max={STILLINGER.length} value={n} aria-label={TK.loest(n, STILLINGER.length)} />
      <Felter
        antal={STILLINGER.length}
        navn={(i) => TK.stilling(i + 1)}
        loest={(i) => (loest.includes(STILLINGER[i].id) ? navnPaa(STILLINGER[i]) : undefined)}
        data={(i) => ({ 'data-stilling': STILLINGER[i].id })}
        onAabn={onAabn}
      />
      <button type="button" className="btn primary wide" onClick={() => onAabn(alle ? 0 : naeste)}>
        {alle ? TK.igen() : n === 0 ? TK.start() : TK.fortsaet(naeste + 1)}
      </button>
      <AabneListe loest={loest} onAabn={(i) => onAabn(STILLINGER.length + i)} />
    </section>
  );
}

function AabneListe({ loest, onAabn }: { loest: string[]; onAabn(i: number): void }) {
  const antal = SLUTSTILLINGER.length;
  const n = SLUTSTILLINGER.filter((p) => loest.includes(p.id)).length;
  const naeste = Math.max(0, SLUTSTILLINGER.findIndex((p) => !loest.includes(p.id)));
  return (
    <>
      <h3>{TK.aabneTitel()}</h3>
      <p>{TK.aabneIntro()}</p>
      <p className="sp-fed">{TK.loest(n, antal)}</p>
      <Felter
        antal={antal}
        navn={(i) => TK.aabneFelt(i + 1)}
        loest={(i) => (loest.includes(SLUTSTILLINGER[i].id) ? tekst(AABNE_NAVNE[SLUTSTILLINGER[i].teknik]) : undefined)}
        data={(i) => ({ 'data-aaben': SLUTSTILLINGER[i].id })}
        onAabn={onAabn}
      />
      <button type="button" className="btn wide" onClick={() => onAabn(naeste)}>
        {n === antal ? TK.aabneIgen() : n === 0 ? TK.aabneStart() : TK.aabneFortsaet(naeste + 1)}
      </button>
    </>
  );
}

interface Props {
  saved: SpSaved;
  update(next: SpSaved): void;
  /** Stillingen, skærmen åbner med (indeks i rækken). */
  start: number;
  onTilbage(): void;
  /** DDS; i testene en løser i Node, ellers arbejderen. */
  loeser?: Loeser;
}

type Fase = 'opgave' | 'facit' | 'spil';

function AlleHaender({ p }: { p: Teknikstilling }) {
  const s = useMemo(() => stillingen(p), [p]);
  return (
    <section className="card sp-bordkort sp-spilbord">
      <figure className="sp-bord" aria-label={tx('Bordet med alle fire hænder', 'The table with all four hands')}>
        <div className="sp-plads sp-nord">
          <span className="sp-navn">{spillerNavn('N')}</span>
          <HaandTekst kort={s.haender.N} />
        </div>
        <div className="sp-plads sp-vest">
          <span className="sp-navn">{spillerNavn('W')}</span>
          <HaandTekst kort={s.haender.W} />
        </div>
        <div className="sp-kompas" aria-hidden="true">
          <span className="sp-k-n">N</span>
          <span className="sp-k-v">{tx('V', 'W')}</span>
          <span className="sp-k-oe">{tx('Ø', 'E')}</span>
          <span className="sp-k-s">S</span>
        </div>
        <div className="sp-plads sp-oest">
          <span className="sp-navn">{spillerNavn('E')}</span>
          <HaandTekst kort={s.haender.E} />
        </div>
        <div className="sp-plads sp-syd">
          <HaandTekst kort={s.haender.S} />
          <span className="sp-navn">{spillerNavn('S')}</span>
        </div>
      </figure>
    </section>
  );
}

/** Svarmulighederne: ét kort pr. knap under spørgsmålet (mock-up'en), så Syds hånd står på bordet som de andres. */
function Svarkort({ p, valgt, onVaelg }: { p: Teknikstilling; valgt: Kort | null; onVaelg(k: Kort): void }) {
  const kort = useMemo(() => {
    const lov = lovlige(stillingen(p));
    return [...lov].sort((a, b) => 'SHDC'.indexOf(a[0]) - 'SHDC'.indexOf(b[0]) || RANG.indexOf(b[1]) - RANG.indexOf(a[1]));
  }, [p]);
  return (
    <div className="sp-svarkort" role="group" aria-label={TK.sydsKort()}>
      {kort.map((k) => (
        <button key={k} type="button" className={valgt === k ? 'sp-spilkort sp-valgt' : 'sp-spilkort'} aria-pressed={valgt === k} aria-label={kortNavn(k)} onClick={() => onVaelg(k)}>
          <SuitText text={kortNavn(k)} />
        </button>
      ))}
    </div>
  );
}

/** Skærmen: opgaven, facit og spillet færdigt for den stilling, brugeren står på. */
export function Teknikker({ saved, update, start, onTilbage, loeser }: Props) {
  const [koe] = useState(() => lavKoe(loeser ?? ddsSolveBoard));
  useEffect(() => () => koe.afbryd(), [koe]);
  const [indeks, setIndeks] = useState(Math.min(Math.max(start, 0), STILLINGER.length + SLUTSTILLINGER.length - 1));
  const [fase, setFase] = useState<Fase>('opgave');
  const [valgt, setValgt] = useState<Kort | null>(null);
  const [res, setRes] = useState<{ facit: Facit; dom: Dom; xp: number } | null>(null);
  const [fejl, setFejl] = useState(false);
  const [venter, setVenter] = useState(false);
  const aaben = indeks >= STILLINGER.length ? SLUTSTILLINGER[indeks - STILLINGER.length] : null;
  const p = STILLINGER[Math.min(indeks, STILLINGER.length - 1)];
  const loest = saved.teknikker ?? [];

  function gaaTil(i: number) {
    setIndeks(i);
    setFase('opgave');
    setValgt(null);
    setRes(null);
    setFejl(false);
    window.scrollTo?.(0, 0);
  }

  async function svar() {
    if (!valgt || venter) return;
    setVenter(true);
    setFejl(false);
    try {
      const f = await facit(p, koe.hoej);
      const d = dom(p, valgt, f);
      // XP kun første gang en stilling løses; intet andet gemmes.
      const xp = d.rigtigt && !loest.includes(p.id) ? d.xp : 0;
      if (d.rigtigt && !loest.includes(p.id)) update({ ...saved, xp: addXp(saved.xp, xp), teknikker: [...loest, p.id] });
      setRes({ facit: f, dom: d, xp });
      setFase('facit');
    } catch {
      setFejl(true);
    } finally {
      setVenter(false);
    }
  }

  const noegle = res?.facit.kort.filter((k) => k.noegle).map((k) => kortNavn(k.kort)).join(', ') ?? '';
  const sidste = indeks === STILLINGER.length - 1;

  return (
    <>
      <header className="screen-head">
        <h1>{TK.titel()}</h1>
        <Info topic={TK.hjaelpTitel()}>
          <InfoList topics={TK.hjaelp()} />
        </Info>
      </header>
      {aaben ? (
        <AabenSpil
          key={aaben.id}
          p={aaben}
          nr={indeks - STILLINGER.length + 1}
          saved={saved}
          update={update}
          koe={koe}
          onNaeste={() => (indeks === STILLINGER.length + SLUTSTILLINGER.length - 1 ? onTilbage() : gaaTil(indeks + 1))}
          sidste={indeks === STILLINGER.length + SLUTSTILLINGER.length - 1}
        />
      ) : fase === 'spil' ? (
        <Faerdigspil key={p.id} p={p} koe={koe} onTilbage={() => setFase('facit')} onNaeste={() => (sidste ? onTilbage() : gaaTil(indeks + 1))} sidste={sidste} />
      ) : (
        <div className="cols">
          <div className="wide-left">
            <BoardColumn>
              <AlleHaender p={p} />
            </BoardColumn>
          </div>
          <div className="wide-right">
            <section className="card sp-sektion" aria-live="polite">
              <span className="eyebrow">{TK.stillingAf(indeks + 1, STILLINGER.length)}</span>
              {fase === 'opgave' || !res ? (
                <>
                  <h2 className="sp-spm">{TK.sydInde()}</h2>
                  <p>
                    <SuitText text={TK.krav(p)} />
                  </p>
                  <p className="sp-fed">{TK.spoergsmaal()}</p>
                  <Svarkort p={p} valgt={valgt} onVaelg={setValgt} />
                  {fejl && <p role="alert">{TK.fejl()}</p>}
                  {venter && <p className="sp-note" role="status">{TK.henter()}</p>}
                  <button type="button" className="btn primary wide" disabled={!valgt || venter} onClick={svar}>
                    {TK.svar()}
                  </button>
                </>
              ) : (
                <>
                  <h2 className="sp-spm" data-rigtigt={res.dom.rigtigt}>
                    {res.dom.rigtigt ? TK.rigtigt(res.xp) : TK.forkert(res.dom.kostede)}
                  </h2>
                  <p>
                    <span className="sp-pille">{tekst(TEKNIKNAVNE[p.teknik])}</span> {p.negativ && <span className="sp-note">{TK.negativ()}</span>}
                  </p>
                  {!res.dom.rigtigt && (
                    <p>
                      <SuitText text={TK.noegle(noegle)} />
                    </p>
                  )}
                  <h3>{TK.kortTabel()}</h3>
                  <ul className="sp-kortstik">
                    {res.facit.kort.map((k) => (
                      <li key={k.kort} data-noegle={k.noegle} data-valgt={k.kort === valgt}>
                        <SuitText text={kortNavn(k.kort)} /> {TK.stik(k.stik)}
                      </li>
                    ))}
                  </ul>
                  {p.forklaring.map((t, i) => (
                    <p key={i}>
                      <SuitText text={tekst(t)} />
                    </p>
                  ))}
                  <p className="sp-note">{TK.forbehold()}</p>
                  <div className="sp-handlinger">
                    {!res.dom.rigtigt && (
                      <button type="button" className="btn primary" onClick={() => (setFase('opgave'), setValgt(null), setRes(null))}>
                        {TK.proevIgen()}
                      </button>
                    )}
                    <button type="button" className={res.dom.rigtigt ? 'btn primary' : 'btn'} onClick={() => (sidste ? onTilbage() : gaaTil(indeks + 1))}>
                      {sidste ? TK.tilListen() : TK.naeste()}
                    </button>
                    <button type="button" className="btn" onClick={() => setFase('spil')}>
                      {TK.spilFaerdig()}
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
          {TK.tilbage()}
        </button>
      </div>
    </>
  );
}

const RAEKKE: readonly Spiller[] = ['N', 'E', 'S', 'W'];

/** Stillingen spilt til ende: brugeren spiller Nord og Syd, modspillet (DDS-bedste, seedet) spiller Vest og Øst. */
function Faerdigspil({ p, koe, onTilbage, onNaeste, sidste }: { p: Teknikstilling; koe: Koe; onTilbage(): void; onNaeste(): void; sidste: boolean }) {
  const [kors, setKors] = useState(0);
  const start = useMemo(() => stillingen(p), [p]);
  const seed = Number(p.id.slice(1)) * 7919;
  const modspil = (s: Stilling) => modspilsKort(s, koe.hoej, mulberry32((seed + s.historik.length * 31) >>> 0));
  return (
    <Koersel
      key={kors}
      start={start}
      kraev={p.kraev}
      koe={koe}
      modspil={modspil}
      titel={TK.spilTitel()}
      knapper={(faerdig) => (
        <>
          {faerdig && (
            <button type="button" className="btn primary" onClick={onNaeste}>
              {sidste ? TK.tilListen() : TK.naeste()}
            </button>
          )}
          {faerdig && (
            <button type="button" className="btn" onClick={() => setKors((k) => k + 1)}>
              {TK.spilIgen()}
            </button>
          )}
          <button type="button" className="btn" onClick={onTilbage}>
            {TK.tilbageFacit()}
          </button>
        </>
      )}
      onFejlIgen={() => setKors((k) => k + 1)}
    />
  );
}

/** Åbne kort: ét forsøg ad gangen; ved det andet kort, der koster, stopper forsøget ved vendepunktet. */
function AabenSpil({ p, nr, saved, update, koe, onNaeste, sidste }: { p: Slutstilling; nr: number; saved: SpSaved; update(next: SpSaved): void; koe: Koe; onNaeste(): void; sidste: boolean }) {
  const [kors, setKors] = useState(0);
  return <AabentForsoeg key={kors} p={p} nr={nr} saved={saved} update={update} koe={koe} onIgen={() => setKors((k) => k + 1)} onNaeste={onNaeste} sidste={sidste} />;
}

function AabentForsoeg({ p, nr, saved, update, koe, onIgen, onNaeste, sidste }: { p: Slutstilling; nr: number; saved: SpSaved; update(next: SpSaved): void; koe: Koe; onIgen(): void; onNaeste(): void; sidste: boolean }) {
  const start = useMemo(() => slutstilling(p), [p]);
  const loest = saved.teknikker ?? [];
  // Første forsøg: stillingen er hverken løst eller påbegyndt før.
  const [foerste] = useState(() => !loest.includes(p.id) && !(saved.forsoegt ?? []).includes(p.id));
  const [xp, setXp] = useState<number | null>(null);
  const begyndt = () => {
    if (!(saved.forsoegt ?? []).includes(p.id)) update({ ...saved, forsoegt: [...(saved.forsoegt ?? []), p.id] });
  };
  const slut = (dyre: number) => {
    if (dyre > 0) return;
    const faar = foerste ? XP_RIGTIGT : 0;
    setXp(faar);
    if (!loest.includes(p.id)) update({ ...saved, xp: addXp(saved.xp, faar), teknikker: [...loest, p.id] });
  };
  const forklaring = (
    <>
      <p>
        <span className="sp-pille">{tekst(AABNE_NAVNE[p.teknik])}</span>
      </p>
      {p.forklaring.map((t, i) => (
        <p key={i}>
          <SuitText text={tekst(t)} />
        </p>
      ))}
    </>
  );
  return (
    <Koersel
      start={start}
      kraev={p.kraev}
      koe={koe}
      modspil={(s) => fastModspil(s, koe.hoej)}
      titel={TK.aabneAf(nr, SLUTSTILLINGER.length)}
      streng
      onFoersteKort={begyndt}
      onSlut={slut}
      efter={(dyre, stoppet) => (
        <>
          {stoppet ? null : dyre > 0 ? <p>{TK.ikkeLoest()}</p> : xp !== null && <p className="sp-fed">{TK.loestNu(xp)}</p>}
          {!stoppet && dyre === 0 && !foerste && <p className="sp-note">{TK.kunFoerste()}</p>}
          {!stoppet && forklaring}
        </>
      )}
      knapper={(faerdig, dyre, stoppet) => (
        <>
          {(stoppet || (faerdig && dyre > 0)) && (
            <button type="button" className="btn primary" onClick={onIgen}>
              {TK.proevIgen()}
            </button>
          )}
          {(faerdig || stoppet) && (
            <button type="button" className={faerdig && dyre === 0 ? 'btn primary' : 'btn'} onClick={onNaeste}>
              {sidste ? TK.tilListen() : TK.naeste()}
            </button>
          )}
        </>
      )}
      onFejlIgen={onIgen}
    />
  );
}

type Koe = ReturnType<typeof lavKoe>;

interface KoerselProps {
  start: Stilling;
  kraev: number;
  koe: Koe;
  modspil(s: Stilling): Promise<Kort>;
  titel: string;
  /** Det andet kort, der koster, stopper forsøget. */
  streng?: boolean;
  onFoersteKort?(): void;
  onSlut?(dyre: number): void;
  efter?(dyre: number, stoppet: boolean): ReactNode;
  knapper(faerdig: boolean, dyre: number, stoppet: boolean): ReactNode;
  onFejlIgen(): void;
}

interface Dommen extends Vurdering {
  kort: Kort;
  foer: Stilling;
}

function Koersel({ start, kraev, koe, modspil, titel, streng, onFoersteKort, onSlut, efter, knapper, onFejlIgen }: KoerselProps) {
  const [s, setS] = useState<Stilling>(start);
  const [fejl, setFejl] = useState(false);
  const [dom_, setDom] = useState<Dommen | null>(null);
  /** Kortet har kostet stik, og valget mellem Fortryd og Spil videre venter. */
  const [afventer, setAfventer] = useState(false);
  const [regner, setRegner] = useState(false);
  const [tabt, setTabt] = useState(false);
  const [dyre, setDyre] = useState(0);
  const [vende, setVende] = useState<{ stik: number; kort: Kort; bedste: Kort[] } | null>(null);
  const stoppet = !!streng && dyre >= 2;
  const faerdig = erFaerdig(s) && !afventer && !stoppet;
  const minTur = erFaerdig(s) || afventer || stoppet ? null : tur(s);
  const meldt = useRef(false);
  const lever = useRef(true);
  const fortryd = useRef<HTMLButtonElement>(null);
  const dommen = useRef<HTMLDivElement>(null);
  const overskrift = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    lever.current = true;
    return () => {
      lever.current = false;
    };
  }, []);

  useEffect(() => {
    if (!minTur || fejl || erNS(minTur)) return;
    let aktiv = true;
    modspil(s).then(
      (k) => aktiv && setS((nu) => (nu === s ? spilKort(s, k) : nu)),
      () => aktiv && setFejl(true),
    );
    return () => {
      aktiv = false;
    };
    // `modspil` er ren for en given stilling.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, minTur, fejl]);

  useEffect(() => {
    if (faerdig && !meldt.current) {
      meldt.current = true;
      onSlut?.(dyre);
    }
  });

  useEffect(() => {
    if (!afventer) return;
    fortryd.current?.focus({ preventScroll: true });
    dommen.current?.scrollIntoView?.({ block: 'nearest' });
  }, [afventer]);

  useEffect(() => {
    if (!stoppet) return;
    overskrift.current?.focus({ preventScroll: true });
    dommen.current?.scrollIntoView?.({ block: 'nearest' });
  }, [stoppet]);

  const lov = minTur && erNS(minTur) && !regner ? lovlige(s) : [];
  const antal = Math.max(...RAEKKE.map((x) => start.haender[x].length));
  const stikNr = Math.min(antal, Math.floor(s.historik.length / 4) + 1);
  const felt: Partial<Record<Spiller, Kort>> = {};
  s.stik.forEach((k, i) => (felt[RAEKKE[(RAEKKE.indexOf(s.udspiller) + i) % 4]] = k));
  const sidsteStik = s.stik.length === 0 && s.historik.length > 0 ? s.historik.slice(-4) : [];

  async function vaelg(k: Kort) {
    if (!minTur || !erNS(minTur) || regner) return;
    setRegner(true);
    setFejl(false);
    try {
      const v = await vurder(s, k, koe.hoej);
      if (!lever.current) return;
      if (s.historik.length === 0) onFoersteKort?.();
      setDom({ ...v, kort: k, foer: s });
      setS(spilKort(s, k));
      if (v.koster > 0) {
        setDyre((d) => d + 1);
        // Stopper forsøget, er vendepunktet det første kort, der er blevet liggende; ellers det, der stopper.
        if (streng && dyre >= 1) setVende((f) => f ?? { stik: Math.floor(s.historik.length / 4) + 1, kort: k, bedste: v.bedste });
        else setAfventer(true);
      }
    } catch {
      if (lever.current) setFejl(true);
    } finally {
      if (lever.current) setRegner(false);
    }
  }

  function goerOm() {
    if (!dom_) return;
    setS(dom_.foer);
    setDom(null);
    setAfventer(false);
    overskrift.current?.focus({ preventScroll: true });
  }

  function videre() {
    if (dom_ && dom_.koster > 0) setVende((f) => f ?? { stik: Math.floor(dom_.foer.historik.length / 4) + 1, kort: dom_.kort, bedste: dom_.bedste });
    if (dom_ && dom_.muligt < kraev) setTabt(true);
    setAfventer(false);
    overskrift.current?.focus({ preventScroll: true });
  }

  return (
    <div className="cols">
      <div className="wide-left">
        <BoardColumn>
          <section className="card sp-bordkort sp-spilbord">
            <figure className="sp-bord" aria-label={tx('Spillet', 'The play')}>
              <div className="sp-plads sp-nord">
                <span className="sp-navn">{spillerNavn('N')}</span>
                <SpilHaand kort={s.haender.N} aktiv={minTur === 'N'} lov={lov} onVaelg={vaelg} />
              </div>
              <div className="sp-plads sp-vest">
                <span className="sp-navn">{spillerNavn('W')}</span>
                <HaandTekst kort={s.haender.W} />
              </div>
              <div className="sp-kompas sp-felt" role="group" aria-label={tx('Stikket', 'The trick')}>
                <span className="sp-k-n">{felt.N ? <FeltKort kort={kortNavn(felt.N)} /> : 'N'}</span>
                <span className="sp-k-v">{felt.W ? <FeltKort kort={kortNavn(felt.W)} /> : tx('V', 'W')}</span>
                <span className="sp-k-oe">{felt.E ? <FeltKort kort={kortNavn(felt.E)} /> : tx('Ø', 'E')}</span>
                <span className="sp-k-s">{felt.S ? <FeltKort kort={kortNavn(felt.S)} /> : tx('S', 'S')}</span>
              </div>
              <div className="sp-plads sp-oest">
                <span className="sp-navn">{spillerNavn('E')}</span>
                <HaandTekst kort={s.haender.E} />
              </div>
              <div className="sp-plads sp-syd">
                <SpilHaand kort={s.haender.S} aktiv={minTur === 'S'} lov={lov} onVaelg={vaelg} />
                <span className="sp-navn">{spillerNavn('S')}</span>
              </div>
            </figure>
            {sidsteStik.length > 0 && (
              <p className="sp-note">
                <SuitText text={TK.spilSidste(sidsteStik.map((x) => `${spillerNavn(x.spiller)} ${kortNavn(x.kort)}`).join(', '))} />
              </p>
            )}
            {/* Dommen står lige under bordet, så den kan ses på en telefon uden at rulle. */}
            <div className="sp-dommen" role="status" ref={dommen}>
              {regner && <p className="sp-note">{TK.henter()}</p>}
              {!regner && dom_ && !faerdig && (
                <p className="sp-fed" data-koster={dom_.koster}>
                  <SuitText text={dom_.koster > 0 ? TK.koster(kortNavn(dom_.kort), dom_.koster) : TK.holder(kortNavn(dom_.kort))} />
                </p>
              )}
              {afventer && (
                <div className="sp-handlinger">
                  <button type="button" className="btn primary" ref={fortryd} onClick={goerOm}>
                    {TK.fortryd()}
                  </button>
                  <button type="button" className="btn" onClick={videre}>
                    {TK.spilVidere()}
                  </button>
                </div>
              )}
            </div>
          </section>
        </BoardColumn>
      </div>
      <div className="wide-right">
        <section className="card sp-sektion" aria-live="polite">
          <span className="eyebrow">{titel}</span>
          <p>
            <SuitText text={TK.krav({ pbn: '', trumf: start.trumf, kraev }, antal)} />
          </p>
          <h2 className="sp-spm" tabIndex={-1} ref={overskrift}>
            {faerdig ? TK.spilResultat(s.ns, kraev, antal) : stoppet ? TK.ikkeLoest() : afventer ? TK.spilStik(s.ns, kraev, stikNr) : minTur && erNS(minTur) ? TK.spilDinTur(minTur) : TK.spilModspil()}
          </h2>
          {!faerdig && !stoppet && !afventer && <p className="sp-note">{TK.spilStik(s.ns, kraev, stikNr)}</p>}
          {tabt && !faerdig && !stoppet && <p>{TK.tabt(kraev)}</p>}
          {stoppet && vende && (
            <p>
              <SuitText text={TK.vendepunkt(vende.stik, kortNavn(vende.kort), vende.bedste.map(kortNavn).join(', '))} />
            </p>
          )}
          {(faerdig || stoppet) && efter?.(dyre, stoppet)}
          {fejl && <p role="alert">{TK.spilFejl()}</p>}
          <div className="sp-handlinger">
            {fejl && (
              <button type="button" className="btn" onClick={onFejlIgen}>
                {TK.spilIgen()}
              </button>
            )}
            {!afventer && knapper(faerdig, dyre, stoppet)}
          </div>
        </section>
      </div>
    </div>
  );
}
