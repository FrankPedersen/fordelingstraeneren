"""Meldeforløbene i Kortføring. `krav` er det, meldingerne viser (samme format som tools/udspil/krav.py); `pas` er
makkers og brugerens pas i systemfilen. Teksterne vises i opgaven."""


def _major(f, navn, navn_en):
    t = {'S': '♠', 'H': '♥'}[f]
    n_max = {} if f == 'S' else {'S': 3}
    ud = {
        f'{f}4': dict(kontrakt=f'4{f}', meldinger=[f'1{t}', 'P', f'2{t}', 'P', f'4{t}', 'P', 'P', 'P'],
                      krav=dict(S=dict(hp=[17, 21], min={f: 5}, system=f'1{f}'), N=dict(hp=[6, 9], min={f: 3}, max={f: 4, **n_max}), pas=f'over-1{f}'),
                      syd=dict(da=f'Syd har 17–21 hp og mindst fem {navn}.', en=f'South has 17–21 HCP and at least five {navn_en}.')),
        f'{f}34': dict(kontrakt=f'4{f}', meldinger=[f'1{t}', 'P', f'3{t}', 'P', f'4{t}', 'P', 'P', 'P'],
                       krav=dict(S=dict(hp=[15, 19], min={f: 5}, system=f'1{f}'), N=dict(hp=[10, 12], min={f: 4}, max={**n_max}), pas=f'over-1{f}'),
                       syd=dict(da=f'Syd har 15–19 hp og mindst fem {navn}.', en=f'South has 15–19 HCP and at least five {navn_en}.')),
        f'{f}2': dict(kontrakt=f'2{f}', meldinger=[f'1{t}', 'P', f'2{t}', 'P', 'P', 'P'],
                      krav=dict(S=dict(hp=[12, 16], min={f: 5}, system=f'1{f}'), N=dict(hp=[6, 9], min={f: 3}, max={f: 4, **n_max}), pas=f'over-1{f}'),
                      syd=dict(da=f'Syd har 12–16 hp og mindst fem {navn}.', en=f'South has 12–16 HCP and at least five {navn_en}.')),
        f'{f}3': dict(kontrakt=f'3{f}', meldinger=[f'1{t}', 'P', f'3{t}', 'P', 'P', 'P'],
                      krav=dict(S=dict(hp=[12, 14], min={f: 5}, system=f'1{f}'), N=dict(hp=[10, 12], min={f: 4}, max={**n_max}), pas=f'over-1{f}'),
                      syd=dict(da=f'Syd har 12–14 hp og mindst fem {navn}.', en=f'South has 12–14 HCP and at least five {navn_en}.')),
    }
    for m, mt in (('C', '♣'), ('D', '♦')):
        ovre = {'H': 3} if f == 'S' else {'S': 3}
        ud[f'{f}{m}'] = dict(kontrakt=f'4{f}', meldinger=[f'1{t}', 'P', f'2{mt}', 'P', f'2{t}', 'P', f'4{t}', 'P', 'P', 'P'],
                             krav=dict(S=dict(hp=[12, 15], min={f: 5}, max={**ovre, m: 3}, system=f'1{f}'),
                                       N=dict(hp=[12, 15], min={m: 5}, praecis={f: 3}), pas=f'over-1{f}'),
                             syd=dict(da=f'Syd har 12–15 hp, mindst fem {navn} og højst tre {"hjerter" if f == "S" else "spar"}.',
                                      en=f'South has 12–15 HCP, at least five {navn_en} and at most three {"hearts" if f == "S" else "spades"}.'))
    return ud


FORLOEB = {
    'NT': dict(kontrakt='3NT', meldinger=['1NT', 'P', '3NT', 'P', 'P', 'P'],
               krav=dict(S=dict(hp=[15, 17], jaevn=True, system='1NT'), N=dict(hp=[10, 15], max={'S': 3, 'H': 3}), pas='over-1NT'),
               syd=dict(da='Syd har 15–17 hp og en jævn hånd.', en='South has 15–17 HCP and a balanced hand.')),
    'NT2': dict(kontrakt='3NT', meldinger=['1NT', 'P', '2NT', 'P', '3NT', 'P', 'P', 'P'],
                krav=dict(S=dict(hp=[16, 17], jaevn=True, system='1NT'), N=dict(hp=[8, 9], max={'S': 3, 'H': 3}), pas='over-1NT'),
                syd=dict(da='Syd har 16–17 hp og en jævn hånd.', en='South has 16–17 HCP and a balanced hand.')),
    '2NT': dict(kontrakt='3NT', meldinger=['2NT', 'P', '3NT', 'P', 'P', 'P'],
                krav=dict(S=dict(hp=[20, 21], jaevn=True, system='2NT'), N=dict(hp=[4, 10], max={'S': 3, 'H': 3})),
                syd=dict(da='Syd har 20–21 hp og en jævn hånd.', en='South has 20–21 HCP and a balanced hand.')),
    **_major('S', 'spar', 'spades'),
    **_major('H', 'hjerter', 'hearts'),
}
