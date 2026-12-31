"""Søger spil til "Flere valg i samme spil": to eller flere valg efter hinanden for samme modspiller, der ikke er oplagte.

    python tools/modspil/soeg_flere.py <første seed> <sekunder> <ud.jsonl>

Linjerne i `ud.jsonl` er kandidater, regnet over 80 fordelinger. En kandidat skrives ind i kortfoering.json med
`videre`, `slut` og `eksempel`, og `kortfoering_kontrol.py --skriv` regner tallene og afviser den, hvis et krav ikke holder.
"""
import json, random, sys, time
from multiprocessing import get_context

from flere import makkers_udspil, oplagt, streng
from forloeb import FORLOEB
from kf import aftalt, facit, kort, laengde, passer, regn, skriv, trumf, vinder
from soeg import giv, beslutninger, vaelg

def er_streng(b, p, tr, rigtige):
    h = {q: list(b['h'][q]) + [k for x, k in b['igang'] if x == q] for q in b['h']}
    return streng(h, b['spillet'], p, tr, rigtige)


def vaelger(rng, p, holder, h, igang, tr, bruger):
    """Makkers udspil følger aftalen, når dobbeltdummy tillader det."""
    if p in 'EW' and p != bruger and not igang:
        ok = [k for k in holder if aftalt(h[p], k[0], tr) == k]
        if ok:
            holder = ok
    return vaelg(rng, p, holder, h, igang, tr)


def naturlig_nord(n, nord):
    """Bordets hånd må ikke være en, der aldrig ville melde sådan: ingen single eller seksfarve mod sans."""
    if n not in ('NT', 'NT2', '2NT'):
        return True
    return all(2 <= laengde(nord, f) <= 5 for f in 'SHDC')


def klar_facit(res):
    rg, klar = facit(res)
    return rg if klar else None

def et(seed):
    rng = random.Random(seed)
    n, fl, h = giv(rng, list(FORLOEB))
    tr = trumf(fl['kontrakt'])
    maal = int(fl['kontrakt'][0]) + 6
    if not naturlig_nord(n, h['N']):
        return None
    ud = []
    tilstand = rng.getstate()
    for p in 'EW':
        rng.setstate(tilstand)
        alle = list(beslutninger(rng, h, tr, 9, lambda *a, p=p: vaelger(*a, bruger=p)))
        mine = [b for b in alle if b['p'] == p]
        kand = [b for b in mine if b['nr'] <= 7 and er_streng(b, p, tr, [k for k in b['v'] if b['v'][k] == max(b['v'].values())])]
        if len(kand) < 2:
            continue
        ew0 = sum(vinder(s, tr)[0] in 'EW' for _, s in kand[0]['stik'])
        if ew0 + max(kand[0]['v'].values()) < 14 - maal:
            continue
        mk = 'W' if p == 'E' else 'E'
        if not passer(h['S'], h[mk], mk, fl, kand[0]['spillet'][0], tr):
            continue
        fund = []
        for b in kand:
            res, _ = regn(skriv(h['N']), skriv(h[p]), p, b['spillet'], fl['kontrakt'], fl, antal=80, seed=seed % 97 + 1)
            if not res:
                break
            rg = klar_facit(res)
            if rg and er_streng(b, p, tr, rg):
                fund.append((b, rg))
        # Det første valg må heller ikke være oplagt
        if fund and oplagt({q: list(fund[0][0]['h'][q]) + [k for x, k in fund[0][0]['igang'] if x == q] for q in 'NESW'}, fund[0][0]['spillet'], p, tr, fund[0][1]):
            continue
        if len(fund) >= 2:
            ud.append(dict(seed=seed, forloeb=n, plads=p, N=skriv(h['N']), dig=skriv(h[p]), S=skriv(h['S']), mk=skriv(h[mk]),
                           valg=[dict(nr=b['nr'], spillet=b['spillet'], rigtige=rg, igang=len(b['igang'])) for b, rg in fund],
                           alle=[dict(nr=b['nr'], spillet=b['spillet']) for b in mine]))
    return ud or None

if __name__ == '__main__':
    t0 = time.time()
    fra, sek = int(sys.argv[1]), float(sys.argv[2])
    n = 0
    with get_context('fork').Pool(4) as pool, open(sys.argv[3], 'a') as f:
        for x in pool.imap_unordered(et, range(fra, 10**8), chunksize=4):
            n += 1
            if x:
                for y in x:
                    f.write(json.dumps(y) + '\n'); f.flush()
            if n % 2000 == 0:
                print(n, flush=True)
            if time.time() - t0 > sek:
                pool.terminate(); break
    print('færdig', n)
