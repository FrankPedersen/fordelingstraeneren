import { Fragment } from 'react';
import { SUIT_SYMBOLS } from '../../domain/cards';
import { formatDecimal, formatInt } from '../../engine/format';
import { Info } from '../../ui/Info';
import { SuitText } from '../../ui/SuitText';
import { Tilbagelink } from '../../ui/Tilbagelink';
import { parseHand } from '../model/hand';
import { modelComparison, NORMAL_LIMITS, NORMAL_MODEL, normalContract, normalPoints, type Model, type Share } from '../model/normalmodel';
import { contractFor, controlsOf, LIMITS, pOf } from '../model/pmodel';
import { modelOf, type HeSaved } from '../storage';
import { normalCountText } from './Facit';
import { pointsText } from './format';
import { Hånd } from './Hånd';
import { TEXT, type ModelFrom } from './texts';

/** Modellerne i den rækkefølge, de står i overalt: standardvalget først. */
export const MODEL_CHOICES: readonly Model[] = ['normal', 'p'];

/**
 * Eksemplets to hænder (SPEC-modelvalg.md, accepttest 1, tredje hånd): ♠ er trumf, makker har 6 og du 2. Du er bordet,
 * men har kun 2 trumf, så den normale model giver ingen støttepoint, mens P-modellen regner trumflængde og korthed i
 * begge hænder. Tallene regnes af modellerne.
 */
const EXAMPLE = { trump: 0, S: parseHand('43.AQ654.KJ762.5'), N: parseHand('AKJ985.K32.Q4.A2') };

const limitsText = (game: number, slam: number, grand: number) => TEXT.modelScreen.limits(pointsText(game), pointsText(slam), pointsText(grand));

/** Eksemplet regnet med hver model, som i facit i opgave 4. */
export function exampleLines(): Record<Model, string> {
  const { S, N, trump } = EXAMPLE;
  const controls = controlsOf(S, N, trump);
  const count = normalPoints(N, S, trump);
  const [you, partner] = [pOf(S, { trump }).p, pOf(N, { trump }).p];
  const P = you + partner;
  return {
    normal: TEXT.normal.decisionFacit(normalCountText(EXAMPLE, trump, count), count.total, TEXT.decisions[normalContract(count.total, controls)].toLowerCase()),
    p: TEXT.decisionFacit(pointsText(you), pointsText(partner), pointsText(P), TEXT.decisions[contractFor(P, controls)].toLowerCase()),
  };
}

/** Tabellens fire rækker med de to modellers tal, regnet ud fra antallene i normal-model.json. */
function tableRows(): { key: keyof typeof TEXT.modelScreen.rows; cells: Record<Model, string> }[] {
  const c = modelComparison();
  const s = TEXT.modelScreen;
  const pct = (x: Share) => formatDecimal(x.percent, 1);
  const both = (row: { normal: Share; p: Share }, cell: (x: Share) => string) => ({ normal: cell(row.normal), p: cell(row.p) });
  return [
    { key: 'game', cells: both(c.game, (x) => s.atLimit(pct(x), pointsText(x.limit))) },
    { key: 'slamPrecision', cells: both(c.slamPrecision, (x) => s.overLimit(pct(x), pointsText(x.limit))) },
    { key: 'slamCoverage', cells: both(c.slamCoverage, (x) => s.percent(pct(x))) },
    { key: 'grand', cells: both(c.grand, (x) => s.ofTotal(x.k, x.n, pct(x))) },
  ];
}

/**
 * Tabellens celler må kun brydes foran "ved", "at" og parentesen, så et tal ikke skilles fra % eller ≥ i de smalle
 * kolonner. Teksten er uændret: delene står hver for sig med mellemrummet imellem.
 */
const CELL_BREAK = / (?=\(|ved |at )/;

interface HvilkenModelProps {
  saved: HeSaved;
  update(next: HeSaved): void;
  /**
   * Hvorfra skærmen er åbnet. Fra sessionens facit står skærmen i sessionen uden topbjælke, og knappen fører tilbage til
   * sessionen; ellers er skærmen en underskærm med forælderen Indstillinger og tekstlinket "← Indstillinger"
   * (SPEC-navigation-og-layout.md, del 1, adressetabellen).
   */
  from: ModelFrom;
  /** Tilbage til sessionen (kun fra sessionen). */
  onBack(): void;
}

/**
 * Skærmen "Hvilken model?" (SPEC-modelvalg.md, adressen #haandevaluering/hvilken-model): de to modeller kort, tallene
 * fra Franks simuleringer (opgave E) som tabel, hvad de betyder, forbeholdene og knapperne, der vælger modellen.
 */
export function HvilkenModel({ saved, update, from, onBack }: HvilkenModelProps) {
  const model = modelOf(saved);
  const s = TEXT.modelScreen;
  const c = modelComparison();
  // Forskellen i rigtige udgangsbeslutninger i procentpoint, rundet til nærmeste halve (87,5 − 83,0 = 4½).
  const gain = pointsText(Math.round((c.game.p.percent - c.game.normal.percent) * 2) / 2);
  const example = exampleLines();
  const choose = (next: Model) => update({ ...saved, settings: { ...saved.settings, model: next } });
  return (
    <>
      {from === 'session' ? (
        <header className="screen-head">
          <button type="button" className="round" aria-label={TEXT.modelBack.session} onClick={onBack}>
            ←
          </button>
          <h2>{TEXT.whichModel}</h2>
          <Info topic={TEXT.whichModel}>{TEXT.help.whichModel}</Info>
        </header>
      ) : (
        <header className="screen-head">
          <Tilbagelink til="haandevaluering/indstillinger" />
          <h1>{TEXT.whichModel}</h1>
          <Info topic={TEXT.whichModel}>{TEXT.help.whichModel}</Info>
        </header>
      )}
      <p className="he-note">{s.intro}</p>
      {MODEL_CHOICES.map((m) => (
        <section key={m} className="card" aria-labelledby={`he-model-${m}`}>
          <h3 id={`he-model-${m}`}>{TEXT.models[m]}</h3>
          <p>{s.how[m]}</p>
          <p className="he-total">
            {m === 'normal' ? limitsText(NORMAL_LIMITS.game, NORMAL_LIMITS.slam, NORMAL_LIMITS.grand) : limitsText(LIMITS.game, LIMITS.slam, LIMITS.grand)}
          </p>
        </section>
      ))}
      <section className="card" aria-labelledby="he-model-example">
        <h3 id="he-model-example">{s.exampleTitle}</h3>
        <p className="he-note">
          <SuitText text={s.example(SUIT_SYMBOLS[EXAMPLE.trump])} />
        </p>
        <div className="he-hands">
          <Hånd label={TEXT.you} cards={EXAMPLE.S} />
          <Hånd label={TEXT.partner} cards={EXAMPLE.N} />
        </div>
        {MODEL_CHOICES.map((m) => (
          <p key={m} className="he-facit-line">
            <strong>{TEXT.models[m]}:</strong> <SuitText text={example[m]} />
          </p>
        ))}
      </section>
      <section className="card" aria-labelledby="he-model-numbers">
        <div className="with-info">
          <h3 id="he-model-numbers">{s.numbersTitle}</h3>
          <Info topic={s.numbersTitle}>{TEXT.help.modelNumbers}</Info>
        </div>
        <table className="he-table he-model-table">
          <thead>
            <tr>
              <td />
              {MODEL_CHOICES.map((m) => (
                <th key={m} scope="col">
                  {TEXT.models[m]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tableRows().map((row) => (
              <tr key={row.key}>
                <th scope="row">{s.rows[row.key]}</th>
                {MODEL_CHOICES.map((m) => (
                  <td key={m}>
                    {row.cells[m].split(CELL_BREAK).map((part, i) => (
                      <Fragment key={part}>
                        {i > 0 && ' '}
                        <span className="he-nowrap">{part}</span>
                      </Fragment>
                    ))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="he-note">{s.withoutKeyCards}</p>
        <p className="he-note">{s.source(formatInt(NORMAL_MODEL.sammenligning.fordelinger), TEXT.dateText(NORMAL_MODEL.kilde.dato))}</p>
      </section>
      <section className="card" aria-labelledby="he-model-meaning">
        <h3 id="he-model-meaning">{s.meaningTitle}</h3>
        <p>{s.meaning(gain)}</p>
        <h3>{s.caveatsTitle}</h3>
        <p className="he-note">{s.caveats}</p>
      </section>
      <section className="card" aria-labelledby="he-model-choose">
        <div className="with-info">
          <h3 id="he-model-choose">{TEXT.modelCard}</h3>
          <Info topic={TEXT.modelCard}>{TEXT.help.model}</Info>
        </div>
        <div className="he-choices" role="group" aria-labelledby="he-model-choose">
          {MODEL_CHOICES.map((m) => (
            <button key={m} type="button" className={`choice he-choice${m === model ? ' chosen' : ''}`} aria-pressed={m === model} onClick={() => choose(m)}>
              {TEXT.models[m]}
            </button>
          ))}
        </div>
        {from === 'session' && <p className="he-note">{TEXT.modelNextSession}</p>}
      </section>
    </>
  );
}
