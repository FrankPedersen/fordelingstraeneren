"""Kontrollen af puljen (SPEC-haandevaluering-v2.md, G1, accepttest 3). Køres efter byg_dd_pulje.py.

    python tools/haandevaluering/kontrol.py        regner hvert sjette par i begge puljer igen og skriver raa/kontrol.json

Puljen blev bygget med DDS' `solve_board` (Nord og Syd som spilfører). Her regnes fordelingen af stik igen for hvert sjette
par (id'et i sorteret rækkefølge) med en anden indgang i DDS, tabellen `calc_dd_table`, i alle 50 Øst-Vest-fordelinger, som
genskabes fra deres seeds. Kørslen slutter med kode 1, hvis en fordeling afviger.
"""
import json
import sys
from multiprocessing import Pool
from pathlib import Path

HER = Path(__file__).resolve().parent
sys.path.insert(0, str(HER.parent / "udspil"))
sys.path.insert(0, str(HER))

from byg_dd_pulje import FORDELINGER, oest_vest  # noqa: E402
from dds import fra_pbn, pbn_haand  # noqa: E402

INDHOLD = HER.parent.parent / "src" / "haandevaluering" / "content"
PULJER = {"pulje": INDHOLD / "dd-pulje.json", "sammenlign": INDHOLD / "dd-sammenlign.json"}
UD = HER / "raa" / "kontrol.json"
HVER = 6


def igen(x: dict) -> list:
    from endplay.dds import calc_dd_table
    from endplay.types import Deal, Denom, Player

    nord, syd = fra_pbn(x["nord"]), fra_pbn(x["syd"])
    denom = Denom.spades if x["trumf"] == "S" else Denom.hearts
    antal = [0] * 14
    for k in range(FORDELINGER):
        oest, vest = oest_vest(f"{x['id']}:{k}", nord, syd)
        t = calc_dd_table(Deal.from_pbn("N:" + " ".join(pbn_haand(h) for h in (nord, oest, syd, vest))))
        antal[max(t[denom, Player.north], t[denom, Player.south])] += 1
    return antal


def main() -> int:
    resultat = {}
    ialt = 0
    with Pool() as pool:
        for navn, fil in PULJER.items():
            pulje = json.loads(fil.read_text(encoding="utf-8"))["fordelinger"]
            udvalg = pulje[::HVER]
            igen_ = pool.map(igen, udvalg, chunksize=2)
            afv = [{"id": x["id"], "pulje": x["fordeling"], "igen": r} for x, r in zip(udvalg, igen_) if x["fordeling"] != r]
            resultat[navn] = {"pulje": len(pulje), "kontrolleret": [x["id"] for x in udvalg], "afvigelser": afv}
            ialt += len(afv)
            print(f"{navn}: {len(udvalg)} par kontrolleret (hvert {HVER}.), {len(afv)} afvigelser")
    UD.write_text(json.dumps(resultat, indent=1) + "\n", encoding="utf-8")
    return 1 if ialt else 0


if __name__ == "__main__":
    sys.exit(main())
