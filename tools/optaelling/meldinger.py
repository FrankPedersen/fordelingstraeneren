"""Hvad systemfilen (dk-2over1.json) ville melde. TypeScript-testen kontrollerer det samme med appens meldegiver."""
import json, os
from motor import *

REGLER = json.load(open(os.path.join(os.path.dirname(__file__), '../../src/system/dk-2over1.json')))
REGLER = REGLER['rules'] if isinstance(REGLER, dict) else REGLER


def opfyldt(k, l):
    (art, v), = k.items()
    i = SUITS.index
    if art == 'min':
        return all(l[i(s)] >= n for s, n in v.items())
    if art == 'max':
        return all(l[i(s)] <= n for s, n in v.items())
    if art == 'exact':
        return all(l[i(s)] == n for s, n in v.items())
    if art == 'geq':
        return l[i(v[0])] >= l[i(v[1])]
    if art == 'longest':
        return l[i(v)] == max(l)
    if art == 'balanced':
        return sorted(l, reverse=True) in ([4, 3, 3, 3], [4, 4, 3, 2], [5, 3, 3, 2])
    if art == 'allOf':
        return all(opfyldt(x, l) for x in v)
    return any(opfyldt(x, l) for x in v)


def melding(kontekst, h):
    l = [sum(c[0] == s for c in h) for s in SUITS]
    p = sum(HP.get(c[1], 0) for c in h)
    for r in sorted((r for r in REGLER if r['context'] == kontekst), key=lambda r: r['priority']):
        hcp = r['hcp'] if isinstance(r['hcp'][0], list) else [r['hcp']]
        if any(a <= p <= b for a, b in hcp) and opfyldt(r['shows'], l):
            return r['call']
    return None
