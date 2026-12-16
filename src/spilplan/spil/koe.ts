import type { KortVaerdi, SolveBoardSpoergsmaal } from '../dds/dds';
import type { Loeser } from './spil';

/**
 * Én DDS-arbejder tager ét spørgsmål ad gangen (SPEC-spilplan-v2.md, trin 3). Modspillets træk er `hoej` og går forud for
 * bedømmelsen af brugerens kort (`lav`), så spillet aldrig venter på bedømmelsen længere end ét spørgsmål.
 */
interface Job {
  sp: SolveBoardSpoergsmaal;
  ok(v: KortVaerdi[]): void;
  fejl(e: Error): void;
}

export interface Koe {
  hoej: Loeser;
  lav: Loeser;
  /** Kaster de ventende lave spørgsmål væk (afbrudt spil). */
  afbryd(): void;
}

export function lavKoe(grund: Loeser): Koe {
  const hoej: Job[] = [];
  const lav: Job[] = [];
  let koerer = false;
  async function pump() {
    if (koerer) return;
    koerer = true;
    while (hoej.length > 0 || lav.length > 0) {
      const j = (hoej.shift() ?? lav.shift())!;
      try {
        j.ok(await grund(j.sp));
      } catch (e) {
        j.fejl(e instanceof Error ? e : new Error(String(e)));
      }
    }
    koerer = false;
  }
  const kald =
    (liste: Job[]): Loeser =>
    (sp) =>
      new Promise((ok, fejl) => {
        liste.push({ sp, ok, fejl });
        void pump();
      });
  return {
    hoej: kald(hoej),
    lav: kald(lav),
    afbryd: () => {
      for (const j of lav.splice(0)) j.fejl(new Error('afbrudt'));
    },
  };
}
