import { useState, type FormEvent } from 'react';
import { FireHaender } from '../../ui/FireHaender';
import { addXp } from '../../../engine/xp';
import { getLang, tx } from '../../../i18n';
import { BoardColumn } from '../../../ui/BoardColumn';
import { FarveTegn } from '../../../ui/FarveTegn';
import { FeltKort } from '../../../ui/FeltKort';
import { Info, InfoList } from '../../../ui/Info';
import { SuitText } from '../../../ui/SuitText';
import type { Spiller } from '../../dds/dds';
import { kortTekst } from '../../spil/tekster';
import type { SpSaved } from '../../storage';
import { Felter } from '../../ui/Felter';
import { HaandTekst } from '../../ui/Spil';
import {
  FARVER,
  SPIL,
  XP_LOEST,
  chance,
  kanRegnes,
  knibStraks,
  kortAf,
  kravIgen,
  mangler,
  rest,
  rigtigt,
  spoergFarver,
  stikket,
  vestLaengde,
  type Farve,
  type Metode,
  type TaelSpil,
} from '../optaelling';

const RAEKKE: readonly Spiller[] = ['N', 'E', 'S', 'W'];
const TEGN: Record<Farve, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };
const kortNavn = (k: string) => kortTekst(k, getLang() !== 'en');

const navn = (p: Spiller) => ({ N: tx('Nord', 'North'), E: tx('Øst', 'East'), S: tx('Syd', 'South'), W: tx('Vest', 'West') })[p];
const farveNavn = (f: Farve) => ({ S: tx('spar', 'spades'), H: tx('hjerter', 'hearts'), D: tx('ruder', 'diamonds'), C: tx('klør', 'clubs') })[f];

/** "3♥", "3NT", "pas" eller "X". */
export function meldingTekst(m: string): string {
  if (m === 'P') return tx('pas', 'pass');
  if (m === 'X') return 'X';
  return m.endsWith('NT') ? m : `${m[0]}${TEGN[m[1] as Farve]}`;
}

export const OT = {
  titel: () => tx('Tæl modspillerne ud', 'Count out the defenders'),
  intro: () => tx('12 spil, der følges stik for stik. Til sidst tælles Vests kort, og farven med damen spilles rigtigt.', '12 deals to follow trick by trick. At the end, West’s cards are counted and the suit with the queen is played correctly.'),
  fremgang: (n: number) => tx(`${n} af ${SPIL.length} løst`, `${n} of ${SPIL.length} solved`),
  felt: (n: number) => tx(`Spil ${n}`, `Deal ${n}`),
  loestFelt: () => tx('løst', 'solved'),
  nr: (n: number) => tx(`Spil ${n} af ${SPIL.length}`, `Deal ${n} of ${SPIL.length}`),
  kontrakt: (k: string) => tx(`${k} af Syd`, `${k} by South`),
  meldinger: () => tx('Meldinger', 'Bidding'),
  bordet: () => tx('Spillet', 'The play'),
  stikket: () => tx('Stikket', 'The trick'),
  stikNr: (n: number) => tx(`Stik ${n}`, `Trick ${n}`),
  bordetNavn: () => tx('Nord · bordet', 'North · dummy'),
  syd: () => tx('Syd · dig', 'South · you'),
  naesteStik: () => tx('Næste stik', 'Next trick'),
  sidsteStik: () => tx('Sidste stik', 'Last trick'),
  fortsaet: () => tx('Fortsæt', 'Continue'),
  tjek: () => tx('Tjek svar', 'Check answer'),
  manglerSpm: () => tx('Hvor mange kort mangler I i hver farve?', 'How many cards are you missing in each suit?'),
  manglerDe: (t: string) => tx(`Modspillerne har ${t}.`, `The defenders hold ${t}.`),
  rigtigtSvar: () => tx('✓ Rigtigt.', '✓ Correct.'),
  forkertSvar: () => tx('✗ Ikke helt.', '✗ Not quite.'),
  pauseSpm: (f: Farve) => tx(`Hvor mange ${TEGN[f]} havde Vest?`, `How many ${TEGN[f]} did West have?`),
  kanIkke: () => tx('Kan ikke vides endnu', 'Cannot be known yet'),
  pauseVidste: (f: Farve, n: number) => tx(`Vest havde ${n} ${farveNavn(f)}.`, `West had ${n} ${farveNavn(f)}.`),
  pauseVidsteIkke: () => tx('Det kan ikke vides endnu: begge modspillere har hidtil bekendt.', 'It cannot be known yet: both defenders have followed suit so far.'),
  valgSpm: () => tx('Hvad spilles nu?', 'What is played now?'),
  knibStraks: () => tx('Knibning straks', 'Finesse now'),
  sidefarve: () => tx('Spil først en sidefarve', 'Play a side suit first'),
  valgNoteret: () => tx('Valget er noteret. Spillet fortsætter.', 'Your choice is recorded. The play continues.'),
  stop: () => tx('Spillet stopper her', 'The play stops here'),
  kraever: (kontrakt: string, n: number) => tx(`${kontrakt} kræver alle ${n} resterende stik.`, `${kontrakt} needs all ${n} remaining tricks.`),
  laengderSpm: (et: boolean, f: Farve) => (et ? tx(`Hvor mange ${TEGN[f]} havde Vest fra start?`, `How many ${TEGN[f]} did West start with?`) : tx('Hvor mange kort havde Vest fra start i hver farve?', 'How many cards did West start with in each suit?')),
  metodeSpm: (f: Farve) => tx(`Hvordan spilles ${TEGN[f]}?`, `How is ${TEGN[f]} played?`),
  metode: (m: Metode) => (m === 'vest' ? tx('Knibning mod Vest', 'Finesse West') : m === 'oest' ? tx('Knibning mod Øst', 'Finesse East') : tx('Top farven', 'Play for the drop')),
  udfyld: () => tx('Alle felter skal udfyldes, og der skal vælges en spillemåde.', 'Every field must be filled in, and a way to play the suit must be chosen.'),
  sum: (n: number) => tx(`Vest har 13 kort; tallene giver ${n}.`, `West has 13 cards; your numbers add up to ${n}.`),
  loest: () => tx('✓ Løst', '✓ Solved'),
  ikkeLoest: () => tx('✗ Ikke løst', '✗ Not solved'),
  xp: (n: number) => tx(`+${n} XP`, `+${n} XP`),
  laengderne: (ok: boolean) => (ok ? tx('Længderne: rigtige.', 'The lengths: correct.') : tx('Længderne: ikke rigtige.', 'The lengths: not correct.')),
  metoden: (ok: boolean) => (ok ? tx('Spillemåden: rigtig.', 'The play: correct.') : tx('Spillemåden: ikke rigtig.', 'The play: not correct.')),
  valget: (straks: boolean) =>
    straks
      ? tx('Valget undervejs: ikke rigtigt. Alle længder kunne allerede regnes, så flere sidefarvestik gav intet nyt.', 'The choice on the way: not correct. Every length could already be worked out, so more side-suit tricks added nothing.')
      : tx('Valget undervejs: ikke rigtigt. Med en knibning med det samme havde fordelingen ikke været kendt.', 'The choice on the way: not correct. Finessing at once, the distribution would not have been known.'),
  regnestykket: () => tx('Regnestykket', 'The arithmetic'),
  fraStart: (f: Farve) => tx(`${TEGN[f]}: kunne regnes fra start`, `${TEGN[f]}: known from the start`),
  efterStik: (f: Farve, k: number) => tx(`${TEGN[f]}: kunne regnes efter stik ${k}`, `${TEGN[f]}: known after trick ${k}`),
  vestOest: (v: number, o: number) => tx(`Vest ${v}, Øst ${o}`, `West ${v}, East ${o}`),
  altsaa: (dele: string, sum: number, n: number, f: Farve) =>
    tx(`Vest havde ${dele}. 13 − ${sum} = ${n} ${farveNavn(f)}.`, `West had ${dele}. 13 − ${sum} = ${n} ${farveNavn(f)}.`),
  chanceTekst: (p: TaelSpil) => {
    const c = chance(p);
    const dame = `${TEGN[p.krit]}${tx('D', 'Q')}`;
    if (p.svar === 'top') return tx(`Længderne er talt: de ${c.alle} kort sidder ${p.laengder[0]}-${p.laengder[1]}. Derfor falder ${dame} under esset og kongen.`, `The lengths have been counted: the ${c.alle} cards split ${p.laengder[0]}-${p.laengder[1]}. So the ${dame} drops under the ace and king.`);
    const hos = navn(p.svar === 'vest' ? 'W' : 'E');
    return tx(`${dame} sidder hos ${hos} i ${c.gode} ud af ${c.alle} tilfælde (${c.procent} %). Den anden vej holder kun i ${100 - c.procent} %.`, `${hos} holds the ${dame} in ${c.gode} of ${c.alle} cases (${c.procent}%). The other way works only ${100 - c.procent}% of the time.`);
  },
  hvordan: (p: TaelSpil) => {
    const f = TEGN[p.krit];
    if (p.svar === 'top') return tx(`Sådan spilles farven: ${f}E og ${f}K tages, og damen falder.`, `How to play the suit: cash the ${f}A and ${f}K, and the queen drops.`);
    if (p.svar === 'oest')
      return tx(`Sådan spilles farven: ${f}E tages først. Derefter spilles lille fra bordet, og 10'eren lægges fra hånden, medmindre damen kommer.`, `How to play the suit: the ${f}A is cashed first. Then a low card is led from dummy, and the ten is played from hand unless the queen appears.`);
    return tx(`Sådan spilles farven: ${f}K tages først. Derefter spilles lille fra hånden, og knægten lægges fra bordet, medmindre damen kommer.`, `How to play the suit: the ${f}K is cashed first. Then a low card is led from hand, and the jack is played from dummy unless the queen appears.`);
  },
  spaerrede: (f: Farve, krit: Farve) => tx(`Vest spærrede i ${TEGN[f]} og har alligevel flest ${TEGN[krit]}. Meldingen alene afgør derfor ikke, hvor damen sidder.`, `West pre-empted in ${TEGN[f]} and still has more ${TEGN[krit]}. The bidding alone does not decide where the queen is.`),
  alle: () => tx('Alle fire hænder', 'All four hands'),
  forloeb: () => tx('Stikkene', 'The tricks'),
  stikKol: () => tx('Stik', 'Trick'),
  udspil: () => tx('udspil', 'lead'),
  udspilFed: () => tx('Udspillet til hvert stik står med fed skrift på farvet bund.', 'The lead to each trick is in bold on a tinted background.'),
  igen: () => tx('Prøv igen', 'Try again'),
  naeste: () => tx('Næste spil', 'Next deal'),
  tilbage: () => tx('Tilbage til Spilplan', 'Back to Game plan'),
  hjaelp: () => [
    { id: 'spil', title: tx('Spillet', 'The play'), text: tx('Du er spilfører, og appen spiller kortene. Kun det aktuelle stik ligger på bordet, og det forrige kan ses igen.', 'You are declarer and the app plays the cards. Only the current trick is on the table, and the previous one can be seen again.') },
    { id: 'taelle', title: tx('Optællingen', 'Counting'), text: tx('Når en modspiller ikke bekender, kendes fordelingen i farven. Vest har 13 kort, så den sidste farve følger af de tre andre.', 'When a defender fails to follow, the split of that suit is known. West has 13 cards, so the last suit follows from the other three.') },
    { id: 'procent', title: tx('Procenten', 'The percentage'), text: tx('Den regnes af modspillernes længder fra start. Modspillets kort antages ikke at røbe noget om damen.', 'It is worked out from the defenders’ starting lengths. The defenders’ cards are assumed to reveal nothing about the queen.') },
  ],
};

/** Kortet på Spilplans forside: fremgang og felterne med spillene. */
export function OptaellingKort({ saved, onAabn }: { saved: SpSaved; onAabn(index: number): void }) {
  const loest = saved.optaelling ?? [];
  const n = SPIL.filter((p) => loest.includes(p.id)).length;
  return (
    <section className="card sp-optaelling" aria-labelledby="sp-optaelling">
      <div className="with-info">
        <h2 id="sp-optaelling">{OT.titel()}</h2>
        <Info topic={OT.titel()}>
          <InfoList topics={OT.hjaelp()} />
        </Info>
      </div>
      <p>{OT.intro()}</p>
      <p className="sp-fed">{OT.fremgang(n)}</p>
      <progress className="sp-fremgang" max={SPIL.length} value={n} aria-label={OT.fremgang(n)} />
      <Felter
        faa
        antal={SPIL.length}
        navn={(i) => OT.felt(i + 1)}
        loest={(i) => (loest.includes(SPIL[i].id) ? OT.loestFelt() : undefined)}
        data={(i) => ({ 'data-optaelling': SPIL[i].id })}
        onAabn={onAabn}
      />
    </section>
  );
}

interface Props {
  saved: SpSaved;
  update(next: SpSaved): void;
  /** Spillet, skærmen åbner med (indeks i rækken). */
  start: number;
  onTilbage(): void;
}

export function Optaelling({ saved, update, start, onTilbage }: Props) {
  const [indeks, setIndeks] = useState(Math.min(Math.max(start, 0), SPIL.length - 1));
  const [koersel, setKoersel] = useState(0);
  const p = SPIL[indeks];

  function loest() {
    const foer = saved.optaelling ?? [];
    if (foer.includes(p.id)) return false;
    update({ ...saved, xp: addXp(saved.xp, XP_LOEST), optaelling: [...foer, p.id] });
    return true;
  }

  return (
    <>
      <header className="screen-head">
        <h1>{OT.titel()}</h1>
        <Info topic={OT.titel()}>
          <InfoList topics={OT.hjaelp()} />
        </Info>
      </header>
      <Koersel
        key={`${p.id}-${koersel}`}
        p={p}
        nr={indeks + 1}
        onLoest={loest}
        onIgen={() => setKoersel((k) => k + 1)}
        onNaeste={() => {
          if (indeks === SPIL.length - 1) return onTilbage();
          setIndeks(indeks + 1);
          window.scrollTo?.(0, 0);
        }}
      />
      <div className="sp-indstillinger">
        <button type="button" className="btn wide" onClick={onTilbage}>
          {OT.tilbage()}
        </button>
      </div>
    </>
  );
}

/** Spørgsmålet, der står åbent efter det viste stik. */
type Spm = 'mangler' | 'pause' | 'valg' | null;

interface Facit {
  laengder: boolean;
  metode: boolean;
  xp: boolean;
}

function Koersel({ p, nr, onLoest, onIgen, onNaeste }: { p: TaelSpil; nr: number; onLoest(): boolean; onIgen(): void; onNaeste(): void }) {
  const [vist, setVist] = useState(1);
  const [besvaret, setBesvaret] = useState<readonly string[]>([]);
  const [sidste, setSidste] = useState(false);
  const [valgForkert, setValgForkert] = useState(false);
  const [facit, setFacit] = useState<Facit | null>(null);

  const pause = p.pauser?.find((x) => x.efter === vist && !besvaret.includes(`pause-${x.efter}`));
  const spm: Spm =
    p.niveau === 1 && vist === 1 && !besvaret.includes('mangler') ? 'mangler' : pause ? 'pause' : p.valg && p.valg.efter === vist && !besvaret.includes('valg') ? 'valg' : null;
  const stop = vist === p.stik.length && !spm;
  const luk = (noegle: string) => setBesvaret((b) => [...b, noegle]);

  function faerdig(svar: Partial<Record<Farve, number>>, metode: Metode) {
    const r = rigtigt(p, svar, metode);
    const xp = r.laengder && r.metode && !valgForkert ? onLoest() : false;
    setFacit({ ...r, xp });
  }

  return (
    <div className="cols">
      <div className="wide-left">
        <BoardColumn>
          {/* Ved "Hvor mange mangler I?" ligger de fulde hænder, før første stik er vist. */}
          <Bord p={p} vist={spm === 'mangler' ? 0 : vist} sidste={sidste} onSidste={() => setSidste((s) => !s)} />
        </BoardColumn>
      </div>
      <div className="wide-right">
        <section className="card sp-sektion" aria-live="polite">
          <span className="eyebrow">{OT.nr(nr)}</span>
          {facit ? (
            <FacitDel p={p} facit={facit} valgForkert={valgForkert} />
          ) : spm === 'mangler' ? (
            <Mangler p={p} onVidere={() => luk('mangler')} />
          ) : spm === 'pause' ? (
            <Pause p={p} farve={pause!.farve} efter={pause!.efter} onVidere={() => luk(`pause-${pause!.efter}`)} />
          ) : spm === 'valg' ? (
            <>
              <h2 className="sp-spm">{OT.valgSpm()}</h2>
              <div className="sp-trumfsvar">
                {[true, false].map((straks) => (
                  <button
                    key={String(straks)}
                    type="button"
                    className="btn"
                    onClick={() => {
                      if (straks !== knibStraks(p)) setValgForkert(true);
                      luk('valg');
                    }}
                  >
                    {straks ? OT.knibStraks() : OT.sidefarve()}
                  </button>
                ))}
              </div>
            </>
          ) : stop ? (
            <Stop p={p} onSvar={faerdig} />
          ) : (
            <>
              <h2 className="sp-spm">{OT.stikNr(vist)}</h2>
              {besvaret.includes('valg') && vist === p.valg?.efter && <p className="sp-note">{OT.valgNoteret()}</p>}
              <div className="sp-handlinger">
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => {
                    setSidste(false);
                    setVist((v) => v + 1);
                  }}
                >
                  {OT.naesteStik()}
                </button>
              </div>
            </>
          )}
          {facit && (
            <div className="sp-handlinger">
              <button type="button" className="btn primary" onClick={onNaeste}>
                {nr === SPIL.length ? OT.tilbage() : OT.naeste()}
              </button>
              <button type="button" className="btn" onClick={onIgen}>
                {OT.igen()}
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Bord({ p, vist, sidste, onSidste }: { p: TaelSpil; vist: number; sidste: boolean; onSidste(): void }) {
  const felt: Partial<Record<Spiller, string>> = {};
  if (vist > 0) for (const s of stikket(p, vist)) felt[s.spiller] = s.kort;
  return (
    <section className="card sp-bordkort sp-spilbord">
      <span className="eyebrow">
        <SuitText text={OT.kontrakt(meldingTekst(p.kontrakt))} />
      </span>
      <Meldinger p={p} />
      <figure className="sp-bord" aria-label={OT.bordet()}>
        <div className="sp-plads sp-nord">
          <span className="sp-navn">{OT.bordetNavn()}</span>
          <HaandTekst kort={rest(p, 'N', vist)} />
        </div>
        <div className="sp-plads sp-vest">
          <span className="sp-navn">{navn('W')}</span>
        </div>
        <div className="sp-kompas sp-felt" role="group" aria-label={OT.stikket()}>
          <span className="sp-k-n">{felt.N ? <FeltKort kort={kortNavn(felt.N)} /> : 'N'}</span>
          <span className="sp-k-v">{felt.W ? <FeltKort kort={kortNavn(felt.W)} /> : tx('V', 'W')}</span>
          <span className="sp-k-oe">{felt.E ? <FeltKort kort={kortNavn(felt.E)} /> : tx('Ø', 'E')}</span>
          <span className="sp-k-s">{felt.S ? <FeltKort kort={kortNavn(felt.S)} /> : 'S'}</span>
        </div>
        <div className="sp-plads sp-oest">
          <span className="sp-navn">{navn('E')}</span>
        </div>
        <div className="sp-plads sp-syd">
          <HaandTekst kort={rest(p, 'S', vist)} />
          <span className="sp-navn">{OT.syd()}</span>
        </div>
      </figure>
      {vist > 1 && (
        <>
          <button type="button" className="btn" aria-expanded={sidste} onClick={onSidste}>
            {OT.sidsteStik()}
          </button>
          {sidste && (
            <p className="sp-note">
              <SuitText text={stikTekst(p, vist - 1)} />
            </p>
          )}
        </>
      )}
    </section>
  );
}

const stikTekst = (p: TaelSpil, nr: number) =>
  stikket(p, nr)
    .map((s) => `${navn(s.spiller)} ${kortNavn(s.kort)}`)
    .join(', ');

function Meldinger({ p }: { p: TaelSpil }) {
  const orden: Spiller[] = ['W', 'N', 'E', 'S'];
  const celler = [...Array<string>(orden.indexOf(p.giver)).fill(''), ...p.meldinger.map(meldingTekst)];
  const raekker = Array.from({ length: Math.ceil(celler.length / 4) }, (_, i) => celler.slice(i * 4, i * 4 + 4));
  return (
    <table className="sp-meldinger">
      <caption>{OT.meldinger()}</caption>
      <thead>
        <tr>
          {orden.map((s) => (
            <th key={s} scope="col">
              {navn(s)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {raekker.map((r, i) => (
          <tr key={i}>
            {orden.map((s, j) => (
              <td key={s}>
                <SuitText text={r[j] ?? ''} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Talfelt til et antal kort, udfyldt i hånden. */
function TalFelt({ farve, vaerdi, alene, onChange }: { farve: Farve; vaerdi: string; alene?: boolean; onChange(v: string): void }) {
  return (
    <label className="sp-talsvar">
      {/* Står feltet alene, siger spørgsmålet allerede farven. */}
      {!alene && (
        <span>
          <FarveTegn tegn={TEGN[farve]} />
        </span>
      )}
      <input type="number" inputMode="numeric" min={0} max={13} value={vaerdi} aria-label={farveNavn(farve)} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

const tal = (v: string | undefined) => (v === undefined || v.trim() === '' ? NaN : Number(v));

function Mangler({ p, onVidere }: { p: TaelSpil; onVidere(): void }) {
  const [v, setV] = useState<Partial<Record<Farve, string>>>({});
  const [ok, setOk] = useState<boolean | null>(null);
  const fuld = FARVER.every((f) => !Number.isNaN(tal(v[f])));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (fuld) setOk(FARVER.every((f) => tal(v[f]) === mangler(p, f)));
      }}
    >
      <h2 className="sp-spm">{OT.manglerSpm()}</h2>
      <div className="sp-talsvarene">
        {FARVER.map((f) => (
          <TalFelt key={f} farve={f} vaerdi={v[f] ?? ''} onChange={(x) => setV((o) => ({ ...o, [f]: x }))} />
        ))}
      </div>
      {ok !== null && (
        <p data-rigtigt={ok}>
          {ok ? OT.rigtigtSvar() : OT.forkertSvar()} <SuitText text={OT.manglerDe(FARVER.map((f) => `${mangler(p, f)} ${TEGN[f]}`).join(', '))} />
        </p>
      )}
      <div className="sp-handlinger">
        {ok === null ? (
          <button type="submit" className="btn primary" disabled={!fuld}>
            {OT.tjek()}
          </button>
        ) : (
          <button type="button" className="btn primary" onClick={onVidere}>
            {OT.fortsaet()}
          </button>
        )}
      </div>
    </form>
  );
}

function Pause({ p, farve, efter, onVidere }: { p: TaelSpil; farve: Farve; efter: number; onVidere(): void }) {
  const [v, setV] = useState('');
  const [svar, setSvar] = useState<number | 'ukendt' | null>(null);
  const rigtige = kanRegnes(p, farve, efter) ? vestLaengde(p, farve) : 'ukendt';
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!Number.isNaN(tal(v))) setSvar(tal(v));
      }}
    >
      <h2 className="sp-spm">
        <SuitText text={OT.pauseSpm(farve)} />
      </h2>
      <div className="sp-talsvarene">
        <TalFelt alene farve={farve} vaerdi={v} onChange={setV} />
      </div>
      {svar !== null && (
        <p data-rigtigt={svar === rigtige}>
          {svar === rigtige ? OT.rigtigtSvar() : OT.forkertSvar()} {rigtige === 'ukendt' ? OT.pauseVidsteIkke() : OT.pauseVidste(farve, rigtige)}
        </p>
      )}
      <div className="sp-handlinger">
        {svar === null ? (
          <>
            <button type="submit" className="btn primary" disabled={Number.isNaN(tal(v))}>
              {OT.tjek()}
            </button>
            <button type="button" className="btn" onClick={() => setSvar('ukendt')}>
              {OT.kanIkke()}
            </button>
          </>
        ) : (
          <button type="button" className="btn primary" onClick={onVidere}>
            {OT.fortsaet()}
          </button>
        )}
      </div>
    </form>
  );
}

/** Siges kun, når kontrakten ikke tåler et tabt stik mere. */
function Kraever({ p }: { p: TaelSpil }) {
  const n = 13 - p.stik.length;
  if (kravIgen(p) !== n) return null;
  return (
    <p>
      <SuitText text={OT.kraever(meldingTekst(p.kontrakt), n)} />
    </p>
  );
}

function Stop({ p, onSvar }: { p: TaelSpil; onSvar(svar: Partial<Record<Farve, number>>, metode: Metode): void }) {
  const farver = spoergFarver(p);
  const [v, setV] = useState<Partial<Record<Farve, string>>>({});
  const [metode, setMetode] = useState<Metode | null>(null);
  const [besked, setBesked] = useState('');

  function tjek(e: FormEvent) {
    e.preventDefault();
    const svar = Object.fromEntries(farver.map((f) => [f, tal(v[f])])) as Record<Farve, number>;
    if (farver.some((f) => Number.isNaN(svar[f])) || !metode) return setBesked(OT.udfyld());
    const sum = farver.reduce((n, f) => n + svar[f], 0);
    if (farver.length === 4 && sum !== 13) return setBesked(OT.sum(sum));
    onSvar(svar, metode);
  }

  return (
    <form onSubmit={tjek} noValidate>
      <h2 className="sp-spm">{OT.stop()}</h2>
      <Kraever p={p} />
      <p className="sp-fed">
        <SuitText text={OT.laengderSpm(farver.length === 1, p.krit)} />
      </p>
      <div className="sp-talsvarene">
        {farver.map((f) => (
          <TalFelt key={f} alene={farver.length === 1} farve={f} vaerdi={v[f] ?? ''} onChange={(x) => (setBesked(''), setV((o) => ({ ...o, [f]: x })))} />
        ))}
      </div>
      <p className="sp-fed">
        <SuitText text={OT.metodeSpm(p.krit)} />
      </p>
      <div className="sp-trumfsvar">
        {(['vest', 'oest', 'top'] as const).map((m) => (
          <button key={m} type="button" className="btn" data-metode={m} aria-pressed={metode === m} onClick={() => (setBesked(''), setMetode(m))}>
            {OT.metode(m)}
          </button>
        ))}
      </div>
      {besked && <p role="alert">{besked}</p>}
      <div className="sp-handlinger">
        <button type="submit" className="btn primary">
          {OT.tjek()}
        </button>
      </div>
    </form>
  );
}

function FacitDel({ p, facit, valgForkert }: { p: TaelSpil; facit: Facit; valgForkert: boolean }) {
  const loest = facit.laengder && facit.metode && !valgForkert;
  const andre = FARVER.filter((f) => f !== p.krit);
  const sum = andre.reduce((n, f) => n + vestLaengde(p, f), 0);
  const dele = andre.map((f) => `${vestLaengde(p, f)} ${TEGN[f]}`).join(', ');
  const spaerring = p.markant && p.svar === 'vest' ? (p.meldinger[0][1] as Farve) : null;
  return (
    <>
      <h2 className="sp-spm" data-rigtigt={loest}>
        {loest ? OT.loest() : OT.ikkeLoest()}
      </h2>
      {facit.xp && <p className="sp-note">{OT.xp(XP_LOEST)}</p>}
      <p>
        {OT.laengderne(facit.laengder)} {OT.metoden(facit.metode)}
      </p>
      <Kraever p={p} />
      {valgForkert && <p>{OT.valget(knibStraks(p))}</p>}
      <p>
        <SuitText text={OT.chanceTekst(p)} />
      </p>
      <p className="sp-fed">
        <SuitText text={OT.hvordan(p)} />
      </p>
      {spaerring && (
        <p>
          <SuitText text={OT.spaerrede(spaerring, p.krit)} />
        </p>
      )}
      <h3>{OT.regnestykket()}</h3>
      <ul className="sp-laengder">
        {FARVER.map((f) => (
          <li key={f}>
            <SuitText text={`${p.kendt[f] ? OT.efterStik(f, p.kendt[f]) : OT.fraStart(f)}: ${OT.vestOest(vestLaengde(p, f), mangler(p, f) - vestLaengde(p, f))}`} />
          </li>
        ))}
      </ul>
      <p className="sp-fed">
        <SuitText text={OT.altsaa(dele, sum, vestLaengde(p, p.krit), p.krit)} />
      </p>
      <h3>{OT.alle()}</h3>
      <FireHaender haender={Object.fromEntries(RAEKKE.map((h) => [h, kortAf(p.haender[h])])) as Record<Spiller, string[]>} navn={navn} />
      <h3>{OT.forloeb()}</h3>
      <Stiktabel p={p} />
    </>
  );
}

/** Stikkene i kolonner som meldeskemaet; udspillet står fremhævet. */
function Stiktabel({ p }: { p: TaelSpil }) {
  const orden: Spiller[] = ['W', 'N', 'E', 'S'];
  return (
    <table className="sp-meldinger sp-stiktabel">
      <caption>{OT.udspilFed()}</caption>
      <thead>
        <tr>
          <th scope="col">{OT.stikKol()}</th>
          {orden.map((s) => (
            <th key={s} scope="col">
              {navn(s)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {p.stik.map((_, i) => {
          const lagt = stikket(p, i + 1);
          return (
            <tr key={i}>
              <th scope="row">{i + 1}</th>
              {orden.map((s) => {
                const k = lagt.find((x) => x.spiller === s)!;
                const ud = lagt[0].spiller === s;
                return (
                  <td key={s} data-udspil={ud || undefined}>
                    <SuitText text={kortNavn(k.kort)} />
                    {ud && <span className="sp-kun-laeser"> ({OT.udspil()})</span>}
                  </td>
                );
              })}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
