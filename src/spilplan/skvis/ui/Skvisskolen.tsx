import { useState, type ReactNode } from 'react';
import { Info, InfoList } from '../../../ui/Info';
import { tx } from '../../../i18n';
import { BoardColumn } from '../../../ui/BoardColumn';
import { FarveTegn } from '../../../ui/FarveTegn';
import { SuitText } from '../../../ui/SuitText';
import type { Kort, Spiller } from '../../dds/dds';
import { ddsSolveBoard } from '../../dds/client';
import { lovlige, spilKort, type Loeser, type Stilling } from '../../spil/spil';
import { kortTekst } from '../../spil/tekster';
import type { SpSaved } from '../../storage';
import { rangTekst } from '../../ui/Spil';
import { STILLINGER as TEKNIKSTILLINGER } from '../../teknikker/teknikker';
import { ANTAL_LEKTIONER, EGNE_STILLINGER, antalKort, nySkvis, spilUd, type StillingId, type Udspillet } from '../skvis';
import { SK } from './tekster';

/**
 * Skvisskolen i Spilplan (docs/specs/SPEC-skvisskolen.md): fem lektioner med åbne kort. Gennemførte lektioner 1–4 står i
 * det valgfrie felt `skvis` i `spilplan:v1`; lektion 5 er gennemført, når dens stillinger i Avancerede teknikker er løst.
 * Ingen XP.
 */

const da = () => tx('da', 'en') === 'da';
const navn = (k: Kort) => kortTekst(k, da());
const SPILLER = (p: Spiller) => ({ N: tx('Nord', 'North'), E: tx('Øst', 'East'), S: tx('Syd', 'South'), W: tx('Vest', 'West') })[p];
const RANG = '23456789TJQKA';
const TRUSLER: Kort[] = ['SJ', 'HK'];

export const klarede = (saved: SpSaved): number[] => {
  const klaret = (saved.skvis ?? []).filter((n) => n < ANTAL_LEKTIONER);
  const loest = saved.teknikker ?? [];
  return EGNE_STILLINGER.every((id) => loest.includes(id)) ? [...klaret, ANTAL_LEKTIONER] : klaret;
};
const naesteLektion = (saved: SpSaved) => {
  const k = klarede(saved);
  return [1, 2, 3, 4, 5].find((n) => !k.includes(n)) ?? 1;
};

/** Kortet på Spilplans forside. */
export function SkvisKort({ saved, onAabn }: { saved: SpSaved; onAabn(lektion: number): void }) {
  const n = klarede(saved).length;
  const naeste = naesteLektion(saved);
  return (
    <section className="card sp-skvis" aria-labelledby="sp-skvis">
      <div className="with-info">
        <h2 id="sp-skvis">{SK.titel()}</h2>
        <Info topic={SK.titel()}>
          <InfoList topics={SK.hjaelp()} />
        </Info>
      </div>
      <p>{SK.intro()}</p>
      <p className="sp-fed">{SK.fremgang(n, ANTAL_LEKTIONER)}</p>
      <progress className="sp-fremgang" max={ANTAL_LEKTIONER} value={n} aria-label={SK.fremgang(n, ANTAL_LEKTIONER)} />
      <button type="button" className="btn primary wide" onClick={() => onAabn(naeste)}>
        {n === ANTAL_LEKTIONER ? SK.igen() : n === 0 ? SK.start() : SK.fortsaet(naeste)}
      </button>
    </section>
  );
}

function Haand({ kort, marker }: { kort: readonly Kort[]; marker: readonly Kort[] }) {
  return (
    <span className="sp-haand">
      {[...'SHDC'].map((f, i) => {
        const iFarven = kort.filter((k) => k[0] === f).sort((a, b) => RANG.indexOf(b[1]) - RANG.indexOf(a[1]));
        return (
          <span key={f} className="sp-farvelinje">
            <FarveTegn tegn={'♠♥♦♣'[i]} />{' '}
            {iFarven.length === 0
              ? '–'
              : iFarven.map((k) => (
                  <span key={k} className={marker.includes(k) ? 'sp-trussel' : undefined}>
                    {rangTekst(k)}
                  </span>
                ))}
          </span>
        );
      })}
    </span>
  );
}

function Bord({ s, marker, felt = {} }: { s: Stilling; marker: readonly Kort[]; felt?: Partial<Record<Spiller, Kort>> }) {
  const kompas = (p: Spiller, bogstav: string) => (felt[p] ? <SuitText text={navn(felt[p]!)} /> : bogstav);
  return (
    <section className="card sp-bordkort sp-spilbord">
      <figure className="sp-bord" aria-label={SK.bord()}>
        <div className="sp-plads sp-nord">
          <span className="sp-navn">
            {SPILLER('N')} · {SK.bordetNavn()}
          </span>
          <Haand kort={s.haender.N} marker={marker} />
        </div>
        <div className="sp-plads sp-vest">
          <span className="sp-navn">{SPILLER('W')}</span>
          <Haand kort={s.haender.W} marker={[]} />
        </div>
        <div className="sp-kompas sp-felt">
          <span className="sp-k-n">{kompas('N', 'N')}</span>
          <span className="sp-k-v">{kompas('W', tx('V', 'W'))}</span>
          <span className="sp-k-midte">{SK.sansKort()}</span>
          <span className="sp-k-oe">{kompas('E', tx('Ø', 'E'))}</span>
          <span className="sp-k-s">{kompas('S', 'S')}</span>
        </div>
        <div className="sp-plads sp-oest">
          <span className="sp-navn">{SPILLER('E')}</span>
          <Haand kort={s.haender.E} marker={[]} />
        </div>
        <div className="sp-plads sp-syd">
          <Haand kort={s.haender.S} marker={marker} />
          <span className="sp-navn">
            {SPILLER('S')} · {SK.dig()}
          </span>
        </div>
      </figure>
    </section>
  );
}

function Stikliste({ res }: { res: Udspillet }) {
  return (
    <ol className="sp-skvisstik">
      {res.stik.map((st, i) => (
        <li key={i}>
          <SuitText text={st.kort.map((x) => `${SPILLER(x.spiller)} ${navn(x.kort)}`).join(', ')} /> <strong>{SK.faar(SPILLER(st.vinder))}</strong>
        </li>
      ))}
    </ol>
  );
}

/** Ét udspil ad gangen: seneste valg vinder, og fejl vises. */
function useUdspil(loeser: Loeser) {
  const [res, setRes] = useState<{ noegle: string; udfald: Udspillet } | null>(null);
  const [venter, setVenter] = useState(false);
  const [fejl, setFejl] = useState(false);
  async function spil(noegle: string, start: Stilling, foerste: Kort[], faerdig?: (u: Udspillet) => void) {
    if (venter) return;
    setVenter(true);
    setFejl(false);
    setRes(null);
    try {
      const udfald = await spilUd(start, foerste, loeser);
      setRes({ noegle, udfald });
      faerdig?.(udfald);
    } catch {
      setFejl(true);
    } finally {
      setVenter(false);
    }
  }
  const status = (
    <>
      {venter && (
        <p className="sp-note" role="status">
          {SK.henter()}
        </p>
      )}
      {fejl && <p role="alert">{SK.fejl()}</p>}
    </>
  );
  return { res, venter, spil, status, nulstil: () => (setRes(null), setFejl(false)) };
}

function Valg<T extends string | number>({ label, valg, valgt, onVaelg }: { label: string; valg: [T, string][]; valgt?: T | readonly T[] | null; onVaelg(v: T): void }) {
  const er = (v: T) => (Array.isArray(valgt) ? valgt.includes(v) : valgt === v);
  return (
    <div className="sp-svarkort" role="group" aria-label={label}>
      {valg.map(([v, t]) => (
        <button key={v} type="button" className={er(v) ? 'sp-spilkort sp-valgt' : 'sp-spilkort'} aria-pressed={er(v)} onClick={() => onVaelg(v)}>
          <SuitText text={t} />
        </button>
      ))}
    </div>
  );
}

interface LektionProps {
  loeser: Loeser;
  klaret(): void;
  naeste(): void;
}

function Skaerm({ bord, children }: { bord?: ReactNode; children: ReactNode }) {
  const kort = (
    <section className="card sp-sektion" aria-live="polite">
      {children}
    </section>
  );
  if (!bord) return kort;
  return (
    <div className="cols">
      <div className="wide-left">
        <BoardColumn>{bord}</BoardColumn>
      </div>
      <div className="wide-right">{kort}</div>
    </div>
  );
}

function Hoved({ n, titel }: { n: number; titel: string }) {
  return (
    <>
      <span className="eyebrow">{SK.lektionAf(n)}</span>
      <h2 className="sp-spm">{titel}</h2>
    </>
  );
}

const Videre = ({ tekst, onClick }: { tekst: string; onClick(): void }) => (
  <button type="button" className="btn primary wide" onClick={onClick}>
    {tekst}
  </button>
);

const P = ({ t }: { t: string }) => (
  <p>
    <SuitText text={t} />
  </p>
);

function Lektion1({ loeser, klaret, naeste }: LektionProps) {
  const [trin, setTrin] = useState(1);
  const [svar, setSvar] = useState<string | null>(null);
  const [trusler, setTrusler] = useState<Kort[]>([]);
  const [proevet, setProevet] = useState<Kort[]>([]);
  const u = useUdspil(loeser);
  const start = nySkvis('grund');
  const videre = () => {
    setSvar(null);
    setTrin(trin + 1);
    if (trin === 4) klaret();
  };
  const truslerOk = trusler.length === 2 && TRUSLER.every((k) => trusler.includes(k));
  const kastet = (u.res?.noegle as Kort | undefined) ?? null;
  // Efter kastet viser bordet Vests hånd uden kortet og ♣E og kastet i midten.
  const efter = trin === 4 && kastet ? spilKort(spilKort(start, 'CA'), kastet) : null;
  const felt: Partial<Record<Spiller, Kort>> = trin === 4 ? { S: 'CA', ...(kastet ? { W: kastet } : {}) } : {};
  const vist = efter ?? (trin === 4 ? spilKort(start, 'CA') : start);
  const skvis = proevet.includes('HA') && (proevet.includes('SK') || proevet.includes('SQ'));

  return (
    <Skaerm bord={<Bord s={vist} marker={trin > 2 || truslerOk ? TRUSLER : []} felt={felt} />}>
      {trin === 1 && (
        <>
          <Hoved n={1} titel={SK.l1Taelh()} />
          <P t={SK.l1Tael()} />
          <Valg label={SK.l1Taelh()} valg={[['1', '1'], ['2', '2'], ['3', '3']]} valgt={svar} onVaelg={(v) => setSvar(String(v))} />
          {svar && <P t={svar === '2' ? SK.l1TaelRigtigt() : SK.l1TaelForkert()} />}
          {svar === '2' && <Videre tekst={SK.videre()} onClick={videre} />}
        </>
      )}
      {trin === 2 && (
        <>
          <Hoved n={1} titel={SK.l1Truslerh()} />
          <P t={SK.l1Trusler()} />
          <Valg
            label={SK.l1Truslerh()}
            valg={(['SJ', 'HK', 'S4', 'H2'] as Kort[]).map((k) => [k, navn(k)])}
            valgt={trusler}
            onVaelg={(k) => setTrusler((t) => (t.includes(k) ? t.filter((x) => x !== k) : [...t, k]))}
          />
          {truslerOk && <P t={SK.l1TruslerRigtigt()} />}
          {!truslerOk && trusler.length >= 2 && <P t={SK.l1TruslerForkert()} />}
          {truslerOk && <Videre tekst={SK.videre()} onClick={videre} />}
        </>
      )}
      {trin === 3 && (
        <>
          <Hoved n={1} titel={SK.l1Holderh()} />
          <P t={SK.l1Holder()} />
          <Valg label={SK.l1Holderh()} valg={[['W', SPILLER('W')], ['E', SPILLER('E')], ['B', SK.deDeler()]]} valgt={svar} onVaelg={(v) => setSvar(String(v))} />
          {svar && <P t={svar === 'W' ? SK.l1HolderRigtigt() : SK.l1HolderForkert()} />}
          {svar === 'W' && <Videre tekst={SK.videre()} onClick={videre} />}
        </>
      )}
      {trin === 4 && (
        <>
          <Hoved n={1} titel={SK.l1Vesth()} />
          <P t={SK.l1Vest()} />
          <Valg
            label={SK.l1Vesth()}
            valg={lovlige(spilKort(start, 'CA')).map((k) => [k, navn(k)])}
            valgt={kastet}
            onVaelg={(k) => void u.spil(k, start, ['CA', k], () => setProevet((p) => (p.includes(k) ? p : [...p, k])))}
          />
          {u.status}
          {u.res && kastet && (
            <>
              <p className="sp-fed">
                <SuitText text={`${SK.dukaster(navn(kastet))} ${SK.resultat(u.res.udfald.ns, 3)}`} />
              </p>
              <Stikliste res={u.res.udfald} />
              <P t={kastet === 'HA' ? SK.l1Hjerter() : SK.l1Spar()} />
              <p className={skvis ? 'sp-fed' : undefined}>{skvis ? SK.l1Skvis() : SK.l1Andre()}</p>
              <Videre tekst={SK.videre()} onClick={videre} />
            </>
          )}
        </>
      )}
      {trin === 5 && (
        <>
          <Hoved n={1} titel={SK.l1Hvorforh()} />
          <P t={SK.l1Hvorfor()} />
          <ol className="sp-skvisstik">
            {SK.spm().map(([q, t]) => (
              <li key={q}>
                <strong>{q}</strong> <SuitText text={t} />
              </li>
            ))}
          </ol>
          <P t={SK.l1Efter()} />
          <Videre tekst={SK.tilLektion(2)} onClick={naeste} />
        </>
      )}
    </Skaerm>
  );
}

const VARIANTER: StillingId[] = ['grund', 'delt', 'taber', 'raekkefoelge', 'indgang'];

function Lektion2({ loeser, klaret, naeste }: LektionProps) {
  const [v, setV] = useState(0);
  const [gaet, setGaet] = useState<number | null>(null);
  const [spillet, setSpillet] = useState<number[]>([]);
  const u = useUdspil(loeser);
  const id = VARIANTER[v];
  const n = antalKort(id);
  return (
    <Skaerm bord={<Bord s={nySkvis(id)} marker={TRUSLER} />}>
      <Hoved n={2} titel={SK.navne()[1]} />
      <P t={SK.l2Intro()} />
      <Valg
        label={SK.varianterNavn()}
        valg={SK.varianter().map((t, i) => [i, t])}
        valgt={v}
        onVaelg={(i) => {
          setV(i);
          setGaet(null);
          u.nulstil();
        }}
      />
      <p className="sp-fed">
        <SuitText text={SK.l2Spm()} />
      </p>
      <Valg
        label={SK.l2Spm()}
        valg={Array.from({ length: n }, (_, i) => [i + 1, SK.gaet(i + 1)])}
        valgt={gaet}
        onVaelg={(g) => {
          if (u.venter) return;
          setGaet(g);
          void u.spil(id, nySkvis(id), ['CA'], () => {
            const nu = spillet.includes(v) ? spillet : [...spillet, v];
            setSpillet(nu);
            if (nu.length === VARIANTER.length) klaret();
          });
        }}
      />
      {u.status}
      {u.res && gaet !== null && (
        <>
          <p className="sp-fed">{SK.dom(gaet === u.res.udfald.ns, u.res.udfald.ns)}</p>
          <Stikliste res={u.res.udfald} />
          <P t={SK.l2Hvorfor()[v]} />
          <Videre tekst={SK.tilLektion(3)} onClick={naeste} />
        </>
      )}
    </Skaerm>
  );
}

function Lektion3({ loeser, klaret, naeste }: LektionProps) {
  const u = useUdspil(loeser);
  const start = nySkvis('taber');
  const udspil = (u.res?.noegle as Kort | undefined) ?? null;
  const ns = u.res?.udfald.ns ?? 0;
  return (
    <Skaerm bord={<Bord s={start} marker={TRUSLER} />}>
      <Hoved n={3} titel={SK.l3h()} />
      <P t={SK.l3Spm()} />
      <Valg
        label={SK.l3h()}
        valg={lovlige(start).map((k) => [k, navn(k)])}
        valgt={udspil}
        onVaelg={(k) => void u.spil(k, start, [k], (r) => r.ns === 3 && klaret())}
      />
      {u.status}
      {u.res && udspil && (
        <>
          <p className="sp-fed">
            <SuitText text={SK.l3Giver(navn(udspil), ns)} />
          </p>
          <Stikliste res={u.res.udfald} />
          <P t={ns === 3 ? SK.l3Rigtigt() : udspil === 'CA' ? SK.l3KlorEs() : SK.l3Andet()} />
          {ns === 3 && <Videre tekst={SK.tilLektion(4)} onClick={naeste} />}
        </>
      )}
    </Skaerm>
  );
}

function Lektion4({ loeser, klaret, naeste }: LektionProps) {
  const [side, setSide] = useState<'autoVest' | 'autoOest'>('autoVest');
  const [gaet, setGaet] = useState<string | null>(null);
  const [set, setSet] = useState<string[]>([]);
  const u = useUdspil(loeser);
  const spil = (s: 'autoVest' | 'autoOest') =>
    void u.spil(s, nySkvis(s), ['CA'], () => {
      const nu = set.includes(s) ? set : [...set, s];
      setSet(nu);
      if (nu.length === 2) klaret();
    });
  return (
    <Skaerm bord={<Bord s={nySkvis(side)} marker={TRUSLER} />}>
      <Hoved n={4} titel={SK.l4h()} />
      <P t={SK.l4Spm()} />
      <Valg
        label={SK.l4h()}
        valg={[['W', SK.kunVest()], ['E', SK.kunOest()], ['B', SK.begge()]]}
        valgt={gaet}
        onVaelg={(g) => {
          if (u.venter) return;
          setGaet(g);
          spil(side);
        }}
      />
      {gaet && (
        <>
          <p className="sp-fed">{SK.holdet()}</p>
          <Valg
            label={SK.holdet()}
            valg={[['autoVest', SPILLER('W')], ['autoOest', SPILLER('E')]]}
            valgt={side}
            onVaelg={(s) => {
              if (u.venter) return;
              setSide(s as 'autoVest' | 'autoOest');
              spil(s as 'autoVest' | 'autoOest');
            }}
          />
        </>
      )}
      {u.status}
      {u.res && (
        <>
          <p className="sp-fed">{SK.resultat(u.res.udfald.ns, 3)}</p>
          <Stikliste res={u.res.udfald} />
          {set.length === 2 ? (
            <>
              <P t={SK.l4Forklaring()} />
              <Videre tekst={SK.tilLektion(5)} onClick={naeste} />
            </>
          ) : (
            <P t={SK.l4Proev()} />
          )}
        </>
      )}
    </Skaerm>
  );
}

function Lektion5({ saved, onStilling }: { saved: SpSaved; onStilling(index: number): void }) {
  const loest = saved.teknikker ?? [];
  return (
    <Skaerm>
      <Hoved n={5} titel={SK.l5h()} />
      <P t={SK.l5Tekst()} />
      <ol className="sp-stillinger">
        {EGNE_STILLINGER.map((id, i) => (
          <li key={id}>
            <button type="button" className="sp-stillingsknap" data-loest={loest.includes(id)} onClick={() => onStilling(TEKNIKSTILLINGER.findIndex((p) => p.id === id))}>
              {SK.l5Stilling(i + 1, loest.includes(id))}
            </button>
          </li>
        ))}
      </ol>
    </Skaerm>
  );
}

interface Props {
  saved: SpSaved;
  update(next: SpSaved): void;
  /** Lektionen, skærmen åbner med (1–5). */
  start: number;
  onLektion(n: number): void;
  /** Åbner en stilling i Avancerede teknikker (indeks i rækken). */
  onStilling(index: number): void;
  onTilbage(): void;
  /** DDS; i testene en løser i Node, ellers arbejderen. */
  loeser?: Loeser;
}

export function Skvisskolen({ saved, update, start, onLektion, onStilling, onTilbage, loeser = ddsSolveBoard }: Props) {
  const [lektion, setLektion] = useState(Math.min(Math.max(start, 1), ANTAL_LEKTIONER));
  const klaret = klarede(saved);
  const gaaTil = (n: number) => {
    setLektion(n);
    onLektion(n);
    window.scrollTo?.(0, 0);
  };
  const props: LektionProps = {
    loeser,
    klaret: () => {
      if (!(saved.skvis ?? []).includes(lektion)) update({ ...saved, skvis: [...(saved.skvis ?? []), lektion].sort() });
    },
    naeste: () => gaaTil(lektion + 1),
  };
  const Lektion = [Lektion1, Lektion2, Lektion3, Lektion4][lektion - 1];
  return (
    <>
      <header className="screen-head">
        <h1>{SK.titel()}</h1>
      </header>
      <nav aria-label={SK.lektioner()}>
        <ol className="sp-lektioner">
          {SK.navne().map((t, i) => (
            <li key={t}>
              <button type="button" className="sp-stillingsknap" aria-current={lektion === i + 1 ? 'step' : undefined} data-loest={klaret.includes(i + 1)} onClick={() => gaaTil(i + 1)}>
                <span className="sp-nr">{i + 1}</span> <span>{klaret.includes(i + 1) ? `✓ ${t}` : t}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      {Lektion ? <Lektion key={lektion} {...props} /> : <Lektion5 saved={saved} onStilling={onStilling} />}
      <div className="sp-indstillinger">
        <button type="button" className="btn wide" onClick={onTilbage}>
          {SK.tilbage()}
        </button>
      </div>
    </>
  );
}
