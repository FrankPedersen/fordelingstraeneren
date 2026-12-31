"""Ekstra spil til "Med hovedet ved bordet" (docs/specs/SPEC-hovedet-ved-bordet.md).

    python tools/spilplan/hovedet_gen.py [--antal-pr-type 60]     (skriver src/spilplan/content/hovedet.json)

Tre opskrifter på en udgang i major lægger tilfældige hænder med én bestemt fare:
  trumf   bordet skal trumfe tabere, før trumfen trækkes
  foerst  en taber skal kastes, før modparten kommer ind på trumfesset
  ingen   trumfen trækkes, og stikkene tages bagefter
Hvert spil prøves som i trumf_kontrol.py (planen bindes, modparten spiller dobbeltdummy-bedst i 40 fordelinger) og kommer
kun med, hvis den rigtige plan holder mindst tre ud af fire, og fristelsen går mindst dobbelt så tit ned. Forklaringerne
skrives af opskriften. Derefter kører man --efterproev: hvert spil kontrolleres igen i 100 nye fordelinger,
og tallene i filen er derfra. Kørslen er ens hver gang (seedet). Filen rettes aldrig i hånden."""
import json, random, sys
from multiprocessing import Pool
from pathlib import Path
import trumf_kontrol as t

FIL = Path(__file__).resolve().parents[2] / "src/spilplan/content/hovedet.json"
ANTAL_FORDELINGER = 40
LAVE = "98765432"
TEGN = {"S": "♠", "H": "♥", "D": "♦", "C": "♣"}
DA = {"S": "spar", "H": "hjerter", "D": "ruder", "C": "klør"}
DA_FLERTAL = {"S": "spar", "H": "hjertere", "D": "rudere", "C": "klør"}
EN = {"S": "spade", "H": "heart", "D": "diamond", "C": "club"}
TAL_DA = {1: "en", 2: "to", 3: "tre", 8: "otte", 9: "ni", 10: "ti", 11: "elleve", 12: "tolv"}
TAL_EN = {1: "one", 2: "two", 3: "three", 8: "eight", 9: "nine", 10: "ten", 11: "eleven", 12: "twelve"}


class Bunke:
    """De småkort, der ikke er brugt endnu; hænderne fyldes herfra, så der ikke opstår ekstra honnører."""

    def __init__(self, rng):
        self.rng = rng
        self.fri = {f: list(LAVE) for f in "SHDC"}

    def smaa(self, farve, n):
        if n > len(self.fri[farve]):
            raise ValueError("for få småkort")
        ud = self.rng.sample(self.fri[farve], n)
        for r in ud:
            self.fri[farve].remove(r)
        return "".join(ud)


def sorter(h):
    return ".".join("".join(sorted(h[f], key=t.R.index)) for f in "SHDC")


def sikre(N, S, trumf):
    """Topstik for Nord–Syd: i hver farve de højeste kort i rækkefølge fra esset, højst så mange som den længste hånd. I
    trumffarven dog hånden med flest trumfer, når de tre høje er der."""
    n = 0
    for f in "SHDC":
        fælles = set(N[f]) | set(S[f])
        top = 0
        while top < 13 and t.R[top] in fælles:
            top += 1
        lang = max(len(N[f]), len(S[f]))
        n += lang if f == trumf and top >= 3 else min(top, lang)
    return n


def udspil(rng, farve, N, S):
    """Vests udspil fra K D (eller D B), som Nord og Syd ikke har. None, hvis farven ikke tillader det."""
    for par in ("KQ", "QJ"):
        if not any(r in N[farve] or r in S[farve] for r in par):
            return farve + par[0], [farve + par[1]]
    return None


def opskrift_trumf(rng, T, X, Y, Z):
    """Bordet trumfer k tabere i X. Variationer: bordets længde i X, antal trumfninger og Syds trumfhonnører."""
    b = Bunke(rng)
    k, syd_x, nord_x = rng.choice([(2, 3, 1), (2, 3, 1), (2, 4, 2), (1, 3, 2), (1, 2, 1), (2, 4, 2)])
    topx = "AK" if k == 1 else "A"
    syd_t = rng.choice(["AKQJ", "AKQ"])
    N, S = {}, {}
    S[T] = syd_t + b.smaa(T, 5 - len(syd_t))
    N[T] = b.smaa(T, 3)
    S[X] = topx + b.smaa(X, syd_x - len(topx))
    N[X] = b.smaa(X, nord_x)
    syd_y = rng.randint(2, 13 - 5 - syd_x - 2)
    syd_z = 13 - 5 - syd_x - syd_y
    nord_y = rng.randint(2, 13 - 3 - nord_x - 2)
    nord_z = 13 - 3 - nord_x - nord_y
    if not (2 <= syd_z <= 4 and syd_y <= 4 and nord_y <= 5 and 2 <= nord_z <= 5):
        return None
    for h, f, n in ((S, Y, syd_y), (N, Y, nord_y), (S, Z, syd_z), (N, Z, nord_z)):
        h[f] = b.smaa(f, n)
    for f in (Y, Z):
        h = rng.choice([N, S])
        h[f] = "A" + h[f][1:]
    u = udspil(rng, rng.choice([Y, Z]), N, S)
    stik = 5 + len(topx) + 2
    if sikre(N, S, T) != stik or stik + k != 10:
        return None
    tabere = f"{TAL_DA[k]} {DA_FLERTAL[X] if k > 1 else DA[X]}"
    tabere_en = f"{TAL_EN[k]} {EN[X]}{'s' if k > 1 else ''}"
    sidst = "De to sidste kommer" if k == 2 else "Det tiende kommer"
    sidst_en = "The last two come" if k == 2 else "The tenth comes"
    hvorfor = {
        "da": f"Der er {TAL_DA[stik]} sikre stik, og der skal bruges ti. {sidst} ved at trumfe {tabere} på bordet. Trækkes trumf først, er bordets trumfer væk.",
        "en": f"There are {TAL_EN[stik]} sure tricks and ten are needed. {sidst_en} from ruffing {tabere_en} in dummy. If trumps are drawn first, dummy's trumps are gone.",
    }
    plan = {
        "da": f"{TEGN[X]} spilles, indtil bordet er tomt i farven, og så trumfes {tabere} på bordet. Derefter trækkes trumf.",
        "en": f"{TEGN[X]} are played until dummy is out of them, and then {tabere_en} {'are' if k > 1 else 'is'} ruffed in dummy. Then trumps are drawn.",
    }
    return dict(N=N, S=S, u=u, bind={"art": "trumf", "farve": X, "hand": "N", "antal": k}, fristelse={"art": "traek"}, svar="trumf", hvorfor=hvorfor, plan=plan)


def opskrift_foerst(rng, T, X, Y, Z):
    """Trumfesset mangler, og udspillet i Z slår es'et ud. En taber skal kastes på X, før modparten kommer ind."""
    b = Bunke(rng)
    syd_t = rng.choice([6, 7, 7])
    kort_x = rng.choice([2, 2, 2, 1])
    lang_x = kort_x + 1 if rng.random() < 0.75 else kort_x + 2
    if lang_x > 4 or (kort_x == 1 and lang_x == 2 and rng.random() < 0.5):
        return None
    N, S = {}, {}
    S[T] = "KQJ" + rng.choice(["T", ""])
    S[T] += b.smaa(T, syd_t - len(S[T]))
    N[T] = b.smaa(T, rng.choice([3, 3, 2]))
    N[X] = "AKQJ"[: max(lang_x, 2)]
    S[X] = b.smaa(X, kort_x)
    syd_rest = 13 - syd_t - kort_x
    syd_z = rng.choice([2, 2, 3])
    syd_y = syd_rest - syd_z
    nord_rest = 13 - len(N[T]) - len(N[X])
    nord_z = rng.randint(3, nord_rest - 2)
    nord_y = nord_rest - nord_z
    if not (1 <= syd_y <= 3 and 2 <= nord_z <= 5 and 2 <= nord_y <= 6):
        return None
    S[Y], N[Y], S[Z], N[Z] = b.smaa(Y, syd_y), b.smaa(Y, nord_y), b.smaa(Z, syd_z), b.smaa(Z, nord_z)
    S[Z] = "A" + S[Z][1:]
    ess_y = nord_y >= 3 and syd_y == 3
    if ess_y:
        N[Y] = "A" + N[Y][1:]
    tab_z, tab_y = syd_z - 1, syd_y - (1 if ess_y else 0)
    if 1 + tab_z + tab_y != 4 or not tab_y:
        return None
    u = udspil(rng, Z, N, S)
    nr = {1: ("andet", "second"), 2: ("tredje", "third")}[kort_x]
    dele_da = ["trumfesset", f"{TAL_DA[tab_z]} i {DA[Z]}", f"{TAL_DA[tab_y]} i {DA[Y]}"]
    dele_en = ["the trump ace", f"{TAL_EN[tab_z]} in {EN[Z]}s", f"{TAL_EN[tab_y]} in {EN[Y]}s"]
    hvorfor = {
        "da": f"Der er fire mulige tabere: {dele_da[0]}, {dele_da[1]} og {dele_da[2]}. Det {nr[0]} kort i {DA[X]} kan tage en af dem, men kun før modparten kommer ind på trumfesset.",
        "en": f"There are four possible losers: {dele_en[0]}, {dele_en[1]} and {dele_en[2]}. The {nr[1]} {EN[X]} can take care of one, but only before the defenders get in with the trump ace.",
    }
    plan = {
        "da": f"Udspillet vindes, {TEGN[X]} spilles fra toppen med en taber kastet af, og derefter trækkes trumf.",
        "en": f"The lead is won, the top {TEGN[X]} are played, discarding a loser, and then trumps are drawn.",
    }
    return dict(N=N, S=S, u=u, bind={"art": "afkast", "farve": X, "hand": "S", "antal": 1}, fristelse={"art": "traek"}, svar="afkast", hvorfor=hvorfor, plan=plan)


def opskrift_ingen(rng, T, X, Y, Z):
    """Ti topstik. Tages sidefarven før trumfen, kan den blive trumfet."""
    b = Bunke(rng)
    lang_hvem = rng.choice(["N", "N", "S"])
    laengde, kort_x = rng.choice([(3, 2), (3, 2), (4, 2), (4, 3)])
    N, S = {}, {}
    S[T] = "AKQ" + rng.choice(["J", ""])
    S[T] += b.smaa(T, 5 - len(S[T]))
    N[T] = b.smaa(T, 3)
    lang, kort = (N, S) if lang_hvem == "N" else (S, N)
    honnorer = "AKQ" if laengde == 3 else "AKQJ"
    lang[X] = honnorer
    kort[X] = b.smaa(X, kort_x)
    syd_rest = 13 - 5 - len(S[X])
    nord_rest = 13 - 3 - len(N[X])
    if syd_rest < 4 or nord_rest < 4:
        return None
    syd_y = rng.randint(2, syd_rest - 2)
    nord_y = rng.randint(2, nord_rest - 2)
    syd_z, nord_z = syd_rest - syd_y, nord_rest - nord_y
    if max(syd_y, syd_z) > 4 or max(nord_y, nord_z) > 5:
        return None
    S[Y], N[Y], S[Z], N[Z] = b.smaa(Y, syd_y), b.smaa(Y, nord_y), b.smaa(Z, syd_z), b.smaa(Z, nord_z)
    esser = 10 - 5 - len(honnorer)
    for f in [Y, Z][:esser]:
        h = rng.choice([N, S])
        h[f] = "A" + h[f][1:]
    u = udspil(rng, Z, N, S)
    if sikre(N, S, T) != 10:
        return None
    hvorfor = {
        "da": f"Der er ti sikre stik fra toppen. Tages {TEGN[X]} før trumfen, kan en modspiller, der løber tør for {DA_FLERTAL[X]}, trumfe et af dem.",
        "en": f"There are ten top tricks. If the {TEGN[X]} are cashed before the trumps, a defender who runs out of {EN[X]}s can ruff one.",
    }
    plan = {"da": f"Der trækkes trumf, til modparten ikke har flere, og derefter tages {TEGN[X]}.", "en": f"Trumps are drawn until the defenders have none, and then the {TEGN[X]} are cashed."}
    return dict(N=N, S=S, u=u, bind={"art": "traek"}, fristelse={"art": "afkast", "farve": X, "hand": "S" if lang_hvem == "N" else "N", "antal": 1}, svar="traek", hvorfor=hvorfor, plan=plan)


OPSKRIFT = {"trumf": opskrift_trumf, "foerst": opskrift_foerst, "ingen": opskrift_ingen}


def kandidat(art, seed):
    rng = random.Random(f"{art}-{seed}")
    T = rng.choice("SH")
    X, Y, Z = rng.sample([f for f in "SHDC" if f != T], 3)
    try:
        d = OPSKRIFT[art](rng, T, X, Y, Z)
    except ValueError:
        return None
    if d is None or d["u"] is None:
        return None
    N, S = d["N"], d["S"]
    if any(len(h[f]) != len(set(h[f])) for h in (N, S) for f in "SHDC"):
        return None
    if sum(map(len, N.values())) != 13 or sum(map(len, S.values())) != 13:
        return None
    u, vest = d["u"]
    return dict(
        fare=art, kontrakt="4" + T, nord=sorter(N), syd=sorter(S), udspil=u, vest=vest, seed=seed,
        bind=d["bind"], fristelse=d["fristelse"], svar=d["svar"], hvorfor=d["hvorfor"], plan=d["plan"],
    )


def proev(arg):
    """Hurtig sortering på 10 fordelinger, derefter den rigtige kontrol på 40."""
    spil = kandidat(*arg)
    if spil is None:
        return None
    for antal in (10, ANTAL_FORDELINGER):
        try:
            ok, tal, fordeling = t.kontrol(spil, antal)
        except (AssertionError, IndexError, ValueError, KeyError):
            return None
        if antal == 10:
            if tal["rigtig"] < 7 or tal["anden"] > 8 or tal["rigtig"] - tal["anden"] < 3:
                return None
        elif not ok:
            return None
    return dict(spil, tal=tal, fordeling=fordeling)


def efterproev(spil):
    """Uafhængig kontrol i 100 nye fordelinger, så tallene ikke kommer fra de fordelinger, spillet blev valgt på."""
    k = kandidat(spil["fare"], spil["seed"])
    assert (k["nord"], k["syd"], k["udspil"]) == (spil["nord"], spil["syd"], spil["udspil"]), spil["id"]
    ok, tal, _ = t.kontrol(dict(spil, seed=spil["seed"] + 1_000_000), 100)
    return dict(spil, tal=tal, hvorfor=k["hvorfor"], plan=k["plan"]) if ok else None


def main_efterproev():
    spil = json.loads(FIL.read_text(encoding="utf8"))["spil"]
    with Pool() as pool:
        ud = [x for x in pool.map(efterproev, spil, chunksize=1) if x]
    FIL.write_text(json.dumps({"spil": ud}, ensure_ascii=False, indent=0) + "\n", encoding="utf8")
    for art in OPSKRIFT:
        print(art, sum(x["fare"] == art for x in ud), "af", sum(x["fare"] == art for x in spil), "består")


def main(pr_type):
    ud = []
    with Pool() as pool:
        for art, bogstav in (("trumf", "g"), ("foerst", "p"), ("ingen", "i")):
            fundet, set_, seed = [], set(), 0
            while len(fundet) < pr_type and seed < pr_type * 400:
                blok = [(art, s) for s in range(seed, seed + 64)]
                seed += 64
                for spil in pool.map(proev, blok, chunksize=1):
                    if spil and len(fundet) < pr_type and (spil["nord"], spil["syd"]) not in set_:
                        set_.add((spil["nord"], spil["syd"]))
                        fundet.append(spil)
                print(art, len(fundet), "af", seed, "forsøg", flush=True)
            # Id'et er bygget af seedet, så en gemt fremgang ikke flytter til et andet spil ved en ny kørsel.
            ud.extend(dict(id=f"{bogstav}{spil['seed']}", **spil) for spil in fundet)
    FIL.write_text(json.dumps({"spil": ud}, ensure_ascii=False, indent=0) + "\n", encoding="utf8")
    print(len(ud), "spil")


if __name__ == "__main__":
    a = sys.argv[1:]
    if "--efterproev" in a:
        main_efterproev()
        sys.exit()
    main(int(a[a.index("--antal-pr-type") + 1]) if "--antal-pr-type" in a else 60)
