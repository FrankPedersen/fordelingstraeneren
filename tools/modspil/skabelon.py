"""Målrettet søgning: en skabelon lægger nøglefarverne og de første stik fast, og resten af kortene gives tilfældigt.

    python tools/modspil/skabelon.py <skabelon> [--sek 50] [--ud fil.jsonl]

I skabelonerne er T trumf og F nøglefarven; x er et kort under 10 i farven.
"""
import argparse
import json
import random
import time
from multiprocessing import get_context

from forloeb import FORLOEB
from kf import FARVER, RANG, facit, hp, kort, passer, r, regn, skriv, tal, trumf, opfyldt, laengde

SANS = ['NT', 'NT2', '2NT']
FARVE = [k for k in FORLOEB if k not in SANS]
# navn: (dig, faste kort pr. hånd, stikkene, hvad der er rigtigt)
S = {
    # Tredje runde af F, hvor makker og spilfører er renonce: makker trumfer højt
    'opskaer': ('W', dict(W=[('F', 'AKxxx'), ('T', ['Kx', 'Qxx', 'Jxx', 'Txx', 'Kxx'])], N=[('F', ['Qxxx', 'Jxxx', 'Txxx'])], E=[('F', 'xx')], S=[('F', ['xx', 'Jx', 'Qx'])]),
                ['WAF', 'WKF'], lambda R, F, T: all(k[0] == F for k in R)),
    # Samme stilling fra makkers plads: der trumfes højt
    'trumf-hoejt': ('E', dict(W=[('F', 'AKxxx')], N=[('F', ['Qxxx', 'Jxxx', 'Txxx'])], E=[('F', 'xx'), ('T', ['Jx', 'Tx', 'Qx', 'Jxx', '9x'])], S=[('F', ['xx', 'Jx', 'Qx'])]),
                    ['WAF', 'WKF', 'WxF*'], lambda R, F, T: all(k[0] == T and r(k) <= 5 for k in R)),
    # Spilfører trumfer højt foran dig: lad være med at overtrumfe
    'afslaa': ('W', dict(W=[('F', ['xx']), ('T', ['KTx', 'KTxx', 'K9x', 'A9x', 'AJx', 'ATx', 'QTx', 'Kx', 'Ax', 'KJx'])], N=[('F', ['Qxxx', 'Jxxx', 'xxxx'])], E=[('F', 'AKxxx')], S=[('F', 'xx')]),
               ['WxF', 'EKF', 'ExF!'], lambda R, F, T: all(k[0] != T for k in R)),
    'overtrumf': ('W', None, None, lambda R, F, T: all(k[0] == T for k in R)),
    # Fire trumf og en lang farve: spilføreren tvinges til at trumfe
    'pres': ('W', dict(W=[('F', ['KQJxx', 'KQTxx', 'KQJx', 'QJTxx']), ('T', ['Axxx', 'ATxx', 'Kxxx', 'A9xx'])], N=[('F', ['xxx', 'xx', 'xxxx', 'Jxx'])], S=[('F', ['A', 'Ax', 'Axx'])]),
             ['WhF', 'StT'], lambda R, F, T: all(k[0] == F for k in R)),
    'pres-kort': ('W', dict(W=[('F', ['KQJxx', 'KQTxx', 'QJTxx']), ('T', ['Axxx', 'ATxx', 'Axx'])], N=[('F', ['x', 'xx']), ('T', ['xxx', 'Jxx', 'Qxx', 'xxxx'])], S=[('F', ['Ax', 'Axx'])]),
                  ['WhF', 'StT'], lambda R, F, T: all(k[0] != F for k in R)),
    # Makker har de fire trumf, du er inde i en sidefarve
    'pres-makker': ('E', dict(E=[('F', ['Axxx', 'Axxxx', 'KJxxx']), ('T', ['x'])], N=[('F', ['xxx', 'xxxx', 'Jxx', 'Qxx']), ('T', ['xxx', 'Qxx', 'Jxx'])], S=[('F', ['xx', 'Kx', 'Qx'])]),
                    ['WxF'], lambda R, F, T: all(k[0] == F for k in R)),
    # Udspillet ligner en single, men er det ikke altid
    'single': ('E', dict(E=[('F', ['Axx', 'Axxx'])], N=[('F', ['KQxx', 'QJxx', 'KJxxx', 'QJTx', 'KQJxx', 'KTxx'])], W=[('F', ['xx', 'x'])]),
               ['WxF'], lambda R, F, T: True),
    # Et sikkert kort: honnørerne i sidefarverne bliver liggende
    'passiv-ak': ('W', dict(W=[('F', ['AKxx', 'AKxxx', 'AKx']), ('T', ['xxx', 'xx', 'xxxx'])], N=[('F', ['Qxx', 'Qxxx', 'QJx', 'QTx'])]),
                  ['WAF'], lambda R, F, T: all(k[0] not in (F, ) and not any(x in k[1] for x in 'KQJ') for k in R) and any(k[0] == T for k in R)),
    'passiv-es': ('W', dict(W=[('F', ['QJTx', 'QJ9x', 'JT9x', 'QJTxx']), ('T', ['Axx', 'Ax'])]),
                  ['WhF', 'StT'], lambda R, F, T: all(k[0] in (F, T) for k in R)),
    'passiv-e': ('E', dict(E=[('F', ['Axx', 'Axxx', 'Ax']), ('T', ['xxx', 'xx'])], N=[('F', ['KQx', 'KJx', 'KQxx', 'QJxx', 'KJTx'])], W=[('F', ['xx', 'xxx'])]),
                 ['WxF'], lambda R, F, T: any(k[0] == T for k in R)),
    # Bordet er kort i F: en trumf nu koster spilføreren en trumfning på bordet
    'trumfskift': ('W', dict(W=[('F', ['AKxx', 'AKTx', 'AKxxx', 'AKJx', 'AKJxx']), ('T', ['xxx', 'xx', 'xxxx', 'Axx'])], N=[('F', ['x', 'xx']), ('T', ['xxx', 'Qxx', 'Jxx', 'xxxx'])]),
                   ['WAF'], lambda R, F, T: all(k[0] == T for k in R)),
    'trumfskift-e': ('E', dict(E=[('F', ['Axxx', 'AKxx', 'AQxx', 'AJxx']), ('T', ['xxx', 'xx', 'x', 'Axx'])], N=[('F', ['x', 'xx']), ('T', ['xxx', 'Qxx', 'Jxx', 'xxxx'])]),
                     ['WxF'], lambda R, F, T: all(k[0] == T for k in R)),
    # Makkers lange farve: din honnør er i vejen
    'afblok-es': ('E', dict(W=[('F', ['KQJxx', 'KQTxx', 'KQJTx', 'KQJxxx'])], E=[('F', ['Ax'])], N=[('F', ['xxx', 'xx', 'Txx'])]),
                  ['WKF*'], lambda R, F, T: all(k == F + 'A' for k in R)),
    'afblok-k': ('E', dict(W=[('F', ['QJTxx', 'QJ9xx', 'QJTxxx'])], E=[('F', ['Kx'])], N=[('F', ['xxx', 'xx', 'xxxx'])]),
                 ['WQF*'], lambda R, F, T: all(k == F + 'K' for k in R)),
    'afblok-nej': ('E', dict(W=[('F', ['KQJxx', 'KQTxx', 'KQJx', 'KQTx'])], E=[('F', ['Ax', 'Axx'])], N=[('F', ['Txxx', 'Jxxx', 'JTx', 'J9xx', 'T9xx'])]),
                   ['WKF*'], lambda R, F, T: all(k[1] != 'A' for k in R)),
    # Sans: L er bordets lange farve uden toppen, og G er sidefarven med bordets eneste indkomst
    'merrimac': ('E', dict(N=[('L', ['KQJxx', 'KQJxxx', 'KQTxxx', 'QJTxxx', 'KQxxxx', 'KQTxx', 'QJTxx']), ('G', ['Ax', 'Axx'])], E=[('L', ['Axx', 'Ax', 'Kxx', 'Axxx']), ('G', ['Kx', 'Kxx', 'KTx', 'Kxxx', 'KTxx', 'Qxx', 'QTx'])], W=[('F', ['xxxx', 'Jxxx', 'Txxx', 'Qxxx', 'QTxx', 'Jxxxx'])]),
                 ['WxF'], lambda R, F, T: all(k[1] in 'KQ' for k in R)),
    'merrimac-nej': ('E', None, None, lambda R, F, T: not any(k[1] in 'KQ' for k in R)),
}
S['merrimac-nej'] = ('E', S['merrimac'][1], S['merrimac'][2], S['merrimac-nej'][3])
UDEN_TRUMF = {'afblok-es', 'afblok-k', 'afblok-nej', 'merrimac', 'merrimac-nej'}
S['overtrumf'] = ('W', S['afslaa'][1], S['afslaa'][2], S['overtrumf'][3])


def giv(rng, navn):
    dig, faste, manus, rigtigt = S[navn]
    n = rng.choice(SANS if navn in UDEN_TRUMF else FARVE)
    fl = FORLOEB[n]
    T = trumf(fl['kontrakt'])
    F = rng.choice([f for f in FARVER if f != T])
    G, L = rng.sample([f for f in FARVER if f not in (F, T)], 2)
    h = {p: [] for p in 'NESW'}
    laaste = {p: set() for p in h}
    frie = {f: [f + x for x in RANG] for f in FARVER}
    x_er = []
    for p, l in faste.items():
        for f, m in l:
            f = {'F': F, 'T': T, 'G': G, 'L': L}[f]
            m = rng.choice(m) if isinstance(m, list) else m
            for c in m:
                if c == 'x':
                    x_er.append((p, f))
                else:
                    if f + c not in frie[f]:
                        return None
                    frie[f].remove(f + c)
                    h[p].append(f + c)
            laaste[p].add(f)
    fuld = sum(f == F for _, f in x_er) + sum(k[0] == F for v in h.values() for k in v) == 13
    for p, f in x_er:
        v = [k for k in frie[f] if r(k) >= (0 if fuld and f == F else 4 + (f in (F, L)))]
        if not v:
            return None
        k = rng.choice(v)
        frie[f].remove(k)
        h[p].append(k)
    basis = {p: list(v) for p, v in h.items()}
    rest0 = [k for f in FARVER for k in frie[f]]
    k_ = fl['krav']
    for _ in range(3000):
        h = {p: list(v) for p, v in basis.items()}
        rest = list(rest0)
        rng.shuffle(rest)
        ok = True
        for k in sorted(rest, key=lambda k: k[0] not in (F, T, G, L)):
            v = [p for p in h if len(h[p]) < 13 and k[0] not in laaste[p]]
            if not v:
                ok = False
                break
            h[rng.choices(v, [13 - len(h[p]) for p in v])[0]].append(k)
        if not ok or any(len(v) != 13 for v in h.values()):
            continue
        if k_['S']['hp'][0] <= hp(h['S']) <= k_['S']['hp'][1] and opfyldt(tal(h['S']), k_['S']) and opfyldt(tal(h['N']), k_['N']) and all(
                not k_.get('pas') or opfyldt(tal(h[p]), {'pas': k_['pas']}) for p in 'EW'):
            return n, fl, h, F, T, dig, manus, (lambda R, F_, T_: rigtigt(R, F_, T_) and (navn != 'merrimac' or all(k[0] == G for k in R)))
    return None


def spil(rng, h, F, T, manus):
    """Skabelonens første stik: 'WAF' = Vest spiller esset i F, 'h' = højeste, 'x' = laveste, '*' = makker af Vest skal
    vælge, '!' = Syd trumfer med en honnør, og Vest skal vælge, 't' = høj trumf fra Syd, som Vest tager med esset."""
    h = {p: sorted(v, key=r) for p, v in h.items()}
    ud = []

    def laeg(p, k):
        ud.append(k)
        h[p].remove(k)

    def lav(p, f):
        v = [k for k in h[p] if k[0] == f]
        return v[-1] if v else None

    for m in manus:
        p, hvad, f = m[0], m[1], F if m[2] == 'F' else T
        egne = [k for k in h[p] if k[0] == f]
        if not egne:
            return None
        k = next((k for k in egne if k[1] == hvad), None) if hvad in 'AKQ' else egne[0] if hvad == 'h' else lav(p, f)
        if hvad == 't':
            k = next((k for k in egne if k[1] in 'KQ'), None)
        if m.endswith('!'):
            k = egne[0]
        if k is None:
            return None
        if m == 'WxF' and len(egne) == 2:
            k = egne[0]
        laeg(p, k)
        bedst = (p, k)
        for i in range(1, 4):
            q = 'NESW'[('NESW'.index(p) + i) % 4]
            if m.endswith('*') and q == 'E' or m.endswith('!') and q == 'W':
                return ud
            v = [c for c in h[q] if c[0] == f]
            if m.endswith('!') and q == 'S':
                t = [c for c in h['S'] if c[0] == T and c[1] in 'KQJT']
                if v or not t:
                    return None
                c = t[-1]
            elif q == 'E' and p == 'W' and v and hvad in 'AKh':
                c = v[0] if len(v) == 2 and r(v[0]) > 3 else v[-1]          # høj-lav fra doubleton
            elif hvad == 't' and q == 'W':
                if not v or v[0][1] not in 'AK' or r(v[0]) > r(k):
                    return None
                c = v[0]
            elif q == 'S' and hvad == 'h' and v and r(v[0]) < r(bedst[1]):
                c = v[0]
            elif q == 'E' and hvad == 'x' and v:
                c = v[0]
            else:
                c = v[-1] if v else None
            if c is None:
                return None
            laeg(q, c)
            if c[0] == bedst[1][0] and r(c) < r(bedst[1]) or c[0] == T != bedst[1][0]:
                bedst = (q, c)
    return ud


def et(arg):
    navn, seed = arg
    rng = random.Random(f'{navn}{seed}')
    g = giv(rng, navn)
    if not g:
        return None
    n, fl, h, F, T, dig, manus, rigtigt = g
    ud = spil(rng, h, F, T, manus)
    if not ud:
        return None
    m = 'E' if dig == 'W' else 'W'
    if dig == 'E' and not passer(h['S'], h[m], m, fl, ud[0], T):
        return None
    try:
        res, _ = regn(skriv(h['N']), skriv(h[dig]), dig, ud, fl['kontrakt'], fl, antal=100, seed=seed)
    except AssertionError:
        return None
    if not res:
        return None
    R, klar = facit(res)
    if not klar or not rigtigt(R, F, T):
        return 0
    return dict(tema=navn, seed=seed, forloeb=n, nord=skriv(h['N']), dig=skriv(h[dig]), plads=dig, spillet=ud, rigtige=R, teknik=True,
                res={k: [round(a, 2), round(c, 3)] for k, (a, c) in sorted(res.items(), key=lambda x: -x[1][0])}, S=skriv(h['S']), mk=skriv(h[m]))


if __name__ == '__main__':
    a = argparse.ArgumentParser()
    a.add_argument('navn', choices=S)
    a.add_argument('--sek', type=float, default=50)
    a.add_argument('--fra', type=int, default=0)
    a.add_argument('--ud')
    a.add_argument('--proc', type=int, default=4)
    a = a.parse_args()
    t0, n, ud = time.time(), 0, []
    with get_context('fork').Pool(a.proc) as pool:
        for x in pool.imap_unordered(et, ((a.navn, s) for s in range(a.fra, a.fra + 10 ** 7)), chunksize=2):
            n += x is not None
            if x:
                ud.append(x)
            if time.time() - t0 > a.sek:
                pool.terminate()
                break
    print(f'{a.navn}: {n} stillinger regnet, {len(ud)} klare')
    if a.ud:
        with open(a.ud, 'a', encoding='utf-8') as f:
            f.writelines(json.dumps(x) + '\n' for x in ud)
