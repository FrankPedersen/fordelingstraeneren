"""Spillene til "Dagens spil" (docs/specs/SPEC-dagens-spil.md).

Skriver public/dagens.json: ét 3NT-spil pr. dag fra startdatoen. Filen rettes aldrig i hånden.

    tools/udspil/.venv/bin/python tools/spilplan/dagens.py            (skriver filen; 1-2 timer på 4 kerner)
    tools/udspil/.venv/bin/python tools/spilplan/dagens.py --tjek     (genregner de første 20 og sammenligner)

Et spil kommer med, når: Syd har 15-17 hp og jævn hånd, Nord-Syd 25-27 hp, Nord ingen 4-farve i major, højst 8 topstik,
udspillet er entydigt, 9 stik kan vindes dobbeltdummy på mindst 70 % af 40 omblandede modhænder, og en spilfører, der
ikke ser modhænderne (vælger kort efter snittet over 20 gættede fordelinger), får 9 stik mod dobbeltdummy-modspil.
"""
import argparse
import json
import random
from multiprocessing import Pool
from pathlib import Path

from endplay.dds import solve_board
from endplay.types import Card, Deal, Denom, Player

UD = Path(__file__).resolve().parents[2] / "public/dagens.json"
START = "2026-12-23"
ANTAL = 400
SEED = 20261223
R = "AKQJT98765432"
FARVER = "SHDC"
P = "NESW"
SPILLER = [Player.north, Player.east, Player.south, Player.west]


def hp(h):
    return sum({"A": 4, "K": 3, "Q": 2, "J": 1}.get(c[1], 0) for c in h)


def farve(h, f):
    return sorted((c for c in h if c[0] == f), key=lambda c: R.index(c[1]))


def jaevn(h):
    l = sorted(len(farve(h, f)) for f in FARVER)
    return l[0] >= 2 and l.count(2) <= 1 and l[3] <= 5


def pbn(h):
    return "N:" + " ".join(".".join("".join(c[1] for c in farve(h[p], f)) for f in FARVER) for p in P)


def udspil(h):
    """Vests udspil, kun når der ikke er tvivl: én længste farve; top af tre i træk (eller brudt), ellers 4. højeste.
    None ved to honnører i træk eller en indre sekvens, hvor aftalerne er forskellige."""
    laengder = {f: len(farve(h, f)) for f in FARVER}
    lang = max(laengder.values())
    if list(laengder.values()).count(lang) != 1:
        return None
    k = farve(h, max(laengder, key=laengder.get))
    v = [14 - R.index(c[1]) for c in k]  # es 14
    top, anden, tredje = v[0], v[1], v[2]
    to = top >= 11 and anden == top - 1
    if (top >= 10 and anden == top - 1 and tredje == top - 2) or (to and tredje == top - 3):
        return None if top == 14 else k[0]  # E K D / E K B: kongen eller esset efter aftalen
    if to:
        return None
    if anden >= 9 and anden == tredje + 1:  # indre sekvens (E B 10, K B 10, D 10 9 …)
        return None
    if anden >= 10 and anden == tredje + 2 and top > anden + 1:  # E B 9, K 10 8 …
        return None
    return k[3]


def ns_tricks(h, lead):
    g = Deal(pbn(h))
    g.trump = Denom.nt
    g.first = Player.west
    g.play(Card(lead[0] + lead[1]))
    return max(t for _, t in solve_board(g))


def kort(c):
    return "SHDC"["♠♥♦♣".index(c.suit.abbr)] + c.rank.abbr


def loes(haender, leder, stik):
    """{kort: stik til den, der er i tur} i stillingen; `haender` er uden kortene i stikket."""
    fuld = {p: list(haender[p]) for p in P}
    for i, c in enumerate(stik):
        fuld[P[(P.index(leder) + i) % 4]].append(c)
    d = Deal(pbn(fuld))
    d.trump = Denom.nt
    d.first = SPILLER[P.index(leder)]
    for c in stik:
        d.play(Card(c))
    return {kort(c): t for c, t in solve_board(d)}


def vinder(leder, stik):
    bedst = min((i for i, c in enumerate(stik) if c[0] == stik[0][0]), key=lambda i: R.index(stik[i][1]))
    return P[(P.index(leder) + bedst) % 4]


def uden_kig(h, lead, rng, n=20):
    """Nord-Syds stik, når de vælger uden at se modhænderne: hvert kort er det bedste i snit over n gættede fordelinger."""
    haender = {p: list(h[p]) for p in P}
    haender["W"].remove(lead)
    leder, stik, ns = "W", [lead], 0
    renonce = {p: set() for p in P}
    while True:
        p = P[(P.index(leder) + len(stik)) % 4]
        hand = haender[p]
        lov = [c for c in hand if stik and c[0] == stik[0][0]] or hand
        if stik and lov is hand:
            renonce[p].add(stik[0][0])
        if len(lov) == 1:
            c = lov[0]
        elif p in "EW":
            res = loes(haender, leder, stik)
            c = max(lov, key=lambda x: (res[x], R.index(x[1])))
        else:
            ukendt = haender["E"] + haender["W"]
            sum_ = dict.fromkeys(lov, 0)
            lavet = dict.fromkeys(lov, 0)
            faaet = 0
            for _ in range(400):
                if faaet == n:
                    break
                rng.shuffle(ukendt)
                e, w = ukendt[: len(haender["E"])], ukendt[len(haender["E"]) :]
                if any(x[0] in renonce["E"] for x in e) or any(x[0] in renonce["W"] for x in w):
                    continue
                faaet += 1
                res = loes(dict(haender, E=e, W=w), leder, stik)
                for x in lov:
                    sum_[x] += res[x]
                    lavet[x] += ns + res[x] >= 9
            c = max(lov, key=lambda x: (lavet[x], sum_[x], R.index(x[1])))
        hand.remove(c)
        stik.append(c)
        if len(stik) == 4:
            w = vinder(leder, stik)
            ns += w in "NS"
            leder, stik = w, []
            if not haender[w]:
                return ns


def kandidat(nr):
    """Spil nummer `nr` i den faste række, eller None."""
    rng = random.Random(SEED * 1_000_003 + nr)
    bunke = [f + r for f in FARVER for r in R]
    rng.shuffle(bunke)
    h = {p: bunke[i * 13 : (i + 1) * 13] for i, p in enumerate(P)}
    if not (15 <= hp(h["S"]) <= 17 and 25 <= hp(h["S"]) + hp(h["N"]) <= 27 and jaevn(h["S"]) and jaevn(h["N"])):
        return None
    if len(farve(h["N"], "S")) >= 4 or len(farve(h["N"], "H")) >= 4 or topstik(h) > 8:
        return None
    lead = udspil(h["W"])
    if lead is None or ns_tricks(h, lead) < 9:
        return None
    ew = h["E"] + [c for c in h["W"] if c != lead]
    vundet = 0
    for _ in range(40):
        rng.shuffle(ew)
        vundet += ns_tricks(dict(h, W=[lead] + ew[:12], E=ew[12:]), lead) >= 9
    if vundet < 28 or uden_kig(h, lead, rng) < 9:
        return None
    return {"pbn": pbn(h), "udspil": lead}


def topstik(h):
    i_alt = 0
    for f in FARVER:
        a, b = farve(h["N"], f), farve(h["S"], f)
        vore = {c[1] for c in a + b}
        n = 0
        for r in R:
            if r not in vore:
                break
            n += 1
        i_alt += min(n, max(len(a), len(b)))
    return i_alt


def byg(antal):
    spil, nr = [], 0
    with Pool() as pool:
        for s in pool.imap(kandidat, iter(lambda c=iter(range(10**9)): next(c), None), chunksize=50):
            if s:
                spil.append(s)
                if len(spil) % 20 == 0:
                    print(len(spil), flush=True)
                if len(spil) == antal:
                    break
    return spil


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--antal", type=int, default=ANTAL)
    a.add_argument("--tjek", action="store_true")
    arg = a.parse_args()
    if arg.tjek:
        gemt = json.loads(UD.read_text())["spil"][:20]
        assert byg(20) == gemt, "public/dagens.json er ikke, som den ville blive bygget nu"
        print("ok")
    else:
        spil = byg(arg.antal)
        UD.write_text('{"start":"%s","spil":[\n%s\n]}\n' % (START, ",\n".join(json.dumps(s, separators=(",", ":")) for s in spil)))
        print("skrevet", len(spil))
