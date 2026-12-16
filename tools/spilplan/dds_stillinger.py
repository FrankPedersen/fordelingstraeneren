"""Facit til src/spilplan/dds/dds.test.ts (SPEC-spilplan-v2.md, trin 1): 200 tilfældige stillinger midt i spillet med
endplays solve_board (DDS i Python). Køres med tools/udspil/.venv:

    python tools/spilplan/dds_stillinger.py src/spilplan/dds/endplay-stillinger.json
"""
import json, random, sys
from endplay.types import Deal, Player, Denom
from endplay.dds import solve_board
R="23456789TJQKA"; rng=random.Random(20261216)
def pbn_random():
    cards=[(s,r) for s in range(4) for r in range(13)]; rng.shuffle(cards)
    hands=[[[] for _ in range(4)] for _ in range(4)]
    for i,(s,r) in enumerate(cards): hands[i//13][s].append(r)
    return "N:"+" ".join(".".join("".join(R[r] for r in sorted(h,reverse=True)) for h in hs) for hs in hands)
def nm(c): return "SHDC"[int(c.suit)]+c.rank.abbr
out=[]
while len(out)<200:
    deal=Deal.from_pbn(pbn_random()); trump=rng.choice(list(Denom)); deal.trump=trump
    deal.first=rng.choice(list(Player))
    try:
        for _ in range(rng.randrange(0,44)):
            hand=list(deal.curhand)
            if deal.curtrick:
                led=deal.curtrick[0].suit; f=[c for c in hand if c.suit==led]; hand=f or hand
            deal.play(rng.choice(hand))
    except Exception as e:
        continue
    if all(len(list(deal[p]))==0 for p in Player): continue
    stik=[nm(c) for c in deal.curtrick]
    vals={nm(c):t for c,t in solve_board(deal)}
    out.append({"pbn":deal.to_pbn(),"trumf":"NT" if trump==Denom.nt else "SHDC"[int(trump)],
        "udspiller":"NESW"[int(deal.first)],"stik":stik,"vaerdier":vals})
json.dump(out,open(sys.argv[1],"w"))
print(len(out), out[0]); 
