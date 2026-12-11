"""Kontrollen af puljen (SPEC-haandevaluering-v2.md, G1, accepttest 3). Køres efter byg_dd_pulje.py.

    python tools/haandevaluering/kontrol.py        regner alle stik i dd-pulje.json igen og skriver raa/kontrol.json

Puljen blev bygget med DDS' tabel (calc_dd_table). Her regnes hvert tal igen med en anden indgang i DDS, solve_board:
Nord som spilfører med Øst i udspil og Syd som spilfører med Vest i udspil; spilførerens stik er 13 minus modspillets
bedste, og det bedste af de to er facit. Kørslen slutter med kode 1, hvis et tal afviger.
"""
import json
import sys
from pathlib import Path

HER = Path(__file__).resolve().parent
sys.path.insert(0, str(HER.parent / "udspil"))
from endplay.dds import solve_board  # noqa: E402
from endplay.types import Deal, Denom, Player  # noqa: E402

PULJE = HER.parent.parent / "src" / "haandevaluering" / "content" / "dd-pulje.json"
UD = HER / "raa" / "kontrol.json"


def stik(x: dict, spilfoerer: Player, udspil: Player) -> int:
    d = Deal.from_pbn("N:" + " ".join([x["nord"], x["oest"], x["syd"], x["vest"]]))
    d.trump = Denom.spades if x["trumf"] == "S" else Denom.hearts
    d.first = udspil
    return 13 - max(score for _, score in solve_board(d))


def main() -> int:
    pulje = json.loads(PULJE.read_text(encoding="utf-8"))["fordelinger"]
    afvigelser = []
    for x in pulje:
        v = max(stik(x, Player.north, Player.east), stik(x, Player.south, Player.west))
        if v != x["stik"]:
            afvigelser.append({"id": x["id"], "pulje": x["stik"], "igen": v})
    UD.write_text(json.dumps({"kontrolleret": len(pulje), "afvigelser": afvigelser}, indent=1) + "\n", encoding="utf-8")
    print(f"{len(pulje)} par kontrolleret, {len(afvigelser)} afvigelser")
    return 1 if afvigelser else 0


if __name__ == "__main__":
    sys.exit(main())
