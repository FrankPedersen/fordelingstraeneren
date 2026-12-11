"""Puljen til G2: makkers styrke ud fra meldingerne (SPEC-haandevaluering-v2-g2.md).

    python tools/haandevaluering/byg_g2_pulje.py                 skriver src/haandevaluering/content/dd-makker.json
    python tools/haandevaluering/byg_g2_pulje.py --pr-klasse 4   en lille prøve (kombineres med --ud)

Åbneren (Syd) har en hånd, der passer til åbningen i systemfilen (1M: 5+ i majoren og 12-19 hp; 1NT: jævn, 15-17 hp).
Makker (Nord) har meldt en af tre rækker: 1M-2M (6-9 hp, 3+ trumf), 1M-3M (10-12 hp, 4+ trumf) eller 1NT-2NT (8-9 hp,
jævn). Makkers hånd er ukendt: den trækkes 20 gange blandt de 39 kort, der er tilbage, og kun hænder, der passer til
meldingen, tæller. Til hver trækkes 5 Øst-Vest-fordelinger af de 26 kort, der er tilbage; Bo Haglunds DDS (endplay) giver
Nord-Syds stik i trumffarven (i sans: i NT). Hver post har altså 100 stik, og facit er frekvensen: holder udgangen (10 stik i
major, 9 i NT) i under 35 % (pas), over 65 % (udgang), og kun i 1M-2M også 35-65 % (invit, med 3M). Alt er seedet
(`g2:<række>:<n>`), så hver post kan regnes igen. Rækkefølgen er sorteret efter id.
"""
import argparse
import json
import random
import sys
from multiprocessing import Pool
from pathlib import Path

HER = Path(__file__).resolve().parent
REPO = HER.parent.parent
sys.path.insert(0, str(REPO / "tools" / "udspil"))

from dds import pbn_haand  # noqa: E402

UD = REPO / "src" / "haandevaluering" / "content" / "dd-makker.json"
HP = {12: 4, 11: 3, 10: 2, 9: 1}
MAKKERE = 20
OEST_VEST = 5

# række: (åbner hp, makker hp, trumf+ krav, klasser og antal pr. klasse)
RAEKKER = {
    "1M-2M": dict(aabner=(12, 19), makker=(6, 9), trumf=3, klasser={"pas": 12, "invit": 12, "udgang": 12}),
    "1M-3M": dict(aabner=(12, 19), makker=(10, 12), trumf=4, klasser={"pas": 12, "udgang": 12}),
    "1NT-2NT": dict(aabner=(15, 17), makker=(8, 9), trumf=0, klasser={"pas": 12, "udgang": 12}),
}


def hp(hand):
    return sum(HP.get(c % 13, 0) for c in hand)


def laengder(hand):
    return [sum(1 for c in hand if c // 13 == s) for s in range(4)]


def jaevn(hand):
    return sorted(laengder(hand), reverse=True) in ([4, 3, 3, 3], [4, 4, 3, 2], [5, 3, 3, 2])


def aabner_hand(raekke, n):
    """Den n'te kandidat: (åbnerens hånd, trumf) eller None, hvis den ikke passer til åbningen."""
    r = RAEKKER[raekke]
    rng = random.Random(f"g2:{raekke}:{n}")
    kort = list(range(52))
    rng.shuffle(kort)
    h = sorted(kort[:13])
    lo, hi = r["aabner"]
    if not lo <= hp(h) <= hi:
        return None
    if raekke == "1NT-2NT":
        return (h, "NT") if jaevn(h) else None
    l = laengder(h)
    s, he = l[0], l[1]
    if max(s, he) < 5:
        return None
    return (h, "S" if s > he else "H")


def makker_passer(raekke, trumf, h):
    r = RAEKKER[raekke]
    lo, hi = r["makker"]
    if not lo <= hp(h) <= hi:
        return False
    if raekke == "1NT-2NT":
        return jaevn(h)
    return laengder(h)[0 if trumf == "S" else 1] >= r["trumf"]


def stik(args):
    """Nord-Syds stik i trumffarven for hver af de 100 (makker, Øst-Vest)-fordelinger; 14 felter."""
    from endplay.dds import solve_board
    from endplay.types import Deal, Denom, Player

    id_, raekke, aabner, trumf = args
    rest = [c for c in range(52) if c not in aabner]
    rng = random.Random(f"{id_}:makker")
    antal = [0] * 14
    hp_sum = 0
    gjort = 0
    forsoeg = 0
    while gjort < MAKKERE:
        forsoeg += 1
        if forsoeg > 200000:
            return None
        rng.shuffle(rest)
        makker = sorted(rest[:13])
        if not makker_passer(raekke, trumf, makker):
            continue
        gjort += 1
        hp_sum += hp(makker)
        andre = rest[13:]
        for k in range(OEST_VEST):
            r2 = random.Random(f"{id_}:{gjort}:{k}")
            a = list(andre)
            r2.shuffle(a)
            oest, vest = sorted(a[:13]), sorted(a[13:])
            best = 0
            for udspil in (Player.east, Player.west):
                d = Deal.from_pbn("N:" + " ".join(pbn_haand(h) for h in (makker, oest, aabner, vest)))
                d.trump = Denom.nt if trumf == "NT" else (Denom.spades if trumf == "S" else Denom.hearts)
                d.first = udspil
                best = max(best, 13 - max(score for _, score in solve_board(d)))
            antal[best] += 1
    return antal, hp_sum / MAKKERE


def klasse(raekke, antal, trumf):
    krav = 9 if trumf == "NT" else 10
    andel = sum(antal[krav:]) / sum(antal)
    if andel < 0.35:
        return "pas"
    if andel > 0.65:
        return "udgang"
    return "invit" if raekke == "1M-2M" else None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pr-klasse", type=int, default=None, help="antal pr. klasse (prøve)")
    ap.add_argument("--ud", default=str(UD))
    a = ap.parse_args()
    poster = []
    with Pool() as pool:
        for raekke, r in RAEKKER.items():
            maal = {k: (a.pr_klasse or v) for k, v in r["klasser"].items()}
            tag = {k: 0 for k in maal}
            n = 0
            while any(tag[k] < maal[k] for k in maal) and n < 2_000_000:
                batch = []
                while len(batch) < 48 and n < 2_000_000:
                    n += 1
                    c = aabner_hand(raekke, n)
                    if c:
                        batch.append((f"g2:{raekke}:{n}", raekke, c[0], c[1]))
                for arg, res in zip(batch, pool.map(stik, batch)):
                    if res is None:
                        continue
                    antal, snit = res
                    k = klasse(raekke, antal, arg[3])
                    if k is None or k not in maal or tag[k] >= maal[k]:
                        continue
                    tag[k] += 1
                    poster.append(dict(id=arg[0], raekke=raekke, trumf=arg[3], aabner=pbn_haand(arg[2]),
                                       fordeling=antal, makkerHpSnit=round(snit, 2), klasse=k))
                print(raekke, tag, "kandidater", n, flush=True)
    poster.sort(key=lambda p: p["id"])
    Path(a.ud).write_text(json.dumps({"makkere": MAKKERE, "oestVest": OEST_VEST, "poster": poster}, ensure_ascii=False, indent=1), encoding="utf-8")
    print("skrevet:", a.ud, len(poster), "poster")


if __name__ == "__main__":
    main()
