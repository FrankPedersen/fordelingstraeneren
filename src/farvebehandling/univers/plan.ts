import { rankFromSymbol, type Rank } from '../model/cards';
import type { LineStep } from '../solver/lines';
import type { Hand } from '../play/play';

/** Et trin i en plan (formatet står i `situationer.ts`). */
export interface Trin {
  fra: Hand;
  /** Udspillet: et bestemt kort eller et lille. */
  ud: Rank | 'lille';
  /** 3. håndens kort, når 2. hånd lægger lavt; null er et lille kort. */
  til: Rank | null;
  /** Lægger 2. hånd en honnør (over udspillet): tages den med det højeste kort? Ellers løber udspillet. */
  daek: boolean;
  /** Tages 2. hånds honnør med det billigste kort, der slår den, og dukkes, når intet kan (damen over knægten)? */
  billigst?: boolean;
  /** Kun, når modspilleren efter 3. hånd har vist renonce; ellers springes trinet over. */
  vedRenonce?: boolean;
}

export function planen(plan: string): Trin[] {
  return plan.split(',').map((del) => {
    const m = /^([NS])(?:=([AKQJT2-9])|>([AKQJT-]))([!*?]?)$/.exec(del);
    if (!m) throw new Error(`Ukendt trin: ${del}`);
    const fra = m[1] as Hand;
    if (m[2]) return { fra, ud: rankFromSymbol(m[2]), til: null, daek: m[4] === '!' };
    return { fra, ud: 'lille', til: m[3] === '-' ? null : rankFromSymbol(m[3]), daek: m[4] === '!', billigst: m[4] === '*' || m[4] === '?', vedRenonce: m[4] === '?' };
  });
}

const SYMBOL: Record<number, string> = { 14: 'A', 13: 'K', 12: 'Q', 11: 'J', 10: 'T' };
const symbol = (r: Rank) => SYMBOL[r] ?? String(r);

/** Planen i løserens linjeformat. */
export function linjen(plan: string): LineStep[] {
  return planen(plan).map((s) => ({
    leadFrom: s.fra,
    card: s.ud === 'lille' ? 'low' : symbol(s.ud),
    third: { ifSecondPlays: 'low', play: s.til === null ? 'low' : symbol(s.til), else: s.daek ? 'high' : s.billigst ? 'cover' : 'low' },
  }));
}
