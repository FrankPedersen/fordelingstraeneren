import { dayOf } from '../../engine/dates';
import { formatInt } from '../../engine/format';
import type { Saved } from '../../engine/storage';
import { streakOn } from '../../engine/streak';
import { GRADES, GRADE_LABEL, type Grade } from '../../domain/patterns';
import { tx } from '../../i18n';
import { isRoomOpen, palaceOf } from '../../memory/palace';
import { Info, InfoList } from '../../ui/Info';
import { Ramme, SPALTE, SPALTER } from '../../ui/Ramme';
import { Tandhjul } from '../../ui/Tandhjul';
import { dueItemKeys, gradeProgress, gradeProgressOf, newPatternsToday } from '../progression';
import { DISTRIBUTION_TRACK, GROUPS, TRACK_ITEMS, type Both, type TrackItem } from '../tracks';

interface DistributionScreenProps {
  saved: Saved;
  onStart(): void;
  /** Vælg niveau: en session med fire opgaver af ét niveau (grad). */
  onStartLevel(grade: Grade): void;
  onPalace(): void;
  onAlbum(): void;
  onClub(): void;
  onCurves(): void;
  onSettings(): void;
  /** Menupunkterne; standard er fordelingssporets punkter i `tracks.ts`. */
  items?: readonly TrackItem[];
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * Fordelingssporets egen skærm (SPEC-forside-spor.md): fordelingssporets elementer med samme indhold og i samme
 * rækkefølge, som de stod på forsiden før: streak og XP, jokeren, niveauet, I dag, Start dagens session og menupunkterne.
 */
export function DistributionScreen({ saved, onStart, onStartLevel, onPalace, onAlbum, onClub, onCurves, onSettings, items = TRACK_ITEMS }: DistributionScreenProps) {
  const today = dayOf(Date.now(), saved.settings.dayStartsAtHour);
  const streak = streakOn(saved.streak, today);
  const progress = gradeProgress(saved);
  const stations = palaceOf(saved).stations.filter((s) => isRoomOpen(s.room, progress.level));
  const named = stations.filter((s) => s.name.trim()).length;
  const due = dueItemKeys(saved, today).length;
  const fresh = newPatternsToday(saved, today);
  const doneToday = saved.streak.lastDay === today;
  const both = (b: Both) => tx(b.da, b.en);
  const counting = GROUPS.find((g) => g.id === 'counting')!;

  const screens: Record<string, (() => void) | undefined> = { palace: onPalace, album: onAlbum, club: onClub, curves: onCurves };
  const menu = items.filter((item) => item.track === DISTRIBUTION_TRACK && screens[item.screen]);

  return (
    <Ramme className={`screen ${SPALTER}`} skabelon="bred">
      <header className="screen-head">
        <span className="eyebrow">{both(counting.title)}</span>
      </header>
      <div>
        <div className="med-tandhjul">
          <div className="with-info">
            <h1 className="sidetitel">{tx('Fordeling', 'Distribution')}</h1>
            {/* Titlens ⓘ har sporet og de fire knapper nederst, der ikke står i et kort (../SPEC-navigation-og-layout.md, del 4). */}
            <Info topic={tx('Fordeling', 'Distribution')}>
              <InfoList
                topics={[
                  {
                    id: 'fordeling',
                    title: tx('Fordeling', 'Distribution'),
                    text: tx(
                      'Fordelingssporet: de 39 mønstre og deres hyppighed. Den daglige session tager ca. 5 minutter, og her finder du også huskepaladset, albummet, klubaftenen og kurverne.',
                      'The distribution track: the 39 patterns and how often they occur. The daily session takes about 5 minutes, and here you also find the memory palace, the album, the club evening and the charts.',
                    ),
                  },
                  ...menu.map((item) => ({ id: item.id, title: both(item.title), text: both(item.help) })),
                ]}
              />
            </Info>
          </div>
          <Tandhjul onClick={onSettings} />
        </div>
        <p className="muted">{tx('De 39 mønstre og deres hyppighed – fem minutter om dagen.', 'The 39 patterns and how often they occur – five minutes a day.')}</p>
      </div>

      {/* Fra 1000 px: talfelterne og jokeren ved siden af Niveau, I dag og knappen ved siden af de fire knapper. */}
      <div className={`${SPALTE.venstre} ${SPALTE.gruppe}`}>
        <section className="stats">
          <div className="stat">
            <span className="stat-value">{streak.current}</span>
            <span className="stat-label">{streak.current === 1 ? tx('dag i træk', 'day in a row') : tx('dage i træk', 'days in a row')}</span>
          </div>
          <div className="stat">
            <span className="stat-value">{formatInt(saved.xp)}</span>
            <span className="stat-label">XP</span>
          </div>
        </section>
        <div className="with-info">
          <p className="muted small">
            {streak.jokerUsedThisWeek
              ? tx('Ugens joker er brugt.', "This week's joker is used.")
              : tx('Ugens joker er klar til en glemt dag.', "This week's joker is ready for a missed day.")}{' '}
            {tx('Bedste streak:', 'Best streak:')} {saved.streak.best}.
          </p>
          <Info topic={tx('Streak og XP', 'Streak and XP')}>
            {tx(
              'Streak er antal dage i træk med en gennemført session; dagen skifter kl. 04. Én glemt dag pr. uge dækkes automatisk af ugens joker. XP: 10 for et rigtigt svar, mere for hurtige svar og for mange rigtige i træk (combo).',
              'Your streak is the number of days in a row with a completed session; the day changes at 04:00. One missed day per week is covered automatically by the weekly joker. XP: 10 for a right answer, more for fast answers and for long runs of right answers (combo).',
            )}
          </Info>
        </div>
      </div>

      <section className={`card ${SPALTE.hoejre}`}>
        <div className="with-info">
          <h2>
            {tx('Niveau', 'Level')} {progress.level} · {GRADE_LABEL[progress.grade]}
          </h2>
          <Info topic={tx('Niveau', 'Level')}>
            {tx(
              'Niveauet følger mønstrenes grader: almindelig, ualmindelig, sjælden, episk og legendarisk. Næste grad låses op, når alle emner i den nuværende grad står i kasse 3 eller højere i Leitner-systemet. Bjælken viser, hvor langt du er, og et nyt rum i huskepaladset åbner med niveauet.',
              'Your level follows the pattern grades: common, uncommon, rare, epic and legendary. The next grade unlocks when all items in the current grade are in box 3 or higher in the Leitner system. The bar shows how far you are, and a new room in the memory palace opens with each level.',
            )}
          </Info>
        </div>
        <div
          className="meter"
          role="meter"
          aria-label={tx('Emner i kasse 3 eller højere', 'Items in box 3 or higher')}
          aria-valuemin={0}
          aria-valuemax={progress.items}
          aria-valuenow={progress.itemsDone}
        >
          <span style={{ width: `${(progress.itemsDone / progress.items) * 100}%` }} />
        </div>
        <p className="muted small">
          {tx(
            `${progress.itemsDone} af ${progress.items} emner i kasse 3 eller højere · ${progress.introduced} af ${progress.patterns} mønstre introduceret`,
            `${progress.itemsDone} of ${progress.items} items in box 3 or higher · ${progress.introduced} of ${progress.patterns} patterns introduced`,
          )}
        </p>
        <p className="muted small">
          {tx(`Huskepalads: ${named} af ${stations.length} stationer navngivet.`, `Memory palace: ${named} of ${stations.length} stations named.`)}
        </p>
      </section>

      <div className="valg-raekke">
        <section className="card valg-kort valg-dag">
      {/* Kortets ⓘ har I dag og sessionen; knappen står i kortet uden ⓘ (../SPEC-navigation-og-layout.md, del 4). */}
      <div className="with-info">
        <h2>{tx('Dagens træning', "Today's training")}</h2>
        <Info topic={tx('Dagens træning', "Today's training")}>
          <InfoList
            topics={[
              {
                id: 'dagens-traening',
                title: tx('Dagens træning', "Today's training"),
                text: tx(
                  'Repetition er de emner, Leitner-systemet har sat til i dag, og der kommer højst 2 nye mønstre pr. dag. Et rigtigt og hurtigt svar flytter emnet en kasse op, så det kommer igen om 1, 2, 4, 8 eller 16 dage; et forkert svar sender det tilbage til kasse 1.',
                  'Review is the items the Leitner system has scheduled for today, and at most 2 new patterns arrive per day. A right and fast answer moves the item up one box, so it returns in 1, 2, 4, 8 or 16 days; a wrong answer sends it back to box 1.',
                ),
              },
              {
                id: 'sessionen',
                title: tx('Sessionen', 'The session'),
                text: tx(
                  'En session tager ca. 5 minutter: repetition, niveauøvelse, lynrunde, 13-sudoku og status. Timeren er blød, så opgaven, du er i gang med, gøres altid færdig, og dagen tæller i din streak, når sessionen er gennemført.',
                  'A session takes about 5 minutes: review, level practice, lightning round, 13-sudoku and status. The timer is soft, so the task you are working on is always finished, and the day counts in your streak when the session is complete.',
                ),
              },
            ]}
          />
        </Info>
      </div>
      <p className="valg-note">
        {tx('Den blandede repetition på tværs af dine aktive mønstre, ca. 5 minutter.', 'The mixed review across your active patterns, about 5 minutes.')}
      </p>
      <p>
        {due === 0
          ? tx('Ingen emner til repetition.', 'No items to review.')
          : tx(`${plural(due, 'emne', 'emner')} til repetition.`, `${plural(due, 'item', 'items')} to review.`)}
        {fresh > 0 && tx(` ${plural(fresh, 'nyt mønster venter', 'nye mønstre venter')}.`, ` ${plural(fresh, 'new pattern is waiting', 'new patterns are waiting')}.`)}
      </p>
      {doneToday && <p className="done">{tx('✓ Dagens session er gennemført.', "✓ Today's session is complete.")}</p>}
      <button type="button" className="btn primary wide" onClick={onStart}>
        {doneToday ? tx('Tag en ekstra session', 'Take an extra session') : tx('Start dagens træning', "Start today's training")}
      </button>
    </section>
        <section className="card valg-kort valg-niveau" aria-labelledby="valg-niveau-titel">
          <div className="with-info">
            <h2 id="valg-niveau-titel">{tx('Vælg et bestemt niveau', 'Choose a specific level')}</h2>
            <Info topic={tx('Vælg et bestemt niveau', 'Choose a specific level')}>
              {tx(
                'En session med fire opgaver af ét niveau, også et over dit eget. Svarene giver ingen XP og ingen streak og ændrer hverken dit niveau eller emnernes kasser. Dagens træning står til venstre.',
                'A session with four tasks of one level, also one above your own. The answers give no XP and no streak and change neither your level nor the boxes of your items. Today’s training is on the left.',
              )}
            </Info>
          </div>
          <p className="valg-note">{tx('Du kan gå direkte til et niveau uden at starte med niveau 1.', 'Jump straight to a level without starting at level 1.')}</p>
          <ul className="valg-liste">
            {GRADES.map((grade, i) => {
              const p = gradeProgressOf(saved, grade);
              const mine = grade === progress.grade;
              return (
                <li key={grade}>
                  <button
                    type="button"
                    className="btn wide valg-knap"
                    data-level={i + 1}
                    aria-label={tx(`Start Niveau ${i + 1}`, `Start Level ${i + 1}`)}
                    onClick={() => onStartLevel(grade)}
                  >
                    <span className="valg-tekst">
                      <strong>
                        {tx('Niveau', 'Level')} {i + 1} · {GRADE_LABEL[grade]}
                        {mine && <span className="valg-mark"> · {tx('Dit niveau', 'Your level')}</span>}
                      </strong>
                      <small>
                        {tx(`${p.introduced} af ${p.patterns} mønstre introduceret`, `${p.introduced} of ${p.patterns} patterns introduced`)}
                      </small>
                      <span className="meter" aria-hidden="true">
                        <span style={{ width: `${(p.itemsDone / p.items) * 100}%` }} />
                      </span>
                    </span>
                    <span className="valg-start" aria-hidden="true">
                      ▶
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      {menu.length > 0 && (
        <div className="valg-vaerktoej">
          {menu.map((item) => (
            <button
              key={item.id}
              type="button"
              className="btn valg-vaerktoej-knap"
              aria-label={both(item.title)}
              aria-describedby={item.sub ? `valg-sub-${item.id}` : undefined}
              onClick={screens[item.screen]}
            >
              <span>{both(item.title)}</span>
              {item.sub && <small id={`valg-sub-${item.id}`}>{both(item.sub)}</small>}
            </button>
          ))}
        </div>
      )}
    </Ramme>
  );
}
