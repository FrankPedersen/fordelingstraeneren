import { Felter } from '../../ui/Felter';
import { Info, InfoList } from '../../../ui/Info';
import { FireHaender } from '../../ui/FireHaender';
import { useEffect, useRef, useState } from 'react';
import { addXp } from '../../../engine/xp';
import { getLang, tx } from '../../../i18n';
import { BoardColumn } from '../../../ui/BoardColumn';
import { SuitText } from '../../../ui/SuitText';
import { FeltKort, StikSamles } from '../../../ui/FeltKort';
import type { Kort, Spiller } from '../../dds/dds';
import { ddsSolveBoard } from '../../dds/client';
import type { Tekst } from '../../model/forklaring';
import { lavKoe, type Koe } from '../../spil/koe';
import { erFaerdig, erNS, lovlige, spilKort, tur, type Loeser } from '../../spil/spil';
import { kortTekst } from '../../spil/tekster';
import type { SpSaved } from '../../storage';
import { SpilHaand } from '../../ui/Spil';
import { SPIL, TEKNIKNAVNE, XP_VUNDET, begynd, krav, modspil, spilEget, starthaender, type HeltSpil, type Parti, type Vendepunkt } from '../helespil';

/**
 * Hele spil med avancerede teknikker (SPEC-hele-spil.md): 13 stik med skjulte modhænder. Teknikkens navn, vendepunktet og
 * alle fire hænder vises først, når spillet er slut. 10 XP første gang et spil vindes; vundne spil står i det valgfrie
 * felt `helespil` i `spilplan:v1`.
 */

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
/** "3NT" eller "6♠". */
const kontrakten = (k: string) => (k.endsWith('NT') ? k : `${k[0]}${'♠♥♦♣'['SHDC'.indexOf(k[1])]}`);
const RAEKKE: readonly Spiller[] = ['N', 'E', 'S', 'W'];

export const HS = {
  titel: () => tx('Hele spil', 'Whole deals'),
  intro: () => tx('Seks spil med 13 stik og skjulte modhænder. Teknikken finder du selv.', 'Six deals of 13 tricks with the defenders’ hands hidden. You find the technique yourself.'),
  spil: (n: number) => tx(`Spil ${n}`, `Deal ${n}`),
  hjaelp: () => [
    { id: 'spillet', title: tx('Spillet', 'The play'), text: tx('Hvert spil har 13 stik, og modhænderne er skjulte. Du spiller både Nords og Syds kort.', 'Each deal has 13 tricks, and the defenders’ hands are hidden. You play both North’s and South’s cards.') },
    { id: 'gaet', title: tx('Gæt', 'Guessing'), text: tx('Kan en honnør sidde hos begge modspillere, vælger appen til sidst, hvor den sad. Et gæt kan derfor ikke redde spillet.', 'If either defender could hold an honour, the app decides last where it was. A guess therefore cannot save the deal.') },
    { id: 'xp', title: 'XP', text: tx('Et spil giver 10 XP, første gang det vindes.', 'A deal gives 10 XP the first time it is won.') },
  ],
  men: (navn: string) => tx(`${navn}, men …`, `${navn}, but …`),
  nr: (n: number) => tx(`Hele spil · ${n} af ${SPIL.length}`, `Whole deals · ${n} of ${SPIL.length}`),
  kontrakt: (k: string, udspil: string) => tx(`${k} af Syd. Vest spiller ${udspil} ud.`, `${k} by South. West leads the ${udspil}.`),
  dinTur: (p: Spiller) => tx(`${tekst(NAVN[p])} skal spille et kort`, `${tekst(NAVN[p])} to play a card`),
  modspil: () => tx('Modspillet spiller …', 'The defenders play …'),
  taenker: () => tx('tænker …', 'thinking …'),
  stik: (i: number, ns: number, k: number) => tx(`Stik ${i}. Nord–Syd har ${ns} af de ${k} stik, der kræves.`, `Trick ${i}. North–South have ${ns} of the ${k} tricks needed.`),
  sidste: (t: string) => tx(`Sidste stik: ${t}`, `Last trick: ${t}`),
  fremgang: (n: number, af: number) => tx(`${n} af ${af} vundet`, `${n} of ${af} won`),
  vundet: (ns: number, k: number) => tx(`✓ Kontrakten holdt: ${ns} stik, ${k} krævet`, `✓ Contract made: ${ns} tricks, ${k} needed`),
  tabt: (ns: number, k: number) => tx(`✗ Kontrakten gik ned: ${ns} stik, ${k} krævet`, `✗ Contract defeated: ${ns} tricks, ${k} needed`),
  xp: (n: number) => tx(`+${n} XP`, `+${n} XP`),
  vendepunkt: (stik: number, kort: string) => tx(`Vendepunktet var stik ${stik}, dit kort: ${kort}.`, `The turning point was trick ${stik}, your card: ${kort}.`),
  flyttet: () => tx('Her stod en honnør åben mellem modhænderne. Appen valgte til sidst, hvor den sad, så et gæt ikke kunne redde spillet.', "An honour could be with either defender here. The app decided last where it was, so a guess couldn't save the deal."),
  regner: () => tx('Vendepunktet regnes …', 'Finding the turning point …'),
  alle: () => tx('Alle fire hænder', 'All four hands'),
  igen: () => tx('Prøv igen', 'Try again'),
  naeste: () => tx('Næste spil', 'Next deal'),
  tilbage: () => tx('Tilbage til Spilplan', 'Back to Game plan'),
  fejl: () => tx('Modspillet kunne ikke regnes; spillet kan spilles igen.', 'The defence could not be computed; the deal can be played again.'),
  bordet: () => tx('Spillet', 'The play'),
  stikket: () => tx('Stikket', 'The trick'),
  antal: (n: number) => tx(`${n} kort`, `${n} cards`),
};

const navnPaa = (p: HeltSpil) => (p.negativ ? HS.men(tekst(TEKNIKNAVNE[p.teknik])) : tekst(TEKNIKNAVNE[p.teknik]));

/** Kortet på Spilplans forside: fremgang og felterne med spillene. */
export function HeleSpilKort({ saved, onAabn }: { saved: SpSaved; onAabn(index: number): void }) {
  const vundet = saved.helespil ?? [];
  const n = SPIL.filter((p) => vundet.includes(p.id)).length;
  return (
    <section className="card sp-helespil" aria-labelledby="sp-helespil">
      <div className="with-info">
        <h2 id="sp-helespil">{HS.titel()}</h2>
        <Info topic={HS.titel()}>
          <InfoList topics={HS.hjaelp()} />
        </Info>
      </div>
      <p>{HS.intro()}</p>
      <p className="sp-fed">{HS.fremgang(n, SPIL.length)}</p>
      <progress className="sp-fremgang" max={SPIL.length} value={n} aria-label={HS.fremgang(n, SPIL.length)} />
      <Felter
        faa
        antal={SPIL.length}
        navn={(i) => HS.spil(i + 1)}
        loest={(i) => (vundet.includes(SPIL[i].id) ? navnPaa(SPIL[i]) : undefined)}
        data={(i) => ({ 'data-helespil': SPIL[i].id })}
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
  /** DDS; i testene en løser i Node, ellers arbejderen. */
  loeser?: Loeser;
}

export function HeleSpil({ saved, update, start, onTilbage, loeser }: Props) {
  const [indeks, setIndeks] = useState(Math.min(Math.max(start, 0), SPIL.length - 1));
  const [koersel, setKoersel] = useState(0);
  const p = SPIL[indeks];

  function vundet() {
    const foer = saved.helespil ?? [];
    if (foer.includes(p.id)) return;
    update({ ...saved, xp: addXp(saved.xp, XP_VUNDET), helespil: [...foer, p.id] });
  }

  return (
    <>
      <header className="screen-head">
        <h1>{HS.titel()}</h1>
      </header>
      <Koersel
        key={`${p.id}-${koersel}`}
        p={p}
        nr={indeks + 1}
        loeser={loeser ?? ddsSolveBoard}
        foersteGang={!(saved.helespil ?? []).includes(p.id)}
        onVundet={vundet}
        onIgen={() => setKoersel((k) => k + 1)}
        onNaeste={() => {
          if (indeks === SPIL.length - 1) return onTilbage();
          setIndeks(indeks + 1);
          window.scrollTo?.(0, 0);
        }}
      />
      <div className="sp-indstillinger">
        <button type="button" className="btn wide" onClick={onTilbage}>
          {HS.tilbage()}
        </button>
      </div>
    </>
  );
}

function Koersel({ p, nr, loeser, foersteGang, onVundet, onIgen, onNaeste }: { p: HeltSpil; nr: number; loeser: Loeser; foersteGang: boolean; onVundet(): void; onIgen(): void; onNaeste(): void }) {
  const [koe] = useState<Koe>(() => lavKoe(loeser));
  const [parti, setParti] = useState<Parti>(() => begynd(p));
  const [tabt, setTabt] = useState<(Vendepunkt & { nr: number }) | null>(null);
  const [venter, setVenter] = useState(0);
  const [fejl, setFejl] = useState(false);
  const [taenker, setTaenker] = useState(false);
  const [fikXp] = useState(foersteGang);
  const levende = useRef(true);
  const s = parti.s;
  const [stikVedStart] = useState(() => Math.floor(parti.s.historik.length / 4));
  const faerdig = erFaerdig(s);
  const minTur = faerdig ? null : tur(s);
  const holdt = faerdig && s.ns >= krav(p);

  useEffect(() => {
    levende.current = true;
    return () => {
      levende.current = false;
      koe.afbryd();
    };
  }, [koe]);

  useEffect(() => {
    if (faerdig || fejl || erNS(tur(parti.s))) return;
    let aktiv = true;
    const ur = setTimeout(() => aktiv && setTaenker(true), TAENKER_EFTER_MS);
    modspil(p, parti, koe.hoej).then(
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
  }, [p, parti, faerdig, fejl, koe]);

  useEffect(() => {
    if (holdt) onVundet();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holdt]);

  function vaelg(k: Kort) {
    if (faerdig || !erNS(tur(s))) return;
    const foer = parti;
    const nrKort = foer.s.historik.length;
    setParti({ ...foer, s: spilKort(foer.s, k) });
    // Dommen regnes i baggrunden og må ikke forsinke modspillet.
    setVenter((v) => v + 1);
    spilEget(p, foer, k, koe.lav).then(
      (r) => {
        if (!levende.current) return;
        setVenter((v) => v - 1);
        if (r.tabt) setTabt((t) => (t && t.nr < nrKort ? t : { ...r.tabt!, nr: nrKort }));
      },
      (e: Error) => {
        if (levende.current && e.message !== 'afbrudt') setFejl(true);
      },
    );
  }

  const antalStik = Math.floor(s.historik.length / 4);
  const samles = antalStik > stikVedStart ? s.historik.slice((antalStik - 1) * 4, antalStik * 4) : [];
  const lov = minTur && erNS(minTur) ? lovlige(s) : [];
  const felt: Partial<Record<Spiller, Kort>> = {};
  s.stik.forEach((k, i) => (felt[RAEKKE[(RAEKKE.indexOf(s.udspiller) + i) % 4]] = k));
  const sidsteStik = s.stik.length === 0 && s.historik.length > 0 ? s.historik.slice(-4) : [];
  const stikNr = Math.min(13, Math.floor(s.historik.length / 4) + 1);
  const modhaand = (m: 'E' | 'W') => (
    <>
      <span className="sp-navn">{tekst(NAVN[m])}</span>
      <span className="sp-skjult">{taenker && minTur === m ? HS.taenker() : HS.antal(s.haender[m].length)}</span>
    </>
  );

  return (
    <div className="cols">
      <div className="wide-left">
        <BoardColumn>
          <section className="card sp-bordkort sp-spilbord">
            <span className="eyebrow">
              <SuitText text={HS.kontrakt(kontrakten(p.kontrakt), kortNavn(p.udspil))} />
            </span>
            <figure className="sp-bord" aria-label={HS.bordet()}>
              <div className="sp-plads sp-nord">
                <span className="sp-navn">{tekst(NAVN.N)}</span>
                <SpilHaand kort={s.haender.N} aktiv={minTur === 'N'} lov={lov} onVaelg={vaelg} />
              </div>
              <div className="sp-plads sp-vest">{modhaand('W')}</div>
              <div className="sp-kompas sp-felt" role="group" aria-label={HS.stikket()}>
                <span className="sp-k-n">{felt.N ? <FeltKort kort={kortNavn(felt.N)} /> : 'N'}</span>
                <span className="sp-k-v">{felt.W ? <FeltKort kort={kortNavn(felt.W)} /> : tx('V', 'W')}</span>
                <span className="sp-k-oe">{felt.E ? <FeltKort kort={kortNavn(felt.E)} /> : tx('Ø', 'E')}</span>
                <span className="sp-k-s">{felt.S ? <FeltKort kort={kortNavn(felt.S)} /> : 'S'}</span>
                {samles.length > 0 && (
                  <StikSamles key={antalStik} vinder={s.udspiller} kort={samles.map((x) => ({ plads: x.spiller, tekst: kortNavn(x.kort) }))} />
                )}
              </div>
              <div className="sp-plads sp-oest">{modhaand('E')}</div>
              <div className="sp-plads sp-syd">
                <SpilHaand kort={s.haender.S} aktiv={minTur === 'S'} lov={lov} onVaelg={vaelg} />
                <span className="sp-navn">{tekst(NAVN.S)}</span>
              </div>
            </figure>
            {sidsteStik.length > 0 && (
              <p className="sp-note">
                <SuitText text={HS.sidste(sidsteStik.map((x) => `${tekst(NAVN[x.spiller])} ${kortNavn(x.kort)}`).join(', '))} />
              </p>
            )}
          </section>
        </BoardColumn>
      </div>
      <div className="wide-right">
        <section className="card sp-sektion" aria-live="polite">
          <span className="eyebrow">{HS.nr(nr)}</span>
          {fejl ? (
            <p role="alert">{HS.fejl()}</p>
          ) : faerdig ? (
            <>
              <h2 className="sp-spm" data-rigtigt={holdt}>
                {holdt ? HS.vundet(s.ns, krav(p)) : HS.tabt(s.ns, krav(p))}
              </h2>
              {holdt && fikXp && <p className="sp-note">{HS.xp(XP_VUNDET)}</p>}
              {!holdt && (venter > 0 || !tabt) && <p className="sp-note">{HS.regner()}</p>}
              {!holdt && venter === 0 && tabt && (
                <p>
                  <SuitText text={HS.vendepunkt(tabt.stik, kortNavn(tabt.kort))} />
                </p>
              )}
              <p>
                <span className="sp-pille">{navnPaa(p)}</span>
              </p>
              {p.forklaring.map((t, i) => (
                <p key={i}>
                  <SuitText text={tekst(t)} />
                </p>
              ))}
              {p.fordelinger.length > 1 && <p className="sp-note">{HS.flyttet()}</p>}
              <h3>{HS.alle()}</h3>
              <FireHaender haender={starthaender(p, parti.valgt)} navn={(h) => tekst(NAVN[h])} />
            </>
          ) : (
            <>
              <h2 className="sp-spm">{minTur && erNS(minTur) ? HS.dinTur(minTur) : HS.modspil()}</h2>
              <p className="sp-note">{HS.stik(stikNr, s.ns, krav(p))}</p>
            </>
          )}
          <div className="sp-handlinger">
            {faerdig && !fejl && (
              <button type="button" className="btn primary" onClick={onNaeste}>
                {nr === SPIL.length ? HS.tilbage() : HS.naeste()}
              </button>
            )}
            {(faerdig || fejl) && (
              <button type="button" className="btn" onClick={onIgen}>
                {HS.igen()}
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
