"""Flere valg i samme spil (docs/specs/SPEC-kortfoering-i-modspil.md, afsnit 13).

En opgave med `videre` har flere valg efter hinanden. `eksempel` er det faste spil (skrevet ind fra søgningen, ikke
valgt af scriptet), og `slut` er hele forløbet til og med det stik, der sætter kontrakten. `tal` regnes for hvert valg
som i de andre opgaver, og scriptet afviser spillet, hvis et krav ikke holder.
"""
from forloeb import FORLOEB
from kf import aftalt, passer
from kf import FARVER, PLADSER, bord, facit, kort, navn, r, regn, slaar, spil_igennem, trumf, vinder
from endplay.dds import solve_board

ANTAL = 1000


def haenderne(o):
    p, mk = o['plads'], 'W' if o['plads'] == 'E' else 'E'
    return {'N': kort(o['nord']), 'S': kort(o['eksempel']['syd']), p: kort(o['dig']), mk: kort(o['eksempel']['makker'])}


def tilbage(h, spillet, tr):
    """Stikket i gang, den, der er i tur, og kortene, alle har tilbage."""
    hist, igang, tur, _, _ = spil_igennem(spillet, tr)
    lagt = {k for _, k in hist}
    return igang, tur, {q: [k for k in h[q] if k not in lagt] for q in PLADSER}


def aabne(h, spillet, tr):
    """Stik for hvert lovligt kort, når alle ser alle kort."""
    hist, igang, _, _, leder = spil_igennem(spillet, tr)
    brugt = {k for _, k in hist[:len(hist) - len(igang)]}
    return {navn(c): n for c, n in solve_board(bord(h, brugt, igang, leder, tr))}


def grupper(lovlige, ude):
    """Ligeværdige kort: samme farve uden et kort hos de andre (`ude`) imellem."""
    g = []
    for k in sorted(lovlige, key=lambda k: (k[0], r(k))):
        if g and g[-1][-1][0] == k[0] and not any(x[0] == k[0] and r(g[-1][-1]) < r(x) < r(k) for x in ude):
            g[-1].append(k)
        else:
            g.append([k])
    return g


def stilling(h, spillet, p, tr):
    igang, _, hh = tilbage(h, spillet, tr)
    mine = hh[p]
    lovlige = ([k for k in mine if k[0] == igang[0][1][0]] or mine) if igang else mine
    ude = [k for q in PLADSER if q != p for k in hh[q]] + [k for _, k in igang]
    return igang, hh, lovlige, grupper(lovlige, ude)


def oplagt(h, spillet, p, tr, rigtige):
    """Indkasserer svaret et højeste kort ('mester'), eller giver tommelfingerreglen det ('regel')?"""
    igang, hh, lovlige, _ = stilling(h, spillet, p, tr)
    andre = [k for q in PLADSER if q != p for k in hh[q]]
    for k in rigtige:
        mester = not any(x[0] == k[0] and r(x) < r(k) for x in andre)
        if mester and (not igang or slaar(k, vinder(igang, tr)[1], tr) or k[0] == igang[0][1][0]):
            return 'mester'
    if not igang:
        regel = [k for k in lovlige if r(k) == min(map(r, lovlige))]
    else:
        foerer = vinder(igang, tr)
        vind = [k for k in lovlige if slaar(k, foerer[1], tr)]
        if vind and foerer[0] in 'NS':
            regel = [min(vind, key=lambda k: (k[0] == tr and igang[0][1][0] != tr, -r(k)))]
        else:
            regel = [max(lovlige, key=r)]
    return 'regel' if set(regel) & set(rigtige) else None


def streng(h, spillet, p, tr, rigtige):
    """Kravet til et opfølgende valg: højst hver tredje gruppe er rigtig, og svaret er ikke oplagt."""
    *_, g = stilling(h, spillet, p, tr)
    n = sum(any(k in rigtige for k in x) for x in g)
    return len(g) >= 3 and n * 3 <= len(g) and not oplagt(h, spillet, p, tr, rigtige)


def regn3(o, spillet, tjek=False):
    """(tal, rigtige, fejl) for ét valg: klart, det samme med et andet seed og bedst med løse krav."""
    fl = FORLOEB[o['forloeb']]
    a = (o['nord'], o['dig'], o['plads'], spillet, fl['kontrakt'], fl)
    res, ud = regn(*a, antal=ANTAL, seed=4 if tjek else 1)
    # Er der færre end 1.000, skal alle mulige være fundet (to træk giver samme antal), og facit skriver antallet
    if len(ud) < ANTAL and (len(ud) < 200 or len(ud) != len(regn(*a, antal=ANTAL, seed=5)[1])):
        return None, [], [f'kun {len(ud)} fordelinger'], None
    rigtige, klar = facit(res)
    fejl = [] if klar else ['ikke klar']
    for seed, loes in ((2, False), (3, True)):
        r2 = regn(*a, antal=ANTAL, seed=seed, loes=loes)[0]
        bedst = max(r2, key=lambda k: (r2[k][0], r2[k][1]))
        if (not loes and set(facit(r2)[0]) != set(rigtige)) or bedst not in rigtige:
            fejl.append(f'{"løse krav" if loes else "andet seed"}: {sorted(facit(r2)[0])} mod {sorted(rigtige)}')
    tal = [dict(kort=k, stik=round(v[0], 2), bet=round(v[1] * 100), rigtig=k in rigtige)
           for k, v in sorted(res.items(), key=lambda x: (-x[1][0], 'SHDC'.index(x[0][0]), 'AKQJT98765432'.index(x[0][1])))]
    return tal, rigtige, fejl, len(ud) if len(ud) < ANTAL else None


def makkers_udspil(h, slut, mk, tr):
    fejl = []
    for i, k in enumerate(slut):
        igang, tur, hh = tilbage(h, slut[:i], tr)
        if tur == mk and not igang and aftalt(hh[mk], k[0], tr) not in (None, k):
            fejl.append(f'makker spiller {k} ud, aftalen giver {aftalt(hh[mk], k[0], tr)}')
    return fejl


def kontrol(o, tjek=False):
    """(fejl, tal pr. valg, antal fordelinger pr. valg, når der er under 1.000). Med `tjek` regnes med et andet seed, og tallene i filen sammenlignes."""
    fl = FORLOEB[o['forloeb']]
    tr, maal, p = trumf(fl['kontrakt']), int(fl['kontrakt'][0]) + 6, o['plads']
    h, slut = haenderne(o), o['slut']
    fejl = []
    if len(set(sum(h.values(), []))) != 52:
        return ['hænderne har ikke 52 forskellige kort'], None, None
    for i, k in enumerate(slut):
        igang, tur, hh = tilbage(h, slut[:i], tr)
        if k not in hh[tur] or (igang and k[0] != igang[0][1][0] and any(x[0] == igang[0][1][0] for x in hh[tur])):
            return [f'kort nr. {i + 1} ({k}) kan ikke spilles af {tur}'], None, None
    hist, igang, _, ns, _ = spil_igennem(slut, tr)
    if igang or len(hist) // 4 - ns < 14 - maal:
        fejl.append('forløbet sætter ikke kontrakten')
    trin = [dict(spillet=o['spillet'], tal=o['tal'])] + o['videre']
    alle_tal, alle_af = [], []
    for i, t in enumerate(trin):
        s = t['spillet']
        if slut[:len(s)] != s or tilbage(h, s, tr)[1] != p:
            return fejl + [f'valg {i + 1} passer ikke med forløbet'], None, None
        tal, rigtige, f, af = regn3(o, s, tjek)
        alle_af.append(af)
        fejl += [f'valg {i + 1}: {x}' for x in f]
        alle_tal.append(tal)
        if slut[len(s)] not in rigtige:
            fejl.append(f'valg {i + 1}: forløbet har {slut[len(s)]}, rigtigt er {rigtige}')
        if i and not streng(h, s, p, tr, rigtige):
            fejl.append(f'valg {i + 1}: oplagt eller for mange rigtige grupper')
        if i < len(trin) - 1 and len(rigtige) != 1:
            fejl.append(f'valg {i + 1}: flere rigtige kort før sidste valg')
        if tjek and {x['kort'] for x in t['tal'] if x['rigtig']} != set(rigtige):
            fejl.append(f'valg {i + 1}: filen og et andet seed er uenige')
        if tjek:
            nu = {x['kort']: x for x in tal or []}
            fejl += [f"valg {i + 1}: {x['kort']} har {x['stik']}/{x['bet']} i filen" for x in t['tal']
                     if x['kort'] not in nu or abs(nu[x['kort']]['stik'] - x['stik']) > .25 or abs(nu[x['kort']]['bet'] - x['bet']) > 8]
            gemt = o['eksempel'].get('af') if i == 0 else t.get('af')
            if gemt != af:
                fejl.append(f'valg {i + 1}: filen har {gemt} fordelinger, der er {af}')
    mk = 'W' if p == 'E' else 'E'
    if not passer(h['S'], h[mk], mk, fl, o['spillet'][0], tr):
        fejl.append('det faste spil passer ikke med meldingerne og makkers udspil')
    # Makker spiller ud efter de samme aftaler, som brugeren får at vide
    fejl += makkers_udspil(h, slut, mk, tr)
    # De kort, appen lægger fra brugerens egen hånd efter det første valg
    valg = {len(t['spillet']) for t in trin}
    for i, (q, k) in enumerate(hist):
        if q != p or i <= len(o['spillet']) or i in valg or len(stilling(h, slut[:i], p, tr)[3]) == 1:
            continue
        res, _ = regn(o['nord'], o['dig'], p, slut[:i], fl['kontrakt'], fl, antal=ANTAL, seed=1)
        if k not in facit(res)[0]:
            fejl.append(f'appen lægger {k} som kort nr. {i + 1}, rigtigt er {facit(res)[0]}')
    return fejl, alle_tal, alle_af
