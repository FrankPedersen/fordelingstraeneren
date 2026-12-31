"""Skriver src/spilplan/content/optaelling.json: de 12 spil i Tæl modspillerne ud (SPEC-taelmodspillerne.md).

    python3 tools/optaelling/byg.py --skriv      # skriver filen
    python3 tools/optaelling/byg.py --eksakt     # den eksakte søgning uden indsigt i de skjulte kort (ca. 8 minutter)

Uden valg tjekkes, at filen på disken er den, scriptet skriver. Filen rettes aldrig i hånden.
"""
import json, os, sys, time
from motor import *
from meldinger import melding
from skabeloner import SKABELONER, byg, byt, nyt
from loeser import Loeser, bedste, mulige_lag

UD = os.path.join(os.path.dirname(__file__), '../../src/spilplan/content/optaelling.json')
SAEDE = 'NESW'

# id, niveau, skabelon, Vests længder ♠♥♦♣, Vests spærremelding, ekstra stik før stoppet
# Sans-skabelonerne kan have farverne byttet om (gammel farve -> ny), så samme to hænder ikke ses igen.
SKABELONER.update({
    't7topH': byt(SKABELONER['t7top'], {'D': 'H', 'H': 'D'}),
    't7C': byt(SKABELONER['t7'], {'D': 'C', 'C': 'D'}),
})

VALG = [
    ('o01', 1, 'p', (2, 7, 2, 2), '3H', 0),
    ('o02', 1, 't3b', (1, 4, 2, 6), None, 1),
    ('o03', 1, 't7top', (2, 6, 2, 3), None, 0),
    ('o04', 1, 't3bS', (4, 1, 4, 4), None, 0),
    ('o05', 2, 't6', (0, 1, 5, 7), '3C', 1),
    ('o06', 2, 't7topH', (6, 2, 1, 4), None, 0),
    ('o07', 2, 't6C', (1, 5, 5, 2), None, 0),
    ('o08', 3, 't7', (2, 2, 2, 7), None, 0),
    ('o09', 3, 't6H', (1, 2, 3, 7), '3C', 0),
    ('o10', 2, 't6C', (6, 1, 1, 5), None, 0),
    ('o11', 3, 't7S', (5, 1, 1, 6), None, 0),
    ('o12', 3, 't7C', (1, 3, 7, 2), None, 0),
]
# Niveau 3: efter hvilket stik der spørges, om der er talt nok (regnet fra det stik, hvor den afgørende farve er kendt).
VALGSTIK = {'o08': 0, 'o09': -2, 'o11': -2, 'o12': 0}


def laengder(sk, ws):
    k = SUITS.index(sk['krit'])
    ude = 7 if 'haender' in sk else 13 - sum(c[0] == sk['krit'] for c in hand(sk['nord']) | hand(sk['syd']))
    return ws[k], ude - ws[k]


def aabning(sk, mark):
    """Syds åbning efter systemfilen; None, når Vest har spærret foran."""
    return None if mark else melding('opening', hand(sk['syd']))


def passer(v, o, aab, mark):
    """Modparten melder kun det, meldeforløbet viser."""
    if mark:
        return melding('opening', v) == mark
    return melding('over-' + aab, v) is None and melding('over-' + aab, o) is None


def froe(sk, ws, mark, delay, maks=4000):
    a, b = laengder(sk, ws)
    aab = aabning(sk, mark)
    for seed in range(maks):
        sp = nyt(sk, ws, seed)
        v, o = sp.start[W], sp.start[E]
        if a != b and sk['krit'] + 'Q' not in (v if a > b else o):
            continue
        if not passer(v, o, aab, mark):
            continue
        try:
            r = byg(sk, ws, seed)
            if r and delay:
                r = byg(sk, ws, seed, r['kendt'] + delay)
        except (AssertionError, ValueError, IndexError):
            continue
        if r:
            return r
    raise SystemExit(f'intet frø: {ws}')


def meldinger(sk, mark):
    """Meldeforløbet fra giveren. Syd er spilfører."""
    slut = sk['kontrakt']
    if mark:
        if sk['trumf']:
            return 'W', [mark, 'P', 'P', '3' + sk['trumf'], 'P', slut, 'P', 'P', 'P']
        # Nord har de store kort og dobler; Syd nævner sans først og er spilfører.
        return 'W', [mark, 'X', 'P', '3NT', 'P', slut, 'P', 'P', 'P']
    syd = melding('opening', hand(sk['syd']))
    nord = [sum(c[0] == s for c in hand(sk['nord'])) for s in SUITS]
    if sk['trumf'] or syd[1] == 'N':
        return 'S', [syd, 'P', slut, 'P', 'P', 'P']
    over = 'CDHS'
    svar = next((s for s in over[over.index(syd[1]) + 1:] if nord[SUITS.index(s)] >= 4), None)
    # Har Nord ingen ny firfarve, meldes en trefarve som ventemelding.
    svar = '1' + svar if svar else next('2' + s for n in (4, 3) for s in over if nord[SUITS.index(s)] >= n and s != syd[1])
    nt = '1NT' if svar[0] == '1' else '2NT'
    return 'S', [syd, 'P', svar, 'P', nt, 'P', slut, 'P', 'P', 'P']


def kendt_stik(sk, ws, r):
    """Efter hvilket stik hver farves fordeling er sikker (0 = fra start)."""
    sp = r['spil']
    ny = Spil([sp.start[i] for i in range(4)], sp.trumf, sp.krit)
    ud = {}
    for k in range(len(sp.spillet) + 1):
        if k:
            trick = sp.spillet[k - 1]
            ny.turn = trick[0][0]
            ny.stik(trick[0][1], [c for _, c in trick[1:]])
            assert ny.spillet[-1] == trick
        for s in SUITS:
            if s not in ud and ny.kendt_farve(s):
                ud[s] = k
    return ud


def linje_holder(sp, svar):
    """Facits linje mod alle fordelinger med damen, hvor tallene siger: modspillet må lægge hvad som helst i farven."""
    from loeser import mulige_lag
    kr = sp.krit
    hos = {'vest': 1, 'oest': 0}.get(svar)
    for e, w in mulige_lag(sp):
        lag = (e, w)
        if hos is not None and kr + 'Q' not in lag[hos]:
            continue
        ns = {p: {c for c in sp.h[p] if c[0] == kr} for p in NS}
        ew = {E: {c for c in e if c[0] == kr}, W: {c for c in w if c[0] == kr}}
        if not spil_linje(ns, ew, svar, kr):
            return False
    return True


def spil_linje(ns, ew, svar, kr):
    """Top: esset og kongen. Knibning: modhåndens honnør først, derefter en lille mod J eller 10."""
    q = kr + 'Q'

    def stik(ns, ew, ledet_af, valg, rest):
        orden = [(ledet_af + i) % 4 for i in range(4)]

        def gaa(i, trick, ns, ew):
            if i == 4:
                w = vinder(trick, None) if len(trick) else ledet_af
                return w in NS and rest(ns, ew)
            p = orden[i]
            hand_ = ns[p] if p in NS else ew[p]
            if not hand_:
                return gaa(i + 1, trick, ns, ew)
            muligt = [valg(p, trick, hand_)] if p in NS else list(hand_)
            for c in muligt:
                n2, e2 = dict(ns), dict(ew)
                (n2 if p in NS else e2)[p] = hand_ - {c}
                if not gaa(i + 1, trick + [(p, c)], n2, e2):
                    return False
            return True
        return gaa(0, [], ns, ew)

    lav = lambda h: min(h, key=rang)
    hoej = lambda h: max(h, key=rang)
    if svar == 'top':
        a = next(p for p in NS if kr + 'A' in ns[p])
        k = next(p for p in NS if kr + 'K' in ns[p])
        return stik(ns, ew, a, lambda p, t, h: kr + 'A' if kr + 'A' in h else lav(h),
                    lambda n, e: stik(n, e, k, lambda p, t, h: kr + 'K' if kr + 'K' in h else lav(h), lambda n2, e2: q not in e2[E] | e2[W]))
    mod = S if svar == 'oest' else N           # hånden med J eller 10
    fra = (mod + 2) % 4
    top = hoej(ns[fra])

    def anden(p, t, h):
        if p == mod:
            sidst = [c for c in h if rang(c) in (rang(kr + 'T'), rang(kr + 'J'))]
            q_lagt = any(c == q for _, c in t)
            return hoej(h) if q_lagt else sidst[0]
        return lav(h)

    def tredje(n, e):
        # kongen/esset i knibehånden tager det sidste stik
        m = hoej(n[mod])
        return stik(n, e, mod, lambda p, t, h: m if p == mod else lav(h), lambda n2, e2: True)

    return stik(ns, ew, fra, lambda p, t, h: top if p == fra else lav(h), lambda n, e: stik(n, e, fra, anden, tredje))


def byg_alle():
    ud = []
    for navn, niveau, t, ws, mark, delay in VALG:
        sk = SKABELONER[t]
        r = froe(sk, ws, mark, delay)
        sp = r['spil']
        a, b = laengder(sk, ws)
        svar = 'top' if a == b else ('vest' if a > b else 'oest')
        assert linje_holder(sp, svar), navn
        giver, forloeb = meldinger(sk, mark)
        kendt = kendt_stik(sk, ws, r)
        stop = len(sp.spillet)
        post = dict(id=navn, niveau=niveau, kontrakt=sk['kontrakt'], giver=giver, meldinger=forloeb, markant=bool(mark),
                    haender={SAEDE[p]: pbn(sp.start[p]) for p in range(4)},
                    stik=[[c for _, c in tr] for tr in sp.spillet], udspillere=''.join(SAEDE[tr[0][0]] for tr in sp.spillet),
                    inde=SAEDE[sp.turn], krit=sk['krit'], svar=svar, laengder=[a, b], kendt=kendt)
        if niveau == 1:
            kendte = sorted((k, SUITS.index(s), s) for s, k in kendt.items() if 0 < k <= stop and s != sk['krit'])
            foerste = kendte[0]
            ukendt = next((k, s) for k in range(1, stop) for s in SUITS if s != sk['krit'] and s != foerste[2] and kendt.get(s, 99) > k)
            post['pauser'] = sorted([dict(efter=foerste[0], farve=foerste[2]), dict(efter=ukendt[0], farve=ukendt[1])], key=lambda p: p['efter'])
        if navn in VALGSTIK:
            post['valg'] = dict(efter=kendt[sk['krit']] + VALGSTIK[navn])
        ud.append(post)
    return ud


def dds():
    """Kort for kort med åbne kort: modspillet forærer intet, og spilfører spilder intet."""
    from endplay.types import Deal, Player, Denom, Card
    from endplay.dds import solve_board
    spiller = [Player.north, Player.east, Player.south, Player.west]
    denom = {None: Denom.nt, 'S': Denom.spades, 'H': Denom.hearts, 'D': Denom.diamonds, 'C': Denom.clubs}
    for p in byg_alle():
        trumf = p['kontrakt'][1] if p['kontrakt'][1] in SUITS else None
        h = {x: hand(p['haender'][x]) for x in 'NESW'}
        taget = 0

        def vaerdi(ud, lagt):
            """Højeste antal stik NS kan få, når `ud` spillede ud, og `lagt` ligger på bordet."""
            fra = 'NESW'.index(ud)
            start = {x: set(h[x]) for x in 'NESW'}
            for i, c in enumerate(lagt):
                start['NESW'[(fra + i) % 4]].add(c)
            if not any(start.values()):
                return taget
            d = Deal('N:' + ' '.join(pbn(start[x]) for x in 'NESW'), first=spiller[fra], trump=denom[trumf])
            for c in lagt:
                d.play(Card(c))
            bedst = max(n for _, n in solve_board(d))
            tur = (fra + len(lagt)) % 4
            rest = len(start[ud])
            return taget + (bedst if tur % 2 == 0 else rest - bedst)

        foer = vaerdi(p['udspillere'][0], [])
        for nr, stik in enumerate(p['stik']):
            ud = p['udspillere'][nr]
            fra = 'NESW'.index(ud)
            for i, c in enumerate(stik):
                x = 'NESW'[(fra + i) % 4]
                h[x].remove(c)
                if i < 3:
                    efter = vaerdi(ud, stik[:i + 1])
                else:
                    v = (fra + max(range(4), key=lambda j: kraft(stik, j, trumf))) % 4
                    taget += v % 2 == 0
                    efter = vaerdi('NESW'[v], [])
                if x in 'NS':
                    assert efter >= foer, (p['id'], stik, c, 'spilfører spilder', foer, efter)
                else:
                    assert efter <= foer, (p['id'], stik, c, 'modspillet forærer', foer, efter)
                foer = efter
        print(p['id'], p['kontrakt'], 'ok, NS kan højst få', foer, flush=True)


def kraft(stik, i, trumf):
    c, ledet = stik[i], stik[0][0]
    return (2 if c[0] == trumf else 1 if c[0] == ledet else 0, rang(c))


def tekst():
    linjer = [json.dumps(p, ensure_ascii=False, separators=(',', ':')) for p in byg_alle()]
    return '{"spil":[\n' + ',\n'.join(linjer) + '\n]}\n'


class LinjeLoeser(Loeser):
    """Spilføreren holdes til facits spillemåde: en honnør først og derefter lille mod saksen (eller esset og kongen)."""

    def __init__(self, sp, behov, krit, svar):
        super().__init__(sp.trumf, behov)
        self.k, self.svar = krit, svar
        self.n0 = sum(c[0] == krit for c in sp.h[N])

    def tilladt(self, nsh, k, trick, kort):
        if trick and trick[0][1][0] != self.k:
            return [c for c in kort if c[0] != self.k] or kort      # intet afkast i den afgørende farve
        egne = [c for c in kort if c[0] == self.k]
        runde = self.n0 - sum(c[0] == self.k for c in nsh[0]) - (1 if any(p == N for p, _ in trick) else 0)
        if not egne or runde >= 2:
            return kort
        andre = [c for c in kort if c[0] != self.k]
        lagt = [c[1] for _, c in trick]
        lille = [c for c in egne if c[1] not in 'AKQJT']

        def kun(rangene):       # er kortet spillet eller slået sammen med et lige så godt, er alle tilladt
            return [c for c in egne if c[1] in rangene] or egne

        if self.svar == 'top':
            if not trick:
                return lille + [c for c in egne if c[1] in 'AK'] + andre
            return lille if 'A' in lagt or 'K' in lagt else kun('AK')
        foerst, fra, saks = ('A', N, 'T') if self.svar == 'oest' else ('K', S, 'J')
        if runde == 0:
            if not trick:
                return lille + [c for c in egne if c[1] == foerst] + andre
            return lille if foerst in lagt else kun(foerst)
        if not trick:
            return lille + andre if (N if k == 0 else S) == fra else andre
        return kun('AK') if 'Q' in lagt else kun(saks)


def linje_holder_facit(sp, behov, krit, svar):
    """Antal fordelinger, facits spillemåde vinder fra stoppet."""
    lag = mulige_lag(sp)
    l = LinjeLoeser(sp, behov, krit, svar)
    r = l.front((frozenset(sp.h[N]), frozenset(sp.h[S])), tuple(lag), (1 << len(lag)) - 1, (), sp.turn, sp.vundne)
    return max(bin(v).count('1') for v in r)


def eksakt():
    for navn, niveau, t, ws, mark, delay in VALG:
        sk = SKABELONER[t]
        sp = froe(sk, ws, mark, delay)['spil']
        a, b = laengder(sk, ws)
        t0 = time.time()
        bedst, n = bedste(sp, sk['behov'])
        forv = max(a, b) / (a + b) if a != b else 1
        linje = linje_holder_facit(sp, sk['behov'], sk['krit'], 'top' if a == b else 'vest' if a > b else 'oest')
        ok = abs(bedst / n - forv) < 1e-9 and linje == bedst
        print(navn, f'bedste {bedst}/{n} = {bedst / n:.0%}, facit {forv:.0%}', 'OK' if ok else 'FEJL', f'{time.time() - t0:.0f} s', flush=True)
        assert ok, navn


if __name__ == '__main__':
    if '--dds' in sys.argv:
        dds()
    elif '--eksakt' in sys.argv:
        eksakt()
    elif '--skriv' in sys.argv:
        open(UD, 'w', encoding='utf-8').write(tekst())
        print('skrev', os.path.relpath(UD))
    else:
        assert open(UD, encoding='utf-8').read() == tekst(), 'optaelling.json er ikke den, scriptet skriver'
        print('optaelling.json er ajour')
