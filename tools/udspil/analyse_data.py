"""Tallene til analysetrinene i Find udspillet (docs/specs/SPEC-analysetrin-og-taet-paa.md). Ingen DDS.

    python tools/udspil/analyse_data.py        skriver src/modspil/content/udspil/analyse.json

Pr. situation: `laengder` er makkers (Østs) samlede antal kort i ♠, ♥, ♦ og ♣ over opgavens fordelinger (samme
rækkefølge som datasættets opgaver), og `tolvPlus` er andelen i procent af alle fordelinger, hvor makker har 12 hp
eller mere. Filen rettes aldrig i hånden.
"""
import json
from pathlib import Path

from dealer import fordeling

ROD = Path(__file__).resolve().parents[2]
RAA = ROD / "tools" / "udspil" / "raa"
APP = ROD / "src" / "modspil" / "content" / "udspil"


def hp(haand: list) -> int:
    return sum(max(0, kort % 13 - 8) for kort in haand)


def situation(sid: str) -> dict:
    raa = json.loads((RAA / f"{sid}.json").read_text(encoding="utf-8"))
    app = json.loads((APP / f"{sid}.json").read_text(encoding="utf-8"))
    assert [o["seed"] for o in raa["opgaver"]] == [o["seed"] for o in app["opgaver"]], sid
    laengder, tolv, ialt = [], 0, 0
    for o in raa["opgaver"]:
        antal = [0, 0, 0, 0]
        for seed in o["fordelinger"]:
            oest = fordeling(o["vest"], seed)["E"]
            for kort in oest:
                antal[kort // 13] += 1
            tolv += hp(oest) >= 12
            ialt += 1
        laengder.append(antal)
    return {"fordelinger": len(raa["opgaver"][0]["fordelinger"]), "tolvPlus": round(100 * tolv / ialt), "laengder": laengder}


def main() -> None:
    ider = [s["id"] for s in json.loads((APP / "situationer.json").read_text(encoding="utf-8"))["situationer"]]
    linjer = []
    for sid in ider:
        d = situation(sid)
        print(sid, d["fordelinger"], d["tolvPlus"], flush=True)
        linjer.append(f"{json.dumps(sid)}:{json.dumps(d, separators=(',', ':'))}")
    (APP / "analyse.json").write_text("{\n" + ",\n".join(linjer) + "\n}\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
