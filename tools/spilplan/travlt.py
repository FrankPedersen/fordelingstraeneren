"""Spillene til "Hvem har travlt?" (docs/specs/SPEC-hvem-har-travlt.md).

Skriver src/spilplan/content/travlt.json. Spillene bygges af skabeloner, farverne byttes rundt med et seed, og hver
plan er et fast forløb, som spilføreren følger uden at se modhænderne. Planen prøves mod fordelinger, der passer til
udspillet og stik 1; modspillet spiller med dobbeltdummy (endplay). Filen rettes aldrig i hånden.

    tools/udspil/.venv/bin/python tools/spilplan/travlt.py            (skriver filen)
    tools/udspil/.venv/bin/python tools/spilplan/travlt.py --tjek     (genregner og sammenligner med filen)
    tools/udspil/.venv/bin/python tools/spilplan/travlt.py --antal 100 --kun t1   (hurtig prøve, skriver intet)
"""
import argparse
import itertools
import json
import random
from multiprocessing import Pool
from pathlib import Path

from endplay.dds import solve_board
from endplay.types import Card, Deal, Denom, Player

UD = Path(__file__).resolve().parents[2] / "src/spilplan/content/travlt.json"
R = "AKQJT98765432"
FARVER = "SHDC"
RAEKKE = "NESW"
ANTAL = 1000


def v(k):
    """Kortets styrke (es højest)."""
    return 12 - R.index(k[1])


class Spil:
    def __init__(self, haender):
        self.h = {p: set(haender[p]) for p in RAEKKE}
        self.d = Deal(pbn(haender))
        self.d.trump = Denom.nt
        self.d.first = Player.west
        self.leder = "W"
        self.stik = []
        self.ns = 0
        self.historik = []

    def tur(self):
        return RAEKKE[(RAEKKE.index(self.leder) + len(self.stik)) % 4]

    def vinder(self):
        farve = self.stik[0][1][0]
        return max((s for s in self.stik if s[1][0] == farve), key=lambda s: v(s[1]))

    def lovlige(self):
        hand = self.h[self.tur()]
        if self.stik:
            bekend = [k for k in hand if k[0] == self.stik[0][1][0]]
            if bekend:
                return sorted(bekend)
        return sorted(hand)  # fast rækkefølge: mængders rækkefølge skifter fra kørsel til kørsel

    def spil(self, kort):
        p = self.tur()
        self.d.play(Card(kort))
        self.h[p].remove(kort)
        self.stik.append((p, kort))
        self.historik.append((p, kort))
        if len(self.stik) == 4:
            w = self.vinder()[0]
            self.ns += w in "NS"
            self.leder, self.stik = w, []

    def vaerdier(self):
        return [("SHDC"["♠♥♦♣".index(str(c.suit.abbr))] if str(c.suit.abbr) in "♠♥♦♣" else str(c.suit.abbr), str(c.rank.abbr), t) for c, t in solve_board(self.d)]

    def bedste(self, foretraek=None):
        """Kortet med flest stik (blandt lige gode: udspilsfarven, ellers det laveste) og antallet af stik."""
        res = self.vaerdier()
        top = max(t for _, _, t in res)
        kort = min((f + r for f, r, t in res if t == top), key=lambda k: (k[0] != foretraek, v(k)))
        return kort, top

    def stik_til_ns(self):
        if not self.h[self.tur()]:
            return self.ns
        _, top = self.bedste()
        tilbage = 13 - (len(self.historik) // 4)
        return self.ns + (top if self.tur() in "NS" else tilbage - top)


def pbn(h):
    return "N:" + " ".join(".".join("".join(sorted((k[1] for k in h[p] if k[0] == f), key=R.index)) for f in FARVER) for p in RAEKKE)


# ---------------------------------------------------------------- planerne

def lav(kort):
    return min(kort, key=v)


def hoej(kort):
    return max(kort, key=v)


def i_farven(spil, p, f):
    return [k for k in spil.h[p] if k[0] == f]


def billigste_vinder(spil, kort):
    top = v(spil.vinder()[1])
    over = [k for k in kort if v(k) > top]
    return lav(over) if over and spil.vinder()[0] in "EW" else lav(kort)


class Trin:
    """Et fast forløb: en liste af stik (hånden, der spiller ud; kortet; makkerens kort)."""

    def __init__(self, farve, trin):
        self.farve, self.trin, self.i = farve, list(trin), 0

    def __call__(self, spil):
        p = spil.tur()
        f = self.farve
        if not spil.stik:
            if self.i >= len(self.trin):
                return "faerdig"
            haand, udspil, _ = self.trin[self.i]
            kort = i_farven(spil, p, f)
            if p != haand or not kort:
                return "faerdig"
            self.i += 1
            return lav(kort) if udspil == "lav" else (udspil if isinstance(udspil, str) and udspil in kort else f + udspil)
        if spil.stik[0][1][0] != f or spil.stik[0][0] not in "NS" or len(spil.stik) != 2:
            return None
        kort = i_farven(spil, p, f)
        if not kort:
            return None
        spec = self.trin[self.i - 1][2]
        andet = spil.stik[1][1]  # modpartens kort i 2. hånd
        if spec == "lav":
            return lav(kort)
        rang, ellers = spec.split("/")  # "T/A": læg 10'eren, men esset, hvis der blev lagt en honnør
        honnoer = andet[0] == f and andet[1] in "AKQJ"
        oensket = f + (ellers if honnoer else rang)
        if oensket in kort:
            return oensket
        return lav(kort)


class Rejs:
    """Farven rejses: en honnør spilles, til modparten ikke har højere kort end den næste."""

    def __init__(self, farve):
        self.farve = farve

    def rejst(self, spil):
        ns = [k for p in "NS" for k in i_farven(spil, p, self.farve)]
        ew = [k for p in "EW" for k in i_farven(spil, p, self.farve)]
        return not ns or not ew or v(hoej(ns)) > v(hoej(ew))

    def __call__(self, spil):
        p = spil.tur()
        f = self.farve
        kort = i_farven(spil, p, f)
        if not spil.stik:
            if self.rejst(spil):
                return "faerdig"
            if not kort:
                return None
            makker = i_farven(spil, "N" if p == "S" else "S", f)
            if makker and v(hoej(makker)) > v(hoej(kort)):
                return lav(kort)
            return hoej(kort)
        if spil.stik[0][1][0] != f or spil.stik[0][0] not in "NS" or not kort:
            return None
        if len(spil.stik) == 2:
            foerste = spil.stik[0][1]
            if v(foerste) >= v("xT"):
                return lav(kort)
            return hoej(kort)
        return None


class HoldUp:
    """Modpartens udspilsfarve: der lægges lavt, indtil den k'te runde, hvor esset tages."""

    def __init__(self, farve, k, derefter):
        self.farve, self.k, self.derefter, self.runde = farve, k, derefter, 0

    def __call__(self, spil):
        f = self.farve
        p = spil.tur()
        if spil.stik and spil.stik[0][1][0] == f and spil.stik[0][0] in "EW":
            kort = i_farven(spil, p, f)
            if not kort:
                return None
            runde = 1 + sum(1 for i, (q, k) in enumerate(spil.historik) if i % 4 == 0 and k[0] == f and i < len(spil.historik) - len(spil.stik))
            es = f + "A"
            if runde >= self.k and es in kort:
                return es
            uden = [x for x in kort if x != es]
            return lav(uden or kort)
        r = self.derefter(spil)
        return None if r == "faerdig" else r


def koer(spil, politik, udspilsfarve):
    """Spiller spillet færdigt: modparten med dobbeltdummy, Nord–Syd efter planen (None: dobbeltdummy)."""
    while spil.h[spil.tur()]:
        p = spil.tur()
        if len(spil.lovlige()) == 1 and p in "EW":
            spil.spil(spil.lovlige()[0])
            continue
        if p in "EW":
            spil.spil(spil.bedste(udspilsfarve)[0])
            continue
        k = politik(spil)
        if k == "faerdig":
            return spil.stik_til_ns()
        if k is None or k not in spil.lovlige():
            k = spil.bedste()[0]
        spil.spil(k)
    return spil.ns


# ---------------------------------------------------------------- rækkefølgen af chancer
# Planerne her kigger aldrig i modhænderne: en "vinder" er et kort, der er højere end alle de kort, modparten har
# tilbage, og det kan spilføreren se af de spillede kort. Spiller modparten ud, vælger dobbeltdummy Nord–Syds kort.

PARTNER = {"N": "S", "S": "N"}


def er_vinder(spil, k):
    return all(v(x) < v(k) for p in "EW" for x in spil.h[p] if x[0] == k[0])


def vindere(spil, p, f):
    return [k for k in i_farven(spil, p, f) if er_vinder(spil, k)]


def over_til(spil, til, undgaa=(), orden=FARVER):
    """Et udspil, der går over til makkerens vinder i en anden farve (en forbindelse); None, hvis der ingen er."""
    p = spil.tur()
    for f in sorted(orden, key=lambda f: f in undgaa):
        lave = [k for k in i_farven(spil, p, f) if not er_vinder(spil, k)]
        if lave and vindere(spil, til, f):
            return lav(lave)
    return None


def top_udspil(spil, f, orden=FARVER, slut=None):
    """Næste udspil, når farven toppes: den korte hånds vindere først. None, når der ikke kan spilles en vinder."""
    p = spil.tur()
    m = PARTNER[p]
    mine, makkers = vindere(spil, p, f), vindere(spil, m, f)
    kort = i_farven(spil, p, f)
    if not mine and not makkers:
        return None
    if slut and mine and makkers:  # vinderen i hånden `slut` gemmes til sidst
        if p != slut:
            return hoej(mine)
        lave = [k for k in kort if k not in mine]
        if lave:
            return lav(lave)
    if makkers and (not mine or len(i_farven(spil, m, f)) < len(kort)):
        if not kort:
            return over_til(spil, m, (f,), orden)
        lave = [k for k in kort if k not in mine]
        return lav(lave or kort)
    return hoej(mine)


class Toppes:
    def __init__(self, farve):
        self.farve = farve

    def udspil(self, spil, orden, slut=None):
        return top_udspil(spil, self.farve, orden, slut)


class Rejses:
    """Der gives ét stik fra i farven (lille fra begge hænder), og derefter indkasseres vinderne."""

    def __init__(self, farve):
        self.farve, self.gjort, self.dukker = farve, False, False

    def udspil(self, spil, orden, slut=None):
        f = self.farve
        if self.gjort:
            return top_udspil(spil, f, orden, slut)
        p = spil.tur()
        kort = i_farven(spil, p, f)
        if not kort:
            return over_til(spil, PARTNER[p], (f,), orden)
        self.gjort = self.dukker = True
        return lav(kort)


class Knibes:
    """Lille fra bordet mod hånden med E D: der lægges damen, medmindre kongen kommer i 2. hånd."""

    def __init__(self, farve):
        self.farve, self.gjort = farve, False

    def udspil(self, spil, orden, slut=None):
        f = self.farve
        if self.gjort:
            return None
        if spil.tur() == "N":
            if not i_farven(spil, "N", f) or f + "Q" not in spil.h["S"]:
                return None
            self.gjort = True
            return lav(i_farven(spil, "N", f))
        return over_til(spil, "N", (f,), orden)


def kontant(spil, mangler):
    """Første udspil i en række vindere, der sikkert giver `mangler` stik mere (None, hvis den ikke findes). Et langt
    kort tælles først, når modparten kan have højst lige så mange kort i farven, som der er vindere at spille først."""
    if mangler <= 0:
        return None
    ns = {p: tuple(sorted(spil.h[p])) for p in "NS"}
    ew = {f: sorted((v(k) for p in "EW" for k in spil.h[p] if k[0] == f)) for f in FARVER}
    graense = 0
    for f in FARVER:
        top = ew[f][-1] if ew[f] else -1
        egne = [k for p in "NS" for k in ns[p] if k[0] == f]
        vind = sum(v(k) > top for k in egne)
        laengde = max(sum(k[0] == f for k in ns[p]) for p in "NS")
        graense += laengde if vind >= len(ew[f]) else min(vind, laengde)
    if graense < mangler:
        return None
    husk = {}

    def soeg(n, s, p, rest, ew_):
        if rest == 0:
            return True
        noegle = (n, s, p, rest, ew_)
        if noegle in husk:
            return False
        mine, makkers = (n, s) if p == "N" else (s, n)
        for f, k_ew in zip(FARVER, ew_):
            egne = [k for k in mine if k[0] == f]
            if not egne:
                continue
            top = k_ew[-1] if k_ew else -1
            andre = [k for k in makkers if k[0] == f]
            traek = []
            vind = [k for k in egne if v(k) > top]
            if vind:
                k = max(vind, key=v)
                traek.append((k, lav(andre) if andre else None, p))
            vind_m = [k for k in andre if v(k) > top]
            if vind_m:
                traek.append((lav(egne), max(vind_m, key=v), PARTNER[p]))
            for udspil, svar, naeste in traek:
                a = [k for k in mine if k != udspil]
                b = list(makkers)
                if svar is None and b:
                    svar = min(b, key=lambda k: (v(k) > (ew_[FARVER.index(k[0])][-1] if ew_[FARVER.index(k[0])] else -1), v(k)))
                if svar is not None:
                    b.remove(svar)
                nyt = tuple(x[1:] if g == f else x for g, x in zip(FARVER, ew_))
                nn, ss = (tuple(a), tuple(b)) if p == "N" else (tuple(b), tuple(a))
                if soeg(nn, ss, naeste, rest - 1, nyt):
                    husk["traek"] = udspil
                    return True
        husk[noegle] = True
        return False

    if soeg(ns["N"], ns["S"], spil.tur(), mangler, tuple(tuple(ew[f]) for f in FARVER)):
        return husk["traek"]
    return None


class Chancer:
    """En plan: trinene i rækkefølge og til sidst de vindere, der er tilbage, i farveordenen `orden`. Så snart de ni
    stik kan indkasseres sikkert, gøres det."""

    def __init__(self, trin, orden=FARVER):
        """`orden`: farverne for de sidste vindere; et "N" bagefter: farverne toppes, så Nord har udspillet til sidst."""
        self.trin, self.i, self.knib, self.duk = trin, 0, False, False
        self.orden, self.slut = orden[:4], orden[4:] or None

    def __call__(self, spil):
        p = spil.tur()
        if not spil.stik:
            self.knib = self.duk = False
            kort = kontant(spil, 9 - spil.ns)
            if kort is not None:
                return kort
            while self.i < len(self.trin):
                t = self.trin[self.i]
                kort = t.udspil(spil, self.orden, self.slut)
                if kort is not None:
                    if isinstance(t, Knibes) and t.gjort:
                        self.knib = p == "N" and kort[0] == t.farve
                        self.i += 1
                    if isinstance(t, Rejses) and t.dukker:
                        self.duk, t.dukker = True, False
                    return kort
                self.i += 1
            for f in self.orden:
                kort = top_udspil(spil, f, self.orden)
                if kort is not None:
                    return kort
            return lav(spil.lovlige())
        if spil.stik[0][0] not in "NS" or len(spil.stik) != 2:
            return None
        f = spil.stik[0][1][0]
        kort = i_farven(spil, p, f)
        if not kort:
            return None
        if self.duk:
            return lav(kort)
        foerste, anden = spil.stik[0][1], spil.stik[1][1]
        if self.knib:
            dame = f + "Q"
            if dame in kort and anden != f + "K":
                return dame
        slaa = max(v(foerste), v(anden) if anden[0] == f else -1)
        fra_makker_vinder = er_vinder(spil, foerste) and (anden[0] != f or v(anden) < v(foerste))
        if not fra_makker_vinder:
            over = [k for k in kort if v(k) > slaa and er_vinder(spil, k)]
            if over:
                return lav(over)
        lave = [k for k in kort if not er_vinder(spil, k)]
        return lav(lave or kort)


# ---------------------------------------------------------------- skabelonerne
# Farverne hedder her L (udspilsfarven), A, B og C; de byttes til ♠ ♥ ♦ ♣ med spillets seed.

def haand(tekst, farver):
    """'L:KJ4 A:QJ3' -> kort med de byttede farver."""
    ud = []
    for del_ in tekst.split():
        f, rang = del_.split(":")
        ud += [farver[f] + r for r in rang]
    return ud


def oversaet(t, farver):
    """{L} {A} {B} {C} bliver kulørsymboler."""
    symbol = {f: "♠♥♦♣"[FARVER.index(x)] for f, x in farver.items()}
    return t.format(**symbol)


def dk(k):
    return "♠♥♦♣"[FARVER.index(k[0])] + {"A": "E", "K": "K", "Q": "D", "J": "B", "T": "10"}.get(k[1], k[1])


def en(k):
    return "♠♥♦♣"[FARVER.index(k[0])] + ("10" if k[1] == "T" else k[1])


def t(da, eng):
    return {"da": da, "en": eng}


SVAR_FARLIG = [t("Vest", "West"), t("Øst", "East"), t("Det er lige meget", "It does not matter")]
SVAR_HOLDUP = [t("Første gang", "The first time"), t("Anden gang", "The second time"), t("Tredje gang", "The third time")]
SVAR_TEMPO = [t("Ingen gange", "Not at all"), t("Én gang", "Once"), t("To gange", "Twice")]


def farlig(s):
    """Farlig hånd: en farve, der kan knibes begge veje (B), og én modspiller, der ikke må komme ind."""
    slags = s["slags"]
    nord = "L:{} A:AK4 B:KT95 C:A843".format(s["nl"])
    syd = "L:{} A:{} B:AJ86 C:K52".format(s["sl"], s.get("sa", "QJ3"))

    def veje(F):
        b = F["B"]
        # Kun Vest kan få stikket: kongen først, derefter 10'eren fra bordet gennem Øst.
        vest = lambda: Trin(b, [("S", "lav", "K/K"), ("N", "T", "6/A")])
        # Kun Øst kan få stikket: esset først, derefter lille mod bordets 10'er gennem Vest.
        oest = lambda: Trin(b, [("S", "A", "5/5"), ("S", "lav", "T/K")])
        return [
            (t("{B} til kongen, derefter {B}10 fra bordet (kun Vest kan få stik på damen)", "A {B} to the king, then the {B}10 from dummy (only West can win the queen)"), vest),
            (t("{B}E og derefter {B} mod bordets 10’er (kun Øst kan få stik på damen)", "The {B}A, then a {B} towards dummy’s ten (only East can win the queen)"), oest),
        ]

    facit = {"oest": 1, "vest": 0, "ingen": 2}[slags]
    return dict(nord=nord, syd=syd, veje=veje, facit=facit, svar=SVAR_FARLIG,
                spm=t("Hvilken modspiller må ikke komme ind?", "Which defender must not get the lead?"),
                plan={"oest": 0, "vest": 1, "ingen": 0}[slags])


ANTAL_ORD = {4: ("fire", "four"), 5: ("fem", "five")}


def holdup(s):
    def veje(F):
        rejs = F[s["rejs"]]
        return [
            (t("Esset tages {} gang, derefter rejses {{{}}}".format(n, s["rejs"]), "Take the ace the {} time, then set up the {{{}}}".format(m, s["rejs"])),
             (lambda k=k: HoldUp(F["L"], k, Rejs(rejs))))
            for k, n, m in [(1, "første", "first"), (2, "anden", "second"), (3, "tredje", "third")][: s["muligheder"]]
        ]

    antal = ANTAL_ORD[s["vest_l"]]
    return dict(nord=s["nord"], syd=s["syd"], veje=veje, facit=s["facit"], plan=s["facit"], svar=SVAR_HOLDUP[: s["muligheder"]],
                spm=t("Vest har %s {L}. Hvornår tager du {L}E?" % antal[0], "West has %s {L}. When do you take the {L}A?" % antal[1]))


def tempo(s):
    """Tempo: B rejses (modparten skal ind k gange), eller A knibes (modparten kommer kun ind, hvis det går galt)."""

    def veje(F):
        a, b = F["A"], F["B"]
        knib = lambda: Trin(a, [("S", "lav", "K/A"), ("N", "lav", "Q/Q"), ("S", "lav", "T/A")])
        rejs = lambda: Rejs(b)
        return [
            (t("{B} rejses (modparten får stikket %s)" % ("én gang" if s["k"] == 1 else "to gange"), "The {B} are set up (the opponents get the lead %s)" % ("once" if s["k"] == 1 else "twice")), rejs),
            (t("{A} spilles mod bordets 10’er (knibning)", "The {A} are played towards dummy’s ten (finesse)"), knib),
        ]

    antal = ANTAL_ORD[s["vest_l"]]
    return dict(nord=s["nord"], syd=s["syd"], veje=veje, facit=s["m"], svar=SVAR_TEMPO, plan=0 if s["k"] <= s["m"] else 1,
                spm=t("Vest har %s {L}. Hvor mange gange kan modparten få stikket, uden at kontrakten er i fare?" % antal[0],
                      "West has %s {L}. How many times can the opponents get the lead without endangering the contract?" % antal[1]))


def plan_trin(navn, F):
    """'BCK': farve B toppes, så farve C, og til sidst knibningen i farve A; 'bK': der gives et stik fra i farve B."""
    return [Knibes(F["A"]) if x == "K" else Rejses(F[x.upper()]) if x.islower() else Toppes(F[x]) for x in navn]


def plan_navn(navn):
    farver = [x for x in navn if x != "K"]
    if navn != "K" and farver[0].islower():
        f = "{%s}" % farver[0].upper()
        if "K" not in navn:
            return t("Der gives et stik fra i %s for at få et langt kort, uden knibning" % f,
                     "A %s trick is given up to set up a long card, with no finesse" % f)
        return t("Der gives et stik fra i %s for at få et langt kort, derefter knibningen i {A}" % f,
                 "A %s trick is given up to set up a long card, then the {A} finesse" % f)
    if not farver:
        return t("Knibningen i {A} med det samme", "The {A} finesse at once")
    da = " og ".join("{%s}" % f for f in farver)
    en_ = " and ".join("the {%s}" % f for f in farver)
    en_ = en_[0].upper() + en_[1:]
    if "K" not in navn:
        return t(da + " toppes uden knibning", en_ + " are cashed, no finesse")
    if navn[0] == "K":
        return t("Knibningen i {A} først, derefter toppes " + da, "The {A} finesse first, then " + en_[0].lower() + en_[1:] + " are cashed")
    til = ", til sidst knibningen i {A}" if len(farver) > 1 else ", derefter knibningen i {A}"
    til_en = ", and the {A} finesse last" if len(farver) > 1 else ", then the {A} finesse"
    return t(da + " toppes" + til, en_ + " are cashed" + til_en)


ORDENER = ["".join(o) + slut for o in itertools.permutations(FARVER) for slut in ("", "N")]


def bedste_orden(s, b, navn, antal=100):
    """Den farveorden for de sidste vindere, der holder kontrakten oftest (samme orden i alle fordelinger)."""
    lag = list(fordelinger(s, b, antal))

    def holdt(orden):
        n = 0
        for h in lag:
            spil = Spil(h)
            spil_stik(spil, b["stik"])
            n += koer(spil, Chancer(plan_trin(navn, b["farver"]), orden), b["L"]) >= 9
        return n

    return max(ORDENER, key=holdt)


def raekkefoelge(s):
    """Rækkefølge af chancer: tre planer, hvor én er klart bedst."""

    def veje(F):
        ordener = s.get("ordener") or [FARVER] * len(s["planer"])
        return [(plan_navn(n), (lambda n=n, o=o: Chancer(plan_trin(n, F), o))) for n, o in zip(s["planer"], ordener)]

    return dict(nord=s["nord"], syd=s["syd"], veje=veje, facit=s["facit"], plan=s["facit"], svar=None,
                spm=t("Du mangler ét stik. Hvordan fortsættes der?", "You need one more trick. How do you continue?"))


# Stik 1–3 står fast: (Vest, Nord, Øst, Syd) i udspilsfarven. Vest og Øst er det viste lag.
SKABELONER = [
    # ---- farlig hånd
    dict(id="f1", type="farlig", slags="oest", seed=11, nl="72", sl="KJ4", vest="L:AT853 A:987 B:72 C:JT6", oest="L:Q96 A:T652 B:Q43 C:Q97", stik=1),
    dict(id="f2", type="farlig", slags="oest", seed=12, nl="63", sl="KJ5", sa="QJ2", vest="L:AT972 A:T86 B:43 C:QT9", oest="L:Q84 A:9753 B:Q72 C:J76", stik=1),
    dict(id="f3", type="farlig", slags="vest", seed=13, nl="53", sl="A64", vest="L:KQJT8 A:T86 B:Q4 C:J96", oest="L:972 A:9752 B:732 C:QT7", stik=3),
    dict(id="f4", type="farlig", slags="vest", seed=14, nl="62", sl="A53", vest="L:QJT97 A:976 B:Q72 C:T9", oest="L:K84 A:T852 B:43 C:QJ76", stik=3),
    dict(id="f5", type="farlig", slags="ingen", negativ=True, seed=15, nl="32", sl="KJ5", vest="L:A764 A:T86 B:Q43 C:T96", oest="L:QT98 A:9752 B:72 C:QJ7", stik=1),
    dict(id="f6", type="farlig", slags="ingen", negativ=True, seed=16, nl="42", sl="KJ6", sa="QJ5", vest="L:A853 A:9872 B:72 C:QT9", oest="L:QT97 A:T63 B:Q43 C:J76", stik=1),
    # ---- hold-up
    dict(id="h1", type="holdup", seed=21, vest_l=5, muligheder=3, facit=2, rejs="B", stik=1,
         nord="L:73 A:KQ5 B:KQJT4 C:862", syd="L:A64 A:AJ2 B:65 C:AK543",
         vest="L:KQJ85 A:T84 B:873 C:Q7", oest="L:T92 A:9763 B:A92 C:JT9"),
    dict(id="h2", type="holdup", seed=22, vest_l=5, muligheder=3, facit=2, rejs="B", stik=1,
         nord="L:62 A:KQ4 B:QJT95 C:K73", syd="L:A53 A:A72 B:K4 C:A8642",
         vest="L:KJ984 A:JT8 B:762 C:Q5", oest="L:QT7 A:9653 B:A83 C:JT9"),
    dict(id="h3", type="holdup", seed=23, vest_l=5, muligheder=3, facit=2, rejs="C", stik=1,
         nord="L:84 A:A63 B:752 C:KQJT6", syd="L:A72 A:KQJ B:AK43 C:542",
         vest="L:QJT96 A:T84 B:QJ9 C:83", oest="L:K53 A:9752 B:T86 C:A97"),
    dict(id="h4", type="holdup", seed=24, vest_l=5, muligheder=2, facit=1, rejs="B", stik=1,
         nord="L:873 A:KQ5 B:KQJT4 C:86", syd="L:A64 A:AJ2 B:65 C:AK543",
         vest="L:KQJ95 A:T84 B:873 C:Q7", oest="L:T2 A:9763 B:A92 C:JT92"),
    dict(id="h5", type="holdup", negativ=True, seed=25, vest_l=4, muligheder=3, facit=0, rejs="B", stik=1,
         nord="L:43 A:T42 B:J9743 C:AKJ", syd="L:A86 A:A53 B:KQT6 C:Q32",
         vest="L:QJT2 A:Q976 B:A85 C:T6", oest="L:K975 A:KJ8 B:2 C:98754"),
    dict(id="h6", type="holdup", negativ=True, seed=26, vest_l=4, muligheder=3, facit=0, rejs="B", stik=1,
         nord="L:74 A:K85 B:Q7653 C:A84", syd="L:A96 A:AQJ43 B:KJT C:62",
         vest="L:QJT2 A:T976 B:4 C:JT73", oest="L:K853 A:2 B:A982 C:KQ95"),
    # ---- tempo
    dict(id="t1", type="tempo", negativ=True, seed=31, m=0, k=1, vest_l=5, stik=1,
         nord="L:72 A:AKT4 B:743 C:KQJ5", syd="L:K64 A:Q65 B:KQJT C:A32",
         vest="L:AJ985 A:J92 B:95 C:T96", oest="L:QT3 A:873 B:A862 C:874"),
    dict(id="t2", type="tempo", negativ=True, seed=32, m=0, k=1, vest_l=5, stik=1,
         nord="L:83 A:AKT3 B:652 C:KQJ4", syd="L:K52 A:Q74 B:KQJ9 C:A73",
         vest="L:AJ974 A:J85 B:T4 C:T92", oest="L:QT6 A:962 B:A873 C:865"),
    dict(id="t3", type="tempo", seed=33, m=1, k=1, vest_l=4, stik=1,
         nord="L:32 A:AKT4 B:765 C:KQJ5", syd="L:K65 A:Q73 B:KQJT C:A42",
         vest="L:AJ74 A:962 B:982 C:T96", oest="L:QT98 A:J85 B:A43 C:873"),
    dict(id="t4", type="tempo", negativ=True, seed=34, m=1, k=2, vest_l=4, stik=1,
         nord="L:32 A:AKT5 B:764 C:QJ54", syd="L:K64 A:Q73 B:QJT9 C:AK2",
         vest="L:AJ75 A:J94 B:A52 C:T96", oest="L:QT98 A:862 B:K83 C:873"),
    dict(id="t5", type="tempo", seed=35, m=2, k=2, vest_l=4, stik=1,
         nord="L:32 A:AKT4 B:7654 C:AQJ", syd="L:AK5 A:Q65 B:QJT9 C:K42",
         vest="L:J984 A:J92 B:A2 C:T963", oest="L:QT76 A:873 B:K83 C:875"),
    dict(id="t6", type="tempo", seed=36, m=2, k=2, vest_l=4, stik=1,
         nord="L:43 A:AKT6 B:6532 C:AQJ", syd="L:AK6 A:Q52 B:QJT8 C:K54",
         vest="L:J875 A:J83 B:K4 C:T972", oest="L:QT92 A:974 B:A97 C:863"),
    # ---- rækkefølge af chancer: Vest har fem i udspilsfarven, og Syd tager tredje gang
    dict(id="r1", type="raekkefoelge", seed=41, vest_l=5, facit=2, stik=3, planer=["K", "BC", "BCK"],
         nord="L:84 B:AKQ4 A:7532 C:K43", syd="L:A63 B:752 A:AQ6 C:AQ52",
         vest="L:KQJT7 A:K9 B:JT9 C:J96", oest="L:952 A:JT84 B:863 C:T87"),
    dict(id="r2", type="raekkefoelge", seed=42, vest_l=5, facit=1, stik=3, planer=["K", "BK", "B"],
         nord="L:84 B:AKQ4 A:75432 C:K4", syd="L:A63 B:752 A:AQ6 C:AQ52",
         vest="L:KQJT7 A:K B:J63 C:8763", oest="L:952 A:JT98 B:T98 C:JT9"),
    dict(id="r3", type="raekkefoelge", seed=43, vest_l=5, facit=2, stik=3, planer=["K", "BC", "BCK"],
         nord="L:84 B:AKT3 A:753 C:KQ43", syd="L:A63 B:Q42 A:AQ62 C:A65",
         vest="L:KQJT7 A:K9 B:J98 C:J92", oest="L:952 A:JT84 B:765 C:T87"),
    dict(id="r4", type="raekkefoelge", seed=44, vest_l=5, facit=1, stik=3, planer=["K", "CK", "C"],
         nord="L:84 B:AKQ A:7532 C:K432", syd="L:A63 B:J84 A:AQ6 C:AQ85",
         vest="L:KQJT7 A:K9 B:T972 C:T6", oest="L:952 A:JT84 B:653 C:J97"),
    dict(id="r5", type="raekkefoelge", negativ=True, seed=45, vest_l=5, facit=0, stik=3, planer=["K", "bK", "b"],
         nord="L:84 B:AK32 A:753 C:KQJ4", syd="L:A63 B:J65 A:AQ62 C:A52",
         vest="L:KQJT7 A:T94 B:Q9 C:T76", oest="L:952 A:KJ8 B:T874 C:983"),
    dict(id="r6", type="raekkefoelge", negativ=True, seed=46, vest_l=5, facit=0, stik=3, planer=["K", "bK", "b"],
         nord="L:84 B:654 A:7532 C:AKQJ", syd="L:A63 B:AK32 A:AQ6 C:762",
         vest="L:KQJT7 A:T94 B:QT C:T54", oest="L:952 A:KJ8 B:J987 C:983"),
]


def tredje_haand(kort_i_farven, udspil):
    return max(kort_i_farven, key=v)


def byg(s):
    """Spillets faste dele: hænder med byttede farver, stik 1–3, planerne og kravet til andre fordelinger."""
    rng = random.Random(s["seed"])
    farver = dict(zip("LABC", rng.sample(FARVER, 4)))
    d = {"farlig": farlig, "holdup": holdup, "tempo": tempo, "raekkefoelge": raekkefoelge}[s["type"]](s)
    nord, syd = haand(d["nord"], farver), haand(d["syd"], farver)
    vist = {"N": nord, "S": syd, "W": haand(s["vest"], farver), "E": haand(s["oest"], farver)}
    for p, h in vist.items():
        assert len(h) == 13, f"{s['id']}: {p} har {len(h)} kort"
    assert len({k for h in vist.values() for k in h}) == 52, f"{s['id']}: dubletter"
    hp = sum({"A": 4, "K": 3, "Q": 2, "J": 1}.get(k[1], 0) for k in syd)
    assert 15 <= hp <= 17, f"{s['id']}: Syd har {hp} hp, men har åbnet 1NT"
    L = farver["L"]
    vl = sorted((k for k in vist["W"] if k[0] == L), key=v, reverse=True)
    sekvens = v(vl[0]) - v(vl[1]) == 1 and v(vl[0]) >= v("xJ") and v(vl[1]) - v(vl[2]) <= 2
    el = sorted((k for k in vist["E"] if k[0] == L), key=v, reverse=True)
    sl = sorted((k for k in syd if k[0] == L), key=v, reverse=True)
    nl = sorted((k for k in nord if k[0] == L), key=v, reverse=True)

    # Stik 1–3: Vest spiller ud; ved sekvens toppen, ellers 4. højeste. Ved dykning spiller Vest fortsat højeste.
    stik = []
    v_rest, n_rest, e_rest, s_rest = list(vl), list(nl), list(el), list(sl)
    for i in range(s["stik"]):
        vk = v_rest[0] if sekvens or i else v_rest[3]
        v_rest.remove(vk)
        nk = n_rest.pop() if n_rest else None
        if i == 0:
            ek = e_rest[-1] if sekvens else e_rest[0]
        else:
            ek = e_rest[-1]
        e_rest.remove(ek)
        es = L + "A"
        if i == s["stik"] - 1:
            sk = es if es in s_rest else max(s_rest, key=v)
        else:
            sk = min((k for k in s_rest if k != es), key=v)
        s_rest.remove(sk)
        # Ved hold-up er Syds kort i stik 1 netop valget, så det står ikke fast.
        stik.append([vk, nk, ek, None if s["type"] == "holdup" else sk])
    return dict(farver=farver, d=d, vist=vist, L=L, sekvens=sekvens, stik=stik)


def passer(s, b, h):
    """Passer fordelingen til udspillet og det, der er set i de første stik?"""
    L, stik = b["L"], b["stik"]
    vl = sorted((k for k in h["W"] if k[0] == L), key=v, reverse=True)
    el = sorted((k for k in h["E"] if k[0] == L), key=v, reverse=True)
    if any(st[0] not in vl or st[2] not in el for st in stik):
        return False
    if len(vl) < 4 or any(sum(k[0] == f for k in h["W"]) > len(vl) for f in FARVER):
        return False
    udspil = stik[0][0]
    if b["sekvens"]:
        if vl[0] != udspil or v(vl[0]) - v(vl[1]) != 1:
            return False
    elif vl[3] != udspil:
        return False
    # Øst følger som vist: højeste kort til et lavt udspil, laveste til en honnør fra en sekvens.
    if stik[0][2] != (el[-1] if b["sekvens"] else el[0]):
        return False
    if s.get("vest_l") and len(vl) != s["vest_l"]:
        return False
    if s.get("slags") == "vest" and len(el) != 3:
        return False
    return True


def fordelinger(s, b, antal):
    rng = random.Random(s["seed"] * 1000)
    faste = b["vist"]["N"] + b["vist"]["S"]
    rest = [f + r for f in FARVER for r in R if f + r not in faste]
    set_ = 0
    forsoeg = 0
    while set_ < antal:
        forsoeg += 1
        assert forsoeg < antal * 20000, f"{s['id']}: for få fordelinger passer"
        rng.shuffle(rest)
        h = {"N": b["vist"]["N"], "S": b["vist"]["S"], "W": rest[:13], "E": rest[13:]}
        if passer(s, b, h):
            set_ += 1
            yield {p: list(x) for p, x in h.items()}


def spil_stik(spil, stik):
    for vk, nk, ek, sk in stik:
        kort = {"W": vk, "N": nk, "E": ek, "S": sk}
        for _ in range(4):
            p = spil.tur()
            k = kort[p]
            if k is None and p == "S":
                return
            if k is None or k not in spil.lovlige():
                k = lav(spil.lovlige())
            spil.spil(k)


def proev(s, antal):
    b = byg(s)
    veje = b["d"]["veje"](b["farver"])
    holdt = [0] * len(veje)
    lag = list(fordelinger(s, b, antal))
    for h in lag:
        for i, (_, politik) in enumerate(veje):
            spil = Spil(h)
            spil_stik(spil, b["stik"])
            holdt[i] += koer(spil, politik(), b["L"]) >= 9
    vist = []
    for _, politik in veje:
        spil = Spil(b["vist"])
        spil_stik(spil, b["stik"])
        vist.append(koer(spil, politik(), b["L"]))
    return b, veje, holdt, vist


def post(args):
    s, antal = args
    if s["type"] == "raekkefoelge":
        s = dict(s, ordener=[bedste_orden(s, byg(s), n) for n in s["planer"]])
    b, veje, holdt, vist = proev(s, antal)
    d, F, L = b["d"], b["farver"], b["L"]
    udspil = b["stik"][0][0]
    return dict(
        id=s["id"], type=s["type"], negativ=bool(s.get("negativ")), kontrakt="3NT", pbn=pbn(b["vist"]),
        udspil=udspil, sekvens=b["sekvens"], stik=b["stik"], facit=d["facit"],
        plan=d.get("plan"),
        spm={k: oversaet(x, F) for k, x in d["spm"].items()},
        svar=d["svar"] or [{k: oversaet(x, F) for k, x in navn.items()} for navn, _ in veje],
        planer=[{"navn": {k: oversaet(x, F) for k, x in navn.items()}, "holdt": holdt[i], "vist": vist[i]} for i, (navn, _) in enumerate(veje)],
        antal=antal, farver=F,
    )


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--antal", type=int, default=ANTAL)
    ap.add_argument("--kun", help="id'er med komma; skriver ikke filen")
    ap.add_argument("--tjek", action="store_true", help="genregn alt og sammenlign med filen")
    a = ap.parse_args()
    valgte = [s for s in SKABELONER if not a.kun or s["id"] in a.kun.split(",")]
    with Pool() as pool:
        poster = pool.map(post, [(s, a.antal) for s in valgte])
    for p in poster:
        print(p["id"], "facit", p["facit"], "holdt", [x["holdt"] for x in p["planer"]], "vist", [x["vist"] for x in p["planer"]], p["pbn"])
    if not a.kun and a.antal == ANTAL:
        tekst = json.dumps({"antal": ANTAL, "spil": poster}, ensure_ascii=False, indent=1) + "\n"
        if a.tjek:
            ens = UD.read_text(encoding="utf-8") == tekst
            print("ens med filen" if ens else "AFVIGER fra filen")
            raise SystemExit(0 if ens else 1)
        UD.write_text(tekst, encoding="utf-8")


if __name__ == "__main__":
    main()
