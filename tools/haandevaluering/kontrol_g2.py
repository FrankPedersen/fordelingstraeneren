"""Kontrol af G2-puljen: hver sjette post regnes igen med en anden DDS-indgang (calc_dd_table) og sammenlignes.

    python tools/haandevaluering/kontrol_g2.py        skriver tools/haandevaluering/raa/kontrol-g2.json

Makker- og Øst-Vest-hænderne trækkes med samme seedede regler som `byg_g2_pulje.py` (importeret), men stikkene kommer fra
`calc_dd_table` (alle fire spillere og alle trumffarver i ét kald) i stedet for `solve_board`.
"""
import json
import random
import sys
from pathlib import Path

HER = Path(__file__).resolve().parent
sys.path.insert(0, str(HER))
sys.path.insert(0, str(HER.parent / "udspil"))

import byg_g2_pulje as b  # noqa: E402
from dds import pbn_haand  # noqa: E402

PULJE = b.UD
UD = HER / "raa" / "kontrol-g2.json"


def stik_tabel(id_, raekke, aabner, trumf):
    from endplay.dds import calc_dd_table
    from endplay.types import Deal, Denom, Player

    rest = [c for c in range(52) if c not in aabner]
    rng = random.Random(f"{id_}:makker")
    antal = [0] * 14
    gjort = 0
    while gjort < b.MAKKERE:
        rng.shuffle(rest)
        makker = sorted(rest[:13])
        if not b.makker_passer(raekke, trumf, makker):
            continue
        gjort += 1
        andre = rest[13:]
        for k in range(b.OEST_VEST):
            r2 = random.Random(f"{id_}:{gjort}:{k}")
            a = list(andre)
            r2.shuffle(a)
            oest, vest = sorted(a[:13]), sorted(a[13:])
            d = Deal.from_pbn("N:" + " ".join(pbn_haand(h) for h in (makker, oest, aabner, vest)))
            t = calc_dd_table(d)
            denom = Denom.nt if trumf == "NT" else (Denom.spades if trumf == "S" else Denom.hearts)
            antal[max(t[denom, Player.north], t[denom, Player.south])] += 1
    return antal


def main():
    from dds import fra_pbn

    poster = json.loads(PULJE.read_text(encoding="utf-8"))["poster"]
    kontrolleret, afvigelser = [], []
    for i, p in enumerate(poster):
        if i % 6:
            continue
        kontrolleret.append(p["id"])
        if stik_tabel(p["id"], p["raekke"], fra_pbn(p["aabner"]), p["trumf"]) != p["fordeling"]:
            afvigelser.append(p["id"])
    UD.write_text(json.dumps({"kontrolleret": kontrolleret, "afvigelser": afvigelser}, indent=1), encoding="utf-8")
    print(f"{len(kontrolleret)} poster kontrolleret (hver 6.), {len(afvigelser)} afvigelser")


if __name__ == "__main__":
    main()
