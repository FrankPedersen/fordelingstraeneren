"""Facit til Kortføring (docs/specs/SPEC-kortfoering-i-modspil.md, 4.4).

    python tools/modspil/kortfoering_kontrol.py --skriv [--kun ap1,bf2]   regner og skriver tal, eksempel og meldeforløb
    python tools/modspil/kortfoering_kontrol.py --tjek [--kun …]          regner med et andet seed og sammenligner

Hver opgave regnes over 1.000 fordelinger, som passer med meldinger, udspilsaftaler, spillede kort og renoncer (eller
over alle, når der findes færre). En
opgave godkendes, når de rigtige kort er klart bedre end de andre, og når et andet seed og de løse krav (kun point og
længder) peger på det samme kort. Opgaver med `noegle` (Tæl spilføreren ned) er ren udledning (`optael.py`),
og opgaver med `aaben` (alle fire hænder er åbne) er dobbeltdummy på det ene spil, og opgaver med `videre` (flere valg i samme
spil) kontrolleres af `flere.py`. Kræver endplay 0.5.12 og numpy.
"""
import argparse
import json
import sys
from multiprocessing import Pool

from endplay.dds import solve_board

import flere
from aaben_soeg import i_foelge
from forloeb import FORLOEB
from kf import FARVER, FIL, HP, PLADSER, bord, facit, hp, indhold, kort, laengde, navn, passer, regn, skriv, spil_igennem, trumf
from optael import udled

ANTAL = 1000


def lovlig(o):
    fl = FORLOEB[o['forloeb']]
    hist, _, tur, _, _ = spil_igennem(o['spillet'], trumf(fl['kontrakt']))
    n, d = kort(o['nord']), kort(o['dig'])
    fejl = []
    if len(set(n)) != 13 or len(set(d)) != 13 or set(n) & set(d):
        fejl.append('hænderne har ikke 26 forskellige kort')
    if 'noegle' not in o and tur != o['plads']:
        fejl.append(f'{tur} er i tur')
    if any(k not in {'N': n, o['plads']: d}[p] for p, k in hist if p in ('N', o['plads'])):
        fejl.append('et spillet kort er ikke i hånden')
    if len({k for _, k in hist}) != len(hist):
        fejl.append('et kort er spillet to gange')
    return fejl


def eksempel(ud, rigtige, maal, ew_krav, o):
    """En fordeling, hvor valget afgør kontrakten (ellers den største forskel), med en typisk hånd hos Syd."""
    def noegle(x):
        s, m, v = x
        bet = all(v[k] >= ew_krav for k in rigtige) and all(v[k] < ew_krav for k in v if k not in rigtige)
        delvis = all(v[k] >= ew_krav for k in rigtige) and any(v[k] < ew_krav for k in v if k not in rigtige)
        forskel = min(v[k] for k in rigtige) - sum(v[k] for k in v if k not in rigtige) / max(1, len(v) - len(rigtige))
        t = trumf(FORLOEB[o['forloeb']]['kontrakt'])
        hos_makker = sum(k[0] == t for k in m)
        typisk = not t or (hos_makker == 4 if o['tema'] == 'trumfpres' and o['plads'] == 'E' else hos_makker <= 3)
        smal = max(sum(k[0] == f for k in m) for f in 'SHDC') <= 6   # en syvfarve er for bred ved siden af feltet
        return (bet, delvis, typisk, smal, round(forskel, 2))
    bedst = max(ud, key=noegle)
    bet, delvis, *_ = noegle(bedst)
    return dict(syd=skriv(bedst[0]), makker=skriv(bedst[1]), afgoer=bet or delvis, **({'af': len(ud)} if len(ud) < ANTAL else {}))


def optaelling(o, fl):
    """Form 2: præcis én fordeling passer, og nøglekortet følger af udledningen. Ingen dobbeltdummy."""
    fejl = []
    former, vist, hos = udled(o['nord'], o['dig'], o['plads'], o['spillet'], fl)
    s, m = kort(o['eksempel']['syd']), kort(o['eksempel']['makker'])
    if len(former) != 1:
        fejl.append(f'{len(former)} fordelinger passer')
    if len(set(s + m + kort(o['nord']) + kort(o['dig']))) != 52 or tuple(laengde(s, f) for f in FARVER) != former[0]:
        fejl.append('eksemplet passer ikke')
    makker = 'W' if o['plads'] == 'E' else 'E'
    if not passer(s, m, makker, fl, o['spillet'][0], trumf(fl['kontrakt'])):
        fejl.append('eksemplet passer ikke med meldingerne')
    facit_ = dict(form=list(former[0]), vist=vist, hos=hos[o['noegle']])
    if o.get('optael', facit_) != facit_:
        fejl.append(f'filen har {o["optael"]}, udledningen {facit_}')
    return fejl, facit_


def aabne_kort(o):
    """Form 3: nøglekortet (eller kort i følge) tager mindst ét stik mere end alle andre kort."""
    makker = 'W' if o['plads'] == 'E' else 'E'
    h = {'N': kort(o['nord']), 'S': kort(o['eksempel']['syd']), o['plads']: kort(o['dig']), makker: kort(o['eksempel']['makker'])}
    fejl = []
    if len({len(v) for v in h.values()}) != 1 or len(set(sum(h.values(), []))) != 4 * len(h['N']):
        fejl.append('hænderne passer ikke sammen')
    p, igang = o['aaben']['leder'], []
    for k in o['spillet']:
        h[p].remove(k)
        igang.append((p, k))
        p = PLADSER[(PLADSER.index(p) + 1) % 4]
    if p != o['plads']:
        fejl.append(f'{p} er i tur')
    fuld = {p: h[p] + [k for q, k in igang if q == p] for p in PLADSER}
    v = {navn(c): n for c, n in solve_board(bord(fuld, set(), igang, o['aaben']['leder'], o['aaben']['trumf']))}
    bedst = max(v.values())
    rigtige = [k for k in v if v[k] == bedst]
    if len(rigtige) == len(v) or not i_foelge(rigtige, [k for q in PLADSER if q != o['plads'] for k in fuld[q]]):
        fejl.append(f'ikke ét rigtigt kort: {v}')
    tal = [dict(kort=k, stik=n, bet=0, rigtig=n == bedst) for k, n in sorted(v.items(), key=lambda x: (-x[1], 'SHDC'.index(x[0][0]), 'AKQJT98765432'.index(x[0][1])))]
    if o['tal'] and o['tal'] != tal:
        fejl.append('tallene i filen passer ikke')
    return o['id'], fejl, tal, o['eksempel']


def et(arg):
    o, tjek = arg
    if 'aaben' in o:
        return aabne_kort(o)
    fl = FORLOEB[o['forloeb']]
    fejl = lovlig(o)
    if fejl:
        return o['id'], fejl, None, None
    if 'videre' in o:
        fejl, alle, af = flere.kontrol(o, tjek)
        return o['id'], fejl, alle, af
    if 'noegle' in o:
        fejl, facit_ = optaelling(o, fl)
        return o['id'], fejl, None, facit_
    a = (o['nord'], o['dig'], o['plads'], o['spillet'], fl['kontrakt'], fl)
    maal = int(fl['kontrakt'][0]) + 6
    res, ud = regn(*a, antal=ANTAL, seed=3 if tjek else 1)
    rigtige, klar = facit(res)
    # Er der færre fordelinger, er alle mulige fundet: to uafhængige træk giver det samme antal
    if len(ud) < ANTAL and (len(ud) < 50 or len(ud) != len(regn(*a, antal=ANTAL, seed=5)[1])):
        fejl.append(f'kun {len(ud)} fordelinger')
    if tjek:
        # Stikprøven svinger et par procentpoint: de rigtige kort må ligge lidt længere fra det bedste end ved --skriv,
        # men intet forkert kort må ligge inden for grænsen for lige gode kort.
        r0 = {t['kort'] for t in o['tal'] if t['rigtig']}
        bs, bb = max(v[0] for v in res.values()), max(v[1] for v in res.values())
        for k, (st, be) in res.items():
            taet = bs - st <= (.15 if k in r0 else .1) and bb - be <= (.05 if k in r0 else .03)
            if taet != (k in r0):
                fejl.append(f'{k} er {"rigtigt" if k in r0 else "forkert"} i filen, men {st:.2f}/{be * 100:.0f} ved et andet seed')
    elif not klar:
        fejl.append('ikke klar')
    if tjek:
        for t in o['tal']:
            if abs(res[t['kort']][0] - t['stik']) > .25 or abs(res[t['kort']][1] * 100 - t['bet']) > 8:
                fejl.append(f'{t["kort"]}: {t["stik"]}/{t["bet"]} mod {res[t["kort"]]}')
        s, m = kort(o['eksempel']['syd']), kort(o['eksempel']['makker'])
        if len(set(s + m + kort(o['nord']) + kort(o['dig']))) != 52:
            fejl.append('eksemplet har ikke 52 kort')
        return o['id'], fejl, None, None
    for seed, loes in ((2, False), (3, True)):
        r2 = regn(*a, antal=ANTAL, seed=seed, loes=loes)[0]
        bedst = max(r2, key=lambda k: (r2[k][0], r2[k][1]))
        if (not loes and set(facit(r2)[0]) != set(rigtige)) or bedst not in rigtige:
            fejl.append(f'{"løse krav" if loes else "andet seed"}: {sorted(facit(r2)[0])} mod {sorted(rigtige)}')
    tal = [dict(kort=k, stik=round(v[0], 2), bet=round(v[1] * 100), **({'rigtig': True} if k in rigtige else {'rigtig': False}))
           for k, v in sorted(res.items(), key=lambda x: (-x[1][0], 'SHDC'.index(x[0][0]), 'AKQJT98765432'.index(x[0][1])))]
    return o['id'], fejl, tal, eksempel(ud, rigtige, maal, 14 - maal, o)


if __name__ == '__main__':
    a = argparse.ArgumentParser()
    a.add_argument('--skriv', action='store_true')
    a.add_argument('--tjek', action='store_true')
    a.add_argument('--kun')
    a = a.parse_args()
    d = indhold()
    kun = a.kun.split(',') if a.kun else None
    valgt = [o for o in d['opgaver'] if 'forloeb' in o and (not kun or o['id'] in kun)]
    fejl_i = 0
    with Pool() as p:
        for id, fejl, tal, eks in p.imap(et, [(o, a.tjek) for o in valgt], chunksize=1):
            fejl_i += bool(fejl)
            print(id, 'FEJL: ' + '; '.join(fejl) if fejl else 'ok', flush=True)
            o = next(o for o in valgt if o['id'] == id)
            if a.skriv and tal and 'videre' in o:
                if not fejl:
                    for i, (t, ny, af) in enumerate(zip([o] + o['videre'], tal, eks)):
                        t['tal'] = ny
                        maal_ = o['eksempel'] if i == 0 else t
                        maal_.pop('af', None)
                        if af:
                            maal_['af'] = af
            elif a.skriv and tal:
                o['tal'], o['eksempel'] = tal, eks
            elif a.skriv and 'noegle' in o and not fejl:
                o['optael'] = eks
    if a.skriv:
        brugt = {o['forloeb'] for o in d['opgaver'] if 'forloeb' in o}
        d = {'forloeb': {n: {**{k: f[k] for k in ('kontrakt', 'meldinger', 'syd')}, 'hp': f['krav']['S']['hp']} for n, f in FORLOEB.items() if n in brugt}, 'opgaver': d['opgaver']}
        FIL.write_text('{\n "forloeb": ' + json.dumps(d['forloeb'], ensure_ascii=False, indent=1).replace('\n', '\n ') + ',\n "opgaver": [\n  '
                       + ',\n  '.join(json.dumps(o, ensure_ascii=False) for o in d['opgaver']) + '\n ]\n}\n', encoding='utf-8')
    print(f'{len(valgt)} opgaver, {fejl_i} med fejl')
    sys.exit(bool(fejl_i))
