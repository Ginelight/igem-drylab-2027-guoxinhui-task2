"""Independently recompute all contact distances by brute force.

This intentionally does not call the spatial-bucket implementation in
build_data.py, so it can catch indexing or neighbor-search mistakes.
"""

import json
import math
from collections import defaultdict
from pathlib import Path


ROOT = Path(__file__).resolve().parent
data = json.loads((ROOT / "processed_data.json").read_text(encoding="utf-8"))


def read_atom(line):
    return {
        "record": line[:6].strip(),
        "resn": line[17:20].strip(),
        "chain": line[21],
        "resi": line[22:26].strip(),
        "icode": line[26].strip(),
        "element": line[76:78].strip().upper(),
        "pos": tuple(float(line[i:i + 8]) for i in (30, 38, 46)),
    }


for pdb_id, entry in data.items():
    atoms = [read_atom(line) for line in entry["pdb"].splitlines() if line.startswith(("ATOM  ", "HETATM"))]
    assert not any(a["resn"] == "HOH" for a in atoms), pdb_id
    allowed = {"A", "D"} if pdb_id == "1BRS" else {"A"}
    assert {a["chain"] for a in atoms} == allowed, pdb_id

    actual = {(r["chain"], r["resi"], r["icode"], r["resn"]): r["distance"] for r in entry["contacts"]}
    expected = {}
    groups = defaultdict(list)
    for atom in atoms:
        if atom["record"] == "ATOM" and atom["element"] not in {"H", "D"}:
            groups[(atom["chain"], atom["resi"], atom["icode"], atom["resn"])].append(atom["pos"])

    for key, coordinates in groups.items():
        if pdb_id == "1BRS":
            target = [a["pos"] for a in atoms if a["chain"] != key[0] and a["element"] not in {"H", "D"}]
        else:
            target = [a["pos"] for a in atoms if a["resn"] == entry["target"]["resn"] and a["element"] not in {"H", "D"}]
        d2 = min(sum((p[i] - q[i]) ** 2 for i in range(3)) for p in coordinates for q in target)
        if d2 <= 25.0:
            expected[key] = round(math.sqrt(d2), 2)

    assert actual == expected, f"{pdb_id}: contact mismatch: actual={actual}, expected={expected}"
    print(f"{pdb_id}: {len(atoms)} atoms, {len(actual)} independently verified contact residues")

print("All contact sets and rounded minimum distances match brute-force calculation.")
