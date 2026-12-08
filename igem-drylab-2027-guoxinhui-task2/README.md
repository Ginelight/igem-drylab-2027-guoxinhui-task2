# Fold / Focus — molecular interaction atlas

A single-file, fully offline protein-structure viewer for the JLU-CP iGEM 2027 Dry Lab technical assessment (Task 2).

English | [简体中文](README.zh-CN.md)

## Open the application

Double-click `index.html` in a modern browser with WebGL enabled. No server, internet connection, installation, CDN, or other runtime file is needed. The file contains 3Dmol.js 3.0.0, all three processed PDB structures, the precomputed contact records, CSS, and application JavaScript.

Use the structure cards to switch among GFP (1EMA), EGFR–erlotinib (1M17), and barnase–barstar (1BRS). Drag the model to rotate; scroll to zoom. Choose separate representations for the protein and highlighted target, including cartoon, stick, ball-and-stick, sphere, surface, and line where appropriate. Click a contact residue in the list or 3D view to focus it and see its minimum heavy-atom distance. Search by residue name or number; the 1BRS view also filters by chain. The interface offers contact visibility, camera reset, and PNG export. On a phone, the quick structure switch sits above the model. On a desktop, a connected constellation navigation links to the structure, appearance, and contact panels; hovering a control opens a small field note beside the pointer, and keyboard focus updates the written field note in the sidebar. Small pointer accents respond to structure and residue items without blocking the 3D canvas. Reduced-motion preferences disable the entrance animation and pointer accent. There is no scroll progress bar.

## Data and preprocessing

| Entry | Kept | Highlight target | Contact residues |
|---|---|---|---:|
| 1EMA | Chain A, no water | Covalently embedded CRO 66 chromophore | 26 |
| 1M17 | Chain A, no water | AQ4 ligand (erlotinib) | 20 |
| 1BRS | Chains A and D, no water | Opposite chain, in both directions | 41 (22 on A; 19 on D) |

The source `.pdb` files were downloaded from [RCSB PDB](https://www.rcsb.org/) using the identifiers above. `prep/build_data.py` retains the specified chains, removes water, keeps the primary alternate location for each atom, and writes `prep/processed_data.json`. It preserves PDB `CONECT` records for retained atoms, including the chromophore. Only the first model is used if an entry contains more than one model.

A contact residue is a protein amino-acid residue with **at least one heavy atom no more than 5.0 Å from a heavy atom of the target**. For 1BRS, this calculation is done separately from A to D and from D to A. The displayed distance is the minimum qualifying heavy-atom distance for that residue, rounded to two decimal places. The search uses the source PDB coordinates and does not infer biological significance from distance alone. `prep/build_html.py` inserts the processed data, 3Dmol.js, and its full license text into `index.html`.

To reproduce the built file from the included raw sources, run these commands with Python 3.12 or later:

```powershell
python prep/build_data.py
python prep/verify_contacts.py
python prep/build_html.py
```

The preparation scripts use only Python's standard library. `prep/raw/3Dmol-min.js` is the v3.0.0 browser distribution obtained from 3dmol.org; its BSD-3-Clause license and bundled-component notices are in `prep/raw/3Dmol-LICENSE.txt` and embedded in `index.html`. The three raw PDB files and the minified library are included to make rebuilding possible without downloading them again.

## Questions from the assessment

**1. What is the biological significance of the highlighted residues?**  In 1EMA, residues near the CRO chromophore form its local environment, which can influence chromophore packing and fluorescence. In 1M17, the highlighted EGFR residues line the erlotinib binding pocket; in 1BRS, residues on both sides of the interface participate in the physical recognition between barnase and barstar. Distance identifies proximity, not proof that every listed residue makes a specific energetic contribution.

**2. What visual design trade-offs did you make, and why?**  A deep-blue observation window sits inside a warm off-white field atlas, with a connected star navigation and a restrained editorial title. Brighter teal identifies the protein, gold the target, coral the contacts, and a muted lilac distinguishes chain D when needed; labels, residue numbers, and representation shapes also carry these distinctions, so color is not the only cue. This does not claim certification for every form of color-vision deficiency. The default cartoon view shows the protein fold, while the target starts in ball-and-stick to preserve chemical detail. GFP itself can be shown as a cartoon, but Cartoon is not offered for the CRO chromophore or the EGFR AQ4 ligand: it depicts protein or nucleic-acid secondary structure rather than the atoms and bonds of these targets. The connected navigation and contextual field notes make the controls easier to explore without covering the structure. On a phone, a quick switch stays in the document flow above the model, and the panels stack at full width. The camera first shows the whole structure, then focuses on a selected residue.

**3. Which step took the longest to resolve, and how did you overcome it?**  The longest step was validating the packed offline viewer in a real browser and refining its layout. The first full-page render let the long residue list stretch the 3D stage, crowding labels and making screenshots unwieldy. I gave the desktop stage a stable height, made the residue list scroll independently, spaced the automatic labels, and reran the application in an offline Edge browser context.

## Verification and screenshots

The three screenshots in `screenshots/` show the default GFP view, a selected EGFR contact, and the 1BRS interface on a corrected 390 px mobile layout (protein surface plus barstar sticks). They were captured from the actual bundled `index.html`.

`prep/browser-test.js` automates a browser check with Playwright Core and local Microsoft Edge. It verifies the embedded 3D canvas, atom counts, structure switching, contact selection, style combination, contact toggling, search, chain filtering, PNG generation, mobile layout at widths from 320 to 768 px and a two-column tablet view at 781–820 px (including controls and footer clearance), visible hover notes at the 780 px breakpoint, hint behavior, quick-switch state, and **zero remote requests while the browser context is offline**. Playwright Core is only a development test dependency and is not needed to use the submitted HTML.

To rerun this optional browser check on Windows with Edge installed:

```powershell
npm install --prefix prep/browser-test --no-save playwright-core
node prep/browser-test.js
```

## Repository layout

```text
index.html                Standalone offline deliverable
README.md                 English guide, method, answers, verification
README.zh-CN.md           Chinese translation of this guide
AI_USAGE.md               AI assistance disclosure
AI_USAGE.zh-CN.md         Chinese AI assistance disclosure
screenshots/              Three application screenshots, including mobile layout
prep/build_data.py        PDB filtering and contact calculations
prep/verify_contacts.py   Independent brute-force distance check
prep/build_html.py        Single-file HTML bundler
prep/template.html        Editable interface source
prep/processed_data.json  Generated view data
prep/raw/                 Source PDB files, 3Dmol.js, license
prep/browser-test.js      Optional browser verification script
```




