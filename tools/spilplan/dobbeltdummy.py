"""Syds stik som spilfører med Bo Haglunds DDS via endplay (SPEC-spilplan.md, trin 1, Dobbeltdummy).

Generatoren bruger solve_board (solve_all_boards med Vest i udspil); kontrollen bruger DDS-tabellen (calc_dd_table i
tools/udspil/dds.py), som er en anden indgang i DDS.
"""
import sys
from pathlib import Path

_UDSPIL = str(Path(__file__).resolve().parents[1] / "udspil")
if _UDSPIL not in sys.path:
    sys.path.append(_UDSPIL)

from dds import _deal  # noqa: E402
from endplay.dds import solve_all_boards  # noqa: E402
from endplay.dds.solve import SolveMode  # noqa: E402

#: Kontraktens benævnelse i tools/udspil/dds.py.
BENAEVNELSE = {"3NT": "NT", "4H": "H", "4S": "S"}


def syds_stik(fordelinger: list, kontrakt: str) -> list:
    """Syds stik som spilfører i kontraktens benævnelse for hver fordeling: 13 minus Vests bedste udspil."""
    ud = []
    for loest in solve_all_boards([_deal(h, BENAEVNELSE[kontrakt]) for h in fordelinger], mode=SolveMode.OptimalOne):
        ud.append(13 - max(n for _, n in loest))
    if len(ud) != len(fordelinger):
        raise RuntimeError("DDS gav ikke et resultat for hver fordeling")
    return ud
