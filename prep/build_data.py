"""Prepare the three RCSB PDB entries for the standalone molecular atlas.

Only records from the requested chains are retained. Waters and alternate
locations other than the primary conformer are removed. Contact residues are
calculated from heavy-atom distances in angstroms, with a strict <= 5.0 Å test.
"""

from __future__ import annotations

import json
import math
from collections import Counter, defaultdict
from pathlib import Path


ROOT = Path(__file__).resolve().parent
RAW = ROOT / "raw"
OUT = ROOT / "processed_data.json"
WATERS = {"HOH", "WAT", "DOD", "H2O"}
STANDARD_AMINO_ACIDS = {
    "ALA", "ARG", "ASN", "ASP", "CYS", "GLN", "GLU", "GLY", "HIS", "ILE",
    "LEU", "LYS", "MET", "PHE", "PRO", "SER", "THR", "TRP", "TYR", "VAL",
    "MSE", "SEC", "PYL", "ASX", "GLX",
}

SYSTEMS = {
    "1EMA": {"chains": {"A"}, "target_resn": "CRO", "mode": "ligand"},
    "1M17": {"chains": {"A"}, "target_resn": "AQ4", "mode": "ligand"},
    "1BRS": {"chains": {"A", "D"}, "target_resn": None, "mode": "interface"},
}


def atom_from_line(line: str) -> dict:
    element = line[76:78].strip().upper()
    if not element:
        element = line[12:16].strip().lstrip("0123456789")[0].upper()
    return {
        "line": line,
        "serial": int(line[6:11]),
        "name": line[12:16].strip(),
        "resn": line[17:20].strip(),
        "chain": line[21],
        "resi": line[22:26].strip(),
        "icode": line[26].strip(),
        "element": element,
        "record": line[:6].strip(),
        "x": float(line[30:38]),
        "y": float(line[38:46]),
        "z": float(line[46:54]),
    }


def heavy(atom: dict) -> bool:
    return atom["element"] not in {"H", "D"}


def residue_key(atom: dict) -> tuple:
    return atom["chain"], atom["resi"], atom["icode"], atom["resn"]


def contact_residues(query_atoms: list[dict], target_atoms: list[dict]) -> list[dict]:
    """Return amino acid residues with at least one heavy atom within 5 Å."""
    cell_size = 5.0
    buckets: dict[tuple[int, int, int], list[dict]] = defaultdict(list)
    for atom in target_atoms:
        if heavy(atom):
            cell = tuple(math.floor(atom[axis] / cell_size) for axis in ("x", "y", "z"))
            buckets[cell].append(atom)

    nearest: dict[tuple, tuple[float, tuple[float, float, float]]] = {}
    for atom in query_atoms:
        if atom["record"] != "ATOM" or atom["resn"] not in STANDARD_AMINO_ACIDS or not heavy(atom):
            continue
        cell = tuple(math.floor(atom[axis] / cell_size) for axis in ("x", "y", "z"))
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for dz in (-1, 0, 1):
                    for other in buckets.get((cell[0] + dx, cell[1] + dy, cell[2] + dz), ()):
                        d2 = sum((atom[axis] - other[axis]) ** 2 for axis in ("x", "y", "z"))
                        if d2 <= 25.0:
                            key = residue_key(atom)
                            if d2 < nearest.get(key, (math.inf, (0, 0, 0)))[0]:
                                nearest[key] = (d2, (atom["x"], atom["y"], atom["z"]))

    results = [
        {
            "chain": chain, "resi": resi, "icode": icode, "resn": resn,
            "distance": round(math.sqrt(d2), 2),
            "position": {axis: round(value, 3) for axis, value in zip(("x", "y", "z"), pos)},
        }
        for (chain, resi, icode, resn), (d2, pos) in nearest.items()
    ]
    return sorted(results, key=lambda r: (r["chain"], int(r["resi"]), r["icode"]))


def prepare_system(pdb_id: str, config: dict) -> dict:
    lines = (RAW / f"{pdb_id}.pdb").read_text(encoding="ascii").splitlines()
    atoms = []
    in_model = False
    for line in lines:
        if line.startswith("MODEL "):
            if in_model:
                break
            in_model = True
        if line.startswith("ENDMDL"):
            break
        if not line.startswith(("ATOM  ", "HETATM")):
            continue
        if line[21] not in config["chains"] or line[17:20].strip() in WATERS:
            continue
        if line[16] not in {" ", "A", "1"}:
            continue
        atom = atom_from_line(line)
        atoms.append(atom)

    if not atoms:
        raise ValueError(f"No atoms retained for {pdb_id}")

    if config["mode"] == "ligand":
        target = [atom for atom in atoms if atom["resn"] == config["target_resn"]]
        if not target:
            raise ValueError(f"Missing target {config['target_resn']} in {pdb_id}")
        if len({residue_key(atom) for atom in target}) != 1:
            raise ValueError(f"Ambiguous target residues in {pdb_id}")
        query = [atom for atom in atoms if residue_key(atom) != residue_key(target[0])]
        contacts = contact_residues(query, target)
    else:
        chain_a = [atom for atom in atoms if atom["chain"] == "A"]
        chain_d = [atom for atom in atoms if atom["chain"] == "D"]
        target = chain_d
        contacts = contact_residues(chain_a, chain_d) + contact_residues(chain_d, chain_a)
        contacts.sort(key=lambda r: (r["chain"], int(r["resi"]), r["icode"]))

    if not contacts:
        raise ValueError(f"No contact residues found for {pdb_id}")
    if any(residue["distance"] > 5.0 for residue in contacts):
        raise AssertionError(f"Distance threshold exceeded in {pdb_id}")

    serials = {atom["serial"] for atom in atoms}
    output_lines = [atom["line"] for atom in atoms]
    for line in lines:
        if line.startswith("CONECT") and int(line[6:11]) in serials:
            connections = [line[i:i + 5] for i in range(11, len(line), 5)]
            retained = [entry for entry in connections if entry.strip() and int(entry) in serials]
            if retained:
                output_lines.append(line[:11] + "".join(retained))
    output_lines.append("END")

    result = {
        "id": pdb_id,
        "pdb": "\n".join(output_lines) + "\n",
        "contacts": contacts,
        "target": {
            "chain": target[0]["chain"],
            "resi": target[0]["resi"] if config["mode"] == "ligand" else None,
            "resn": config["target_resn"],
        },
        "stats": {
            "atomCount": len(atoms),
            "targetAtomCount": len(target),
            "contactCount": len(contacts),
            "chains": dict(Counter(atom["chain"] for atom in atoms)),
        },
    }
    print(f"{pdb_id}: {result['stats']}; nearest contacts: {contacts[:5]}")
    return result


if __name__ == "__main__":
    data = {pdb_id: prepare_system(pdb_id, config) for pdb_id, config in SYSTEMS.items()}
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Wrote {OUT} ({OUT.stat().st_size:,} bytes)")
