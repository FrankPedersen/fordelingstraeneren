"""Uafhængig kontrol af src/spilplan/content/teknikker.json (SPEC-avancerede-teknikker.md, trin 1, accepttest 1) med
endplays solve_board (DDS i Python), som testen src/spilplan/teknikker/teknikker.test.ts kontrollerer med wasm:

    python tools/spilplan/teknikker_kontrol.py

Slutter med kode 1, hvis en stilling ikke har præcis de nøglefarver og det stiktal, filen siger. endplay samler ligeværdige
kort (fx spar 9 og 8), så nøglekortene sammenlignes pr. farve."""
import json, sys
from pathlib import Path
from endplay.types import Deal, Player, Denom
from endplay.dds import solve_board

fil = Path(__file__).resolve().parents[2] / "src/spilplan/content/teknikker.json"
data = json.loads(fil.read_text(encoding="utf8"))
nm = lambda c: "SHDC"[int(c.suit)] + c.rank.abbr
fejl = 0
for p in data["stillinger"]:
    deal = Deal.from_pbn(p["pbn"])
    deal.trump = Denom.nt if p["trumf"] == "NT" else Denom.find(p["trumf"])
    deal.first = Player.south
    v = {nm(c): t for c, t in solve_board(deal)}
    bedste = max(v.values())
    farver = {k[0] for k, t in v.items() if t == bedste}
    forventet = {k[0] for k in p["noegle"]}
    ok = bedste == p["kraev"] and farver == forventet and any(t < bedste for t in v.values())
    print(("ok  " if ok else "FEJL"), p["id"], p["pbn"], v)
    fejl += 0 if ok else 1
sys.exit(1 if fejl else 0)
