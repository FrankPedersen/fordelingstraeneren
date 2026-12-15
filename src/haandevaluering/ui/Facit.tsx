import { SUIT_SYMBOLS, suitLengths, type Card } from '../../domain/cards';
import { hcpOf } from '../../system/interpreter';
import { formatDecimal } from '../../engine/format';
import { Info } from '../../ui/Info';
import { SuitText } from '../../ui/SuitText';
import type { HandTask } from '../model/generator';
import type { DdFacit } from '../model/ddfacit';
import { observations, relevant, type Observation } from '../model/laesBordet';
import { NORMAL_LIMITS, NORMAL_MODEL, normalContract, type NormalBreakdown } from '../model/normalmodel';
import { DECISIONS as ORDER } from '../model/pmodel';
import {
  contractFor,
  DECISION_MARGIN,
  formLimits,
  LIMITS,
  missingKeyCards,
  naturalFrequency,
  notrumpChance,
  P_MODEL,
  SHORTCUT,
  shortcut,
  type Limits,
  type PBreakdown,
} from '../model/pmodel';
import { facitOf, type Graded, type HandAnswer, type NormalFacit, type PFacit } from '../training/scoring';
import { pointsText, signedText, tricksText } from './format';
import { callLabel, gameBid, gameIn, methodLines, strainSuit } from './Opgave';
import { HP_GRAENSE } from '../model/aabning';
import { RAEKKER } from '../model/makker';
import { NormalRegnskab, Regnskab } from './Regnskab';
import { TEXT, type HonorKind, type ShortcutKind, type Who } from './texts';

const signed = (v: number) => `${v > 0 ? '+' : '−'} ${pointsText(Math.abs(v))}`;

/** Kongens valør i kortgiverens kort. */
const KING = 11;

/** Leddene i p for en hånd: honnørpoint, trumflængde, korthed og spildte konger. */
function pParts(hand: readonly Card[], b: PBreakdown, trump: number, short?: number): string[] {
  const lengths = suitLengths(hand);
  const parts = [TEXT.honorsPart(pointsText(b.honors))];
  if (b.trump) parts.push(TEXT.trumpPart(signedText(b.trump), lengths[trump]));
  if (b.shortness) {
    const suits = [0, 1, 2, 3].filter((s) => s !== trump && lengths[s] <= 2).map((s) => TEXT.shortSuit(lengths[s], SUIT_SYMBOLS[s]));
    parts.push(TEXT.shortnessPart(signedText(b.shortness), suits));
  }
  if (b.wasted && short !== undefined) {
    const kings = hand.filter((c) => Math.floor(c / 13) === short && c % 13 === 11).map(TEXT.card);
    parts.push(TEXT.wastedPart(signedText(b.wasted), kings));
  }
  return parts;
}

/** Sætningen for din p. */
const pSentence = (task: HandTask, b: PBreakdown, trump: number, short?: number) => TEXT.pFacit(pParts(task.hands.S, b, trump, short), pointsText(b.p));

/** Niveaubeslutningens sætninger efter grænserne (opgave 4 de faste, opgave 9 turneringsformens). */
function levelSentences(trump: number, facit: Extract<PFacit, { exercise: 'decision' | 'form' }>, limits: Limits): string[] {
  const { P, contract, chances } = facit;
  const level = contract === 'grand' ? 7 : contract === 'slam' ? 6 : 4;
  const chance = level === 7 ? chances.grand : level === 6 ? chances.slam : chances.game;
  const { k, n } = naturalFrequency(chance);
  const out = [
    TEXT.decisionFacit(pointsText(facit.you.p), pointsText(facit.partner.p), pointsText(P), TEXT.decisions[contract].toLowerCase()),
    TEXT.tricksLine(tricksText(facit.tricks)),
    TEXT.chanceLine(`${level}${SUIT_SYMBOLS[trump]}`, k, n),
  ];
  if (facit.right.length > 1) {
    const limit = [limits.game, limits.slam, limits.grand].find((l) => Math.abs(P - l) <= DECISION_MARGIN)!;
    out.push(TEXT.neighbours(pointsText(limit), TEXT.decisions[contractFor(limit - DECISION_MARGIN, facit.controls, limits)], TEXT.decisions[contractFor(limit, facit.controls, limits)]));
  }
  const missing = missingKeyCards(facit.controls);
  if (P >= limits.slam - DECISION_MARGIN && missing > P_MODEL.kontroller.slemHoejstManglendeNoeglekort) {
    const king = facit.controls.trumpKing ? null : TEXT.card(trump * 13 + KING);
    out.push(TEXT.keyCardsNote(missing, king, 4 - facit.controls.aces));
  }
  const [lo, hi] = P_MODEL.dobbeltdummy.stik;
  out.push(TEXT.caveat(formatDecimal(lo, 1), formatDecimal(hi, 1)));
  return out;
}

/** Korte sidefarver (højst 2 kort) i en hånd, fx "singleton i ♣". */
function shortSuits(hand: readonly Card[], trump: number): string[] {
  const lengths = suitLengths(hand);
  return [0, 1, 2, 3].filter((s) => s !== trump && lengths[s] <= 2).map((s) => TEXT.shortSuit(lengths[s], SUIT_SYMBOLS[s]));
}

/**
 * Den normale models regnestykke for parret (SPEC-modelvalg.md, Facit), fx "Dig 10 hp; makker 17 hp; du er bordet, men
 * har kun 2 trumf, så der er ingen støttepoint".
 */
export function normalCountText(hands: { S: readonly Card[]; N: readonly Card[] }, trump: number, count: NormalBreakdown): string {
  const who: Who = count.dummy === 'S' ? 'you' : 'partner';
  const dummy = count[count.dummy];
  const rule = !count.counts
    ? TEXT.normal.tooFewTrumps(who, dummy.trumps)
    : count.support === 0
      ? TEXT.normal.noShortness(who, dummy.trumps)
      : TEXT.normal.support(who, dummy.trumps, pointsText(count.support), shortSuits(hands[count.dummy], trump));
  return `${TEXT.normal.hands(count.S.hp, count.N.hp)}; ${rule}`;
}

/** Facits sætninger med den normale model: hp, støttepoint, parrets point, chancen fra normal-model.json og forbeholdet. */
function normalSentences(task: HandTask, facit: NormalFacit): string[] {
  switch (facit.exercise) {
    case 'open': {
      const T = TEXT.normal.open;
      const { hp, lengths, sum, open } = facit.count;
      const out: string[] = [T.facit(hp, lengths[0], lengths[1], sum), open ? T.yes : T.no];
      if (open !== hp >= HP_GRAENSE) out.push(T.differs(hp, open));
      if (sum >= 19 && sum <= 21) out.push(T.close);
      out.push(T.rule, T.right(facit.right === 'open' ? T.open : T.pass));
      return out;
    }
    case 'invite': {
      const { deal, antal, game, right } = facit.makker;
      const T = TEXT.normal.invite;
      const [lo, hi] = RAEKKER[deal.raekke].hp;
      const [dlo, dhi] = P_MODEL.dobbeltdummy.stik;
      const bid = gameBid(deal.raekke, deal.trumf);
      const pct = formatDecimal((100 * game) / antal, 0);
      return [
        T.facit(hcpOf(task.hands.S), lo, hi, formatDecimal(deal.makkerHpSnit, 1), NORMAL_LIMITS.game),
        T.frequency(antal, game, bid, pct, formatDecimal(dlo, 1), formatDecimal(dhi, 1)),
        T.rule,
        T.right(callLabel(deal.raekke, deal.trumf, right)),
      ];
    }
    case 'honors': {
      const s = shortcut(task.hands.S);
      const hcp = P_MODEL.sans.hcp;
      const counts: [HonorKind, number, number][] = [
        ['ace', s.aces, hcp.A],
        ['king', s.kings, hcp.K],
        ['queen', s.queens, hcp.Q],
        ['jack', s.jacks, hcp.J],
      ];
      const parts = counts.filter(([, n]) => n > 0).map(([kind, n, value]) => TEXT.normal.hpPart(kind, n, n * value));
      return [TEXT.normal.hpFacit(parts, facit.points)];
    }
    case 'distribution': {
      if (task.exercise !== 'distribution') return [];
      const { count } = facit;
      const [you, partner, hp] = [count.S.trumps, count.N.trumps, count.S.hp];
      const t = TEXT.normal.distributionFacit;
      if (count.dummy !== 'S') return [t.long(you, partner, hp)];
      if (!count.counts) return [t.tooFew(you, partner, hp)];
      if (count.support === 0) return [t.noShortness(you, partner, hp)];
      return [t.dummy(you, partner, hp, pointsText(count.support), shortSuits(task.hands.S, task.trump), count.you)];
    }
    case 'partner':
      return [TEXT.partnerFacit(String(NORMAL_LIMITS.game), String(facit.you), String(facit.points))];
    case 'decision': {
      if (task.exercise !== 'decision') return [];
      const { points, controls, contract, chance } = facit;
      const out = [TEXT.normal.decisionFacit(normalCountText(task.hands, task.trump, facit.count), points, TEXT.decisions[contract].toLowerCase())];
      if (facit.dd) {
        // G1: facit er fordelingens eget resultat (frekvens over 50 fordelinger af Øst og Vest), ikke tabellens gennemsnit.
        const { dd } = facit;
        const D = TEXT.normal.dd;
        const [lo, hi] = P_MODEL.dobbeltdummy.stik;
        out.push(D.frequencies(dd.antal, dd.game, dd.slam, SUIT_SYMBOLS[task.trump], formatDecimal(lo, 1), formatDecimal(hi, 1)));
        out.push(dd.kontrakt === contract ? D.agree(TEXT.decisions[contract]) : D.disagree(TEXT.decisions[dd.kontrakt], TEXT.decisions[contract]));
        if (dd.right.length > 1) out.push(D.neighbour(TEXT.decisions[dd.right[1]]));
        if (dd.kontrakt !== contract) {
          // Læs bordet: det, der kan ses i Nord–Syds hænder, og som oftest følger med, når modellen tager fejl.
          const seen = relevant(observations(task.hands, task.trump), ORDER.indexOf(contract) > ORDER.indexOf(dd.kontrakt) ? 'over' : 'under');
          out.push(...observationSentences(seen));
          // Uden iagttagelse nævnes kun en sum tæt på grænsen, og kun når kontrakterne er ét trin fra hinanden.
          if (!seen.length && Math.abs(ORDER.indexOf(contract) - ORDER.indexOf(dd.kontrakt)) === 1 && Math.abs(points - task.limit) <= 1) out.push(D.nearLimit(points, task.limit));
        }
      } else if (chance) {
        const { k, n } = naturalFrequency(chance.percent);
        out.push(TEXT.chanceLine(`${contract === 'slam' ? 6 : 4}${SUIT_SYMBOLS[task.trump]}`, k, n));
      } else out.push(TEXT.normal.noGrandChance);
      if (!facit.dd && facit.right.length > 1) {
        const limit = [NORMAL_LIMITS.game, NORMAL_LIMITS.slam, NORMAL_LIMITS.grand].find((l) => points === l - 1)!;
        out.push(TEXT.normal.neighbours(points, limit, TEXT.decisions[normalContract(limit - 1, controls)], TEXT.decisions[normalContract(limit, controls)]));
      }
      const missing = missingKeyCards(controls);
      if (points >= NORMAL_LIMITS.slam - 1 && missing > NORMAL_MODEL.kontroltjek.lilleslem.hoejstManglendeNoeglekort) {
        const king = controls.trumpKing ? null : TEXT.card(task.trump * 13 + KING);
        out.push(TEXT.keyCardsNote(missing, king, 4 - controls.aces));
      }
      const [lo, hi] = P_MODEL.dobbeltdummy.stik;
      if (!facit.dd) out.push(TEXT.caveat(formatDecimal(lo, 1), formatDecimal(hi, 1)));
      return out;
    }
  }
}

/** Iagttagelserne som sætninger (G1, læs bordet). */
function observationSentences(seen: readonly Observation[]): string[] {
  const D = TEXT.normal.dd;
  const cards = (suit: number, ranks: number[]) => ranks.map((r, i) => (i ? TEXT.card(suit * 13 + r).slice(1) : TEXT.card(suit * 13 + r))).join('');
  return seen.map((o) => {
    if (o.kind === 'wasted') return D.wasted(o.suits.map((x) => D.wastedPart(cards(x.suit, x.honors), x.opposite)));
    if (o.kind === 'weakTrumps') return D.weakTrumps(o.top);
    if (o.kind === 'strongTrumps') return D.strongTrumps(o.top);
    if (o.kind === 'eightTrumps') return D.eightTrumps;
    return D.extraTrumps(o.trumps);
  });
}

/** Opgave 8 fra puljen: hp og Zar med tal, dobbeltdummys frekvens, hvem der har ret, og det, der kan ses i hænderne. */
function compareFromPool(task: HandTask, facit: Extract<PFacit, { exercise: 'compare' }>, dd: DdFacit): string[] {
  const D = TEXT.normal.dd;
  const [lo, hi] = P_MODEL.dobbeltdummy.stik;
  const out = [...methodLines(facit), D.gameFrequency(dd.antal, dd.game, SUIT_SYMBOLS[(task as unknown as { trump: number }).trump], formatDecimal(lo, 1), formatDecimal(hi, 1)), TEXT.compareRight(TEXT.methods[facit.right])];
  const wrong = facit.right === 'hcp' ? facit.zar : facit.hcp;
  const seen = relevant(observations(task.hands, (task as unknown as { trump: number }).trump), wrong.decision === 'game' ? 'over' : 'under');
  out.push(...observationSentences(seen));
  return out;
}

/** Facits sætninger, regnet af modellen (SPEC-haandevaluering.md, Layout: én sætning med begrundelsen og chancen). */
export function facitSentences(task: HandTask): string[] {
  const facit = facitOf(task);
  if ('model' in facit) return normalSentences(task, facit);
  if (task.model === 'normal' && facit.exercise === 'add') return [TEXT.normal.addFacit[facit.terms]];
  switch (facit.exercise) {
    case 'honors': {
      const s = facit.shortcut;
      const counts: [ShortcutKind, number][] = [
        ['ace', s.aces],
        ['queen', s.queens],
        ['jack', s.jacks],
        ['ten', s.tens],
      ];
      const parts = counts.filter(([, n]) => n > 0).map(([kind, n]) => TEXT.shortcutPart(kind, n, signed(n * SHORTCUT[kind])));
      return [TEXT.shortcutFacit(s.hcp, parts, pointsText(facit.points))];
    }
    case 'distribution':
    case 'wasted': {
      if (task.exercise !== 'distribution' && task.exercise !== 'wasted') return [];
      const out = [pSentence(task, facit.you, task.trump, task.exercise === 'wasted' ? task.short : undefined)];
      if (suitLengths(task.hands.S)[task.trump] <= 2) out.push(TEXT.trumpShortNote);
      if (task.exercise === 'wasted' && !facit.you.wasted) {
        const minor = task.hands.S.some((c) => Math.floor(c / 13) === task.short && (c % 13 === 10 || c % 13 === 9));
        if (minor) out.push(TEXT.onlyKingNote);
      }
      return out;
    }
    case 'partner':
      return [TEXT.partnerFacit(pointsText(LIMITS.game), pointsText(facit.you), pointsText(facit.points))];
    case 'add':
      return [TEXT.addFacit[facit.terms]];
    case 'decision':
      if (task.exercise !== 'decision') return [];
      return levelSentences(task.trump, facit, LIMITS);
    case 'form': {
      if (task.exercise !== 'form') return [];
      const [first, ...rest] = levelSentences(task.trump, facit, formLimits(facit.form));
      return [first, TEXT.formFacit(TEXT.forms[facit.form], facit.gameChance, gameIn(task.trump), pointsText(facit.gameLimit)), ...rest];
    }
    case 'compare': {
      if (task.exercise !== 'compare') return [];
      const { you, partner, P } = facit;
      if (facit.dd) return compareFromPool(task, facit, facit.dd);
      const out = [
        ...methodLines(facit),
        TEXT.pHand(TEXT.you, pParts(task.hands.S, you, task.trump), pointsText(you.p)),
        TEXT.pHand(TEXT.partner, pParts(task.hands.N, partner, task.trump), pointsText(partner.p)),
        TEXT.decisionFacit(pointsText(you.p), pointsText(partner.p), pointsText(P), TEXT.decisions[facit.decision].toLowerCase()),
        TEXT.compareRight(TEXT.methods[facit.right]),
      ];
      // Hvad den forkerte metode overså: fordelingen (trumflængde og korthed) og honnørernes værdi i P, eller Zars
      // længde og kontroller over for P's trumflængde og korthed.
      const dist = signedText(you.trump + you.shortness + partner.trump + partner.shortness);
      if (facit.right === 'zar') {
        const adj = signedText(you.honors + partner.honors - hcpOf(task.hands.S) - hcpOf(task.hands.N));
        const explain = facit.hcp.decision === 'game' ? TEXT.hcpTooHigh : TEXT.hcpTooLow;
        out.push(explain(dist, adj, facit.hcp.total, pointsText(P)));
      } else {
        const explain = facit.zar.decision === 'game' ? TEXT.zarTooHigh : TEXT.zarTooLow;
        out.push(explain(facit.zarLength, facit.zarControls, dist));
      }
      return out;
    }
    case 'strain': {
      if (facit.strain === 'major' && facit.trumps !== null && task.exercise === 'strain' && task.trump !== null) {
        return [TEXT.strainMajor(gameIn(task.trump), facit.trumps, formatDecimal(facit.gain!, 1))];
      }
      const [lo, hi] = P_MODEL.sans.stoppere.hcp;
      const { k, n } = naturalFrequency(notrumpChance(4) ?? 0);
      return [TEXT.strainNotrump(lo, hi, k, n)];
    }
  }
}

/** Svaret i ord, til linjen "Dit svar". */
export function answerText(task: HandTask, answer: HandAnswer): string {
  switch (answer.exercise) {
    case 'open':
      return answer.call === 'open' ? TEXT.normal.open.open : TEXT.normal.open.pass;
    case 'invite':
      return task.exercise === 'invite' ? callLabel(task.raekke, task.trump === null ? 'NT' : task.trump === 0 ? 'S' : 'H', answer.call) : '';
    case 'add':
      return (task.model === 'normal' ? TEXT.normal.terms : TEXT.terms)[answer.terms];
    case 'decision':
    case 'form':
      return TEXT.decisions[answer.decision];
    case 'compare':
      return TEXT.methods[answer.method];
    case 'strain':
      return answer.strain === 'notrump' ? '3NT' : gameIn(strainSuit(task));
    default:
      return pointsText(answer.points);
  }
}

interface FacitProps {
  task: HandTask;
  answer: HandAnswer;
  graded: Graded;
  onNext(): void;
  /** Åbner skærmen "Hvilken model?" fra facit i opgave 4 (SPEC-modelvalg.md); uden den vises knappen ikke. */
  onModel?(): void;
}

/** Facit: rigtigt eller forkert, dit svar, begrundelsen, chancen som naturlig frekvens og regnskabet. */
export function Facit({ task, answer, graded, onNext, onModel }: FacitProps) {
  const facit = facitOf(task);
  const title = graded.right ? (graded.inTime ? TEXT.right : TEXT.rightSlow) : TEXT.wrong;
  let count = null;
  if ('model' in facit) {
    if (facit.exercise === 'decision') count = <NormalRegnskab count={facit.count} both />;
    else if (facit.exercise === 'distribution') count = <NormalRegnskab count={facit.count} />;
  } else if (facit.exercise === 'decision' || facit.exercise === 'form' || facit.exercise === 'compare') {
    count = <Regnskab you={facit.you} partner={facit.partner} total={{ P: facit.P, tricks: facit.tricks }} />;
  }
  else if (facit.exercise === 'distribution' || facit.exercise === 'wasted') count = <Regnskab you={facit.you} />;
  return (
    <div className="task cols">
      <section className={`feedback ${graded.right ? 'ok' : 'bad'}`} aria-label={TEXT.facit}>
        <div className="with-info">
          <p className="feedback-title">
            {title} · {TEXT.gained(graded.xp)}
          </p>
          <Info topic={TEXT.facit}>{task.model === 'normal' ? TEXT.normal.help.facit : TEXT.help.facit}</Info>
        </div>
        <p className="he-note">
          <SuitText text={TEXT.yourAnswer(answerText(task, answer))} />
        </p>
        {facitSentences(task).map((sentence) => (
          <p key={sentence} className="he-facit-line">
            <SuitText text={sentence} />
          </p>
        ))}
        {onModel && task.exercise === 'decision' && (
          <button type="button" className="btn small-btn" onClick={onModel}>
            {TEXT.whichModel}
          </button>
        )}
        <button type="button" className="btn primary wide" onClick={onNext}>
          {TEXT.next}
        </button>
      </section>
      {count}
    </div>
  );
}
