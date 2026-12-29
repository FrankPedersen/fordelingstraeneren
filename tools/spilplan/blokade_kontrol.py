"""Kontrol af src/spilplan/content/blokade.json (docs/specs/SPEC-udspil-slem-og-blokader.md) med endplays DDS.

    python tools/spilplan/blokade_kontrol.py [--skriv] [--antal 40] [id ...]

Hver svarmulighed er en plan: de kort, Nord og Syd lægger, i rækkefølge pr. hånd. Planen bindes, modparten spiller
dobbeltdummy-bedst i mange tilfældige fordelinger, og når begge hænders kort i planen er brugt, løses resten med åbne
kort (som trumf_kontrol.py). I stedet for kort kan en mulighed være {"dyk": farve}: første gang spilførerne spiller
farven, lægges et lavt kort fra begge hænder. Facits plan skal holde kontrakten i mindst 75 % af fordelingerne; hver af de andre skal
holde i højst 75 % og gå ned mindst dobbelt så ofte. Et sikkerhedsspil (type "sikkerhed") koster kun noget i skæve
sidninger, så dér er kravet i stedet, at de andre holder mindst 8 procentpoint sjældnere (som rækkefølge af chancer i
travlt.py). Dér betyder "DJ+" mindst knægten.

Trumfkup og Morton's Fork (docs/specs/SPEC-trumfkup-og-mortons-fork.md): "start" er Vests kort, før valget står, og "traek"
er spilførernes kort i de næste stik, som er ens for alle planerne; de fulde stik gemmes som "forspil". "oest" er kort, Øst
har, og "oest_antal" Østs længde i trumf. Ved trumfkup er kravet 70 %, fordi det er den eneste chance. --skriv gemmer tallene og en fordeling til "Spil spillet selv"."""
import json, sys
from pathlib import Path
from endplay.types import Deal, Player, Denom, Card
from endplay.dds import solve_board
import trumf_kontrol as t

FIL = Path(__file__).resolve().parents[2] / "src/spilplan/content/blokade.json"


def dds(st):
    d = Deal(st.pbn_fuld())
    d.trump = Denom.nt if t.TRUMF == "-" else Denom.find(t.TRUMF)
    d.first = getattr(Player, t.NAVN[st.leader])
    for _, c in st.trick:
        d.play(Card(c))
    return {t.cn(c): n for c, n in solve_board(d)}


def dyk(farve):
    """Den første runde af farven gives væk: et lavt kort fra begge hænder, uanset hvilken hånd der er inde."""
    def f(st):
        if any(i % 4 == 0 and h in "NS" and c[0] == farve and i + 4 <= len(st.hist) for i, (h, c) in enumerate(st.hist)):
            return None
        h = st.turn()
        if h not in "NS" or not st.h[h][farve]:
            return []
        if not st.trick or st.trick[0][1][0] == farve:
            return [farve + max(st.h[h][farve], key=t.R.index)]
        return []
    return f


def sikkerhed(p):
    """En plan i én farve, hvor "DJ+" er mindst knægten: ligger der allerede et højere kort, lægges det laveste, der slår det, og
    ellers det laveste. Et kort i køen er brugt, når hånden har lagt lige så mange kort i farven. Med "traek" trækkes trumf først."""
    def f(st):
        if p.get("traek") and (st.h["E"][t.TRUMF] or st.h["W"][t.TRUMF]):
            return t.traek(st)
        h = st.turn()
        farve = next(c[0] for x in "NS" for c in p.get(x, []))
        brugt = {x: sum(q == x and c[0] == farve for q, c in st.hist) for x in "NS"}
        if all(brugt[x] >= len(p.get(x, [])) for x in "NS"):
            return None
        if h not in "NS" or brugt[h] >= len(p.get(h, [])):
            return []
        k = p[h][brugt[h]]
        mine = st.h[h][farve]
        if st.trick and st.trick[0][1][0] != farve or not mine:
            return []
        if k[1] not in mine:
            return [farve + mine[-1]]
        if len(k) == 3 and st.trick:
            top = min((c for _, c in st.trick if c[0] == farve), key=lambda c: t.R.index(c[1]))
            if t.R.index(top[1]) < t.R.index(k[1]):
                return [farve + ([x for x in mine if t.R.index(x) < t.R.index(top[1])] or mine)[-1]]
        return [k[:2]]
    return f


def mod_honnoerer(p):
    """Morton's Fork: trumfen trækkes, og kortet "mod" spilles fra Syd mod bordets K og D. Stikker Vest med esset, lægges et
    lavt kort fra bordet, ellers kongen. "foer" er Nords og Syds kort i første stik."""
    lille = p["mod"]
    farve = lille[0]

    def f(st):
        h = st.turn()
        if len(st.hist) < 4:
            return [p["foer"][h]] if h in "NS" else []
        if st.trick and st.trick[0][1] == lille:
            if h != "N":
                return []
            return [farve + (st.h["N"][farve][-1] if any(c == farve + "A" for _, c in st.trick) else "K")]
        if lille[1] not in st.h["S"][farve]:
            return None
        if h not in "NS":
            return []
        trumf = [t.TRUMF + c for c in st.h[h][t.TRUMF]]
        if st.trick:
            return trumf[:1] if h == "S" else trumf[-1:]
        if st.h["E"][t.TRUMF] or st.h["W"][t.TRUMF]:
            return trumf[:1]
        return [lille] if h == "S" else None

    return f


def kast_og_knib(p):
    """Nords og Syds kort i "foer" (det sidste er afkastet), og derefter knibning med damen fra bordet i farven "knib"."""
    farve, n = p["knib"], 4 * len(p["foer"]["N"])

    def f(st):
        h, nr = st.turn(), len(st.hist)
        if nr >= n + 4:
            return None
        if h not in "NS":
            return []
        if nr < n:
            return [p["foer"][h][nr // 4]]
        if h == "N":
            return [farve + st.h["N"][farve][-1]]
        return [farve + ("A" if any(c == farve + "K" for _, c in st.trick) else "Q")]

    return f


def plan(p):
    """Næste kort i håndens kø lægges, når det er lovligt; ellers vælges frit. Tomme køer: resten med åbne kort."""
    if "dyk" in p:
        return dyk(p["dyk"])
    if "mod" in p:
        return mod_honnoerer(p)
    if "knib" in p:
        return kast_og_knib(p)

    if any(c.endswith("+") for h in "NS" for c in p.get(h, [])):
        return sikkerhed(p)

    def f(st):
        # Trumfer Øst foran Syd, er det kortene, der bestemmer: Syd trumfer over, og resten løses med åbne kort.
        if any(h == "E" and c[0] == t.TRUMF and st.trick[0][0] in "NS" and st.trick[0][1][0] != t.TRUMF for h, c in st.trick):
            return None
        tilbage = {h: [c for c in p.get(h, []) if c[1] in st.h[h][c[0]]] for h in "NS"}
        if not (tilbage["N"] or tilbage["S"]):
            return None
        h = st.turn()
        if h in "NS" and tilbage[h] and tilbage[h][0] in st.legal():
            return [tilbage[h][0]]
        return []
    return f


t.dds = dds


def verden(spil, antal):
    """Fordelingerne; ved trumfkup kun dem, der passer til de viste stik."""
    if "start" not in spil:
        yield from t.fordelinger(spil, antal)
        return
    T, vests = spil["kontrakt"][1], spil["start"]
    fundet = 0
    for h in t.fordelinger({**spil, "udspil": vests[0], "vest": vests[1:]}, 10**9):
        oest = h["E"]
        if len(oest[T]) == spil["oest_antal"] and all(c[1] in oest[c[0]] for c in spil["oest_har"]) and all(
            len(oest[f]) >= sum(c[0] == f for c in vests) for f in {c[0] for c in vests}):
            fundet += 1
            yield h
            if fundet == antal:
                return


def begynd(spil, h):
    """Stillingen, hvor valget står. Efter Vests kort i "start" trækkes trumf som i "traek"; Øst bekender lavest og Vest kaster
    sit laveste kort i den længste farve."""
    st = t.St(h, "W", [], 0, []).play(spil["udspil"])
    if "start" not in spil:
        return st
    vests, koe = spil["start"][1:], {q: list(spil["traek"][q]) for q in "NS"}
    while vests or koe["N"] or koe["S"] or st.trick:
        q = st.turn()
        if q in "NS":
            st = st.play(koe[q].pop(0))
        elif q == "W" and not st.trick:
            st = st.play(vests.pop(0))
        else:
            f = st.trick[0][1][0]
            if not st.h[q][f]:
                f = max((x for x in t.S if x != t.TRUMF), key=lambda x: len(st.h[q][x]))
            st = st.play(f + st.h[q][f][-1])
    return st


def kontrol(spil, antal):
    t.TRUMF = "-" if spil["kontrakt"].endswith("NT") else spil["kontrakt"][1]
    t.KRAV = 6 + int(spil["kontrakt"][0])
    tal = [0] * len(spil["valg"])
    eksempel = None
    forspil = None
    for h in verden(spil, antal):
        st = begynd(spil, h)
        ud = [t.holder(st, plan(v), {}) for v in spil["valg"]]
        tal = [a + b for a, b in zip(tal, ud)]
        if eksempel is None and ud[spil["svar"]] and sum(ud) == 1:
            eksempel, forspil = t.pbn(h), [c for _, c in st.hist[1:]]
    r = tal[spil["svar"]]
    ok = r >= (0.7 if spil["type"] == "trumfkup" else 0.75) * antal and eksempel is not None and all(
        (r - n >= 0.08 * antal if spil["type"] == "sikkerhed" else n <= 0.75 * antal) and antal - n >= 2 * (antal - r) for i, n in enumerate(tal) if i != spil["svar"])
    return ok, {"valg": tal, "af": antal}, eksempel, forspil


if __name__ == "__main__":
    args = sys.argv[1:]
    skriv = "--skriv" in args
    antal = int(args[args.index("--antal") + 1]) if "--antal" in args else 40
    ids = [a for i, a in enumerate(args) if not a.startswith("--") and (i == 0 or args[i - 1] != "--antal")]
    data = json.loads(FIL.read_text(encoding="utf8"))
    fejl = 0
    for spil in data["spil"]:
        if ids and spil["id"] not in ids:
            continue
        ok, tal, eksempel, forspil = kontrol(spil, antal)
        print("ok  " if ok else "FEJL", spil["id"], tal, flush=True)
        fejl += not ok
        if skriv and ok:
            # Filen læses igen, så flere kørsler med hver deres id kan skrive efter hinanden.
            data = json.loads(FIL.read_text(encoding="utf8"))
            next(x for x in data["spil"] if x["id"] == spil["id"]).update(tal=tal, fordeling=eksempel, **({"forspil": forspil} if "start" in spil else {}))
            FIL.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf8")
    sys.exit(1 if fejl else 0)
