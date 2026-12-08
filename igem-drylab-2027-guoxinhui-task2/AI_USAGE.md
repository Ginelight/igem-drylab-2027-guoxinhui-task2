# AI use disclosure

English | [简体中文](AI_USAGE.zh-CN.md)

## Applicant contribution and review

I selected Task 2 of the JLU-CP iGEM 2027 Dry Lab assessment and supplied the pinyin `guoxinhui` for the project name. I requested a Chinese README so I could review the method and instructions in Chinese. I reviewed the contact-calculation code and personally ran the independent brute-force verification script; its 1EMA, 1M17, and 1BRS contact counts were 26, 20, and 41. I also disconnected from the network and tried the delivered HTML myself, reporting no issue in that test. I also reviewed `loadStructure` in `prep/template.html` for stale selection, search and chain filter state, structure-specific text and model updates, and rendering errors; I reported no issue in those three checks. I also inspected the PNG export handler, checking that it captures the current viewer, names the file for the selected structure, and reports export failures; I reported no issue with those code paths. I subsequently downloaded and checked an exported PNG myself. During a representation-switching check, I found that using Cartoon for the 1BRS highlighted target and then switching to GFP made the chromophore disappear. After Codex corrected the transition, I repeated the 1BRS Cartoon-to-GFP switch on the updated page and confirmed that the chromophore displayed correctly. I also checked the 1BRS behavior when selecting a Chain A residue and then applying the Chain D filter, and reported no issue with the resulting view. In a separate check, I applied the Chain D filter and searched for A27; the page showed no matching residues, which I confirmed was expected. Those manual checks were my work; the code for the checks and AI-run browser tests were written or run by Codex as described below.

I inspected the page on a phone and supplied screenshots of structure controls extending outside their panel and a selected-residue detail colliding with the footer. I requested the mobile correction and reviewed the AI disclosure to make my own review work visible. For the visual direction I shared the 2026 JLU-CP site as a reference, asked for playful hover explanations and a cute left navigation, chose a cooler but romantic star theme, and removed the proposed right-hand scroll progress bar. I also reviewed mobile layout and desktop mouse interactions separately, reported issues I found, and retested the corrected representation switch.

## How AI was used

- **Assistant:** OpenAI Codex desktop, based on GPT-6.
- **Working environment:** Windows workspace; Python 3.12 for PDB processing and HTML bundling; Node.js, Playwright Core, and local Microsoft Edge for browser verification.
- **Third-party viewer:** 3Dmol.js v3.0.0, embedded locally in the final HTML. Its license is retained in `prep/raw/3Dmol-LICENSE.txt` and in the HTML.

Codex designed and implemented the interface in `prep/template.html`, wrote the data preparation, independent verification, and bundling scripts, generated the contact lists and `index.html`, drafted the English and Chinese READMEs and this disclosure, and ran automated browser checks and captured the project screenshots. After I reported the phone layout defects, Codex updated the responsive CSS and rebuilt the file. After I pointed out that the first visual revision looked too similar to the original, Codex reworked the title into a deep-blue atlas cover, made the 3D viewer a dark observation window, brightened the molecule colors, drew a connected star navigation, and placed hover explanations beside the pointer. Codex tested the revised mobile quick switch, hover guidance, and offline behavior. The numerical contacts come from calculations on public RCSB PDB coordinates, not generated molecular coordinates; 3Dmol.js is an existing viewer library.

## Instructions and validation

The assessment PDF supplied the technical requirements: retain specified chains, remove water, use a 5 Å heavy-atom contact criterion, offer at least four combinable representations, and deliver one HTML file that opens offline by double-clicking. My follow-up feedback supplied additional usability and documentation requirements, including phone screenshots, a Chinese README, and the visual references and direction above.

Codex processed the source PDB files, bundled the viewer and data into `index.html`, and checked the built file in an offline browser context. Automated checks cover structure switching, residue selection, representations, search, chain filtering, PNG export, hover guidance, and mobile layout at 320–768 px and the two-column tablet layout at 781–820 px. The three screenshots in `screenshots/` show the actual built file, including the corrected phone layout. Scripts and raw input files remain in `prep/` so the computed results can be reproduced and examined. My manual code review, independent verification run, and disconnected HTML trial were separate from those automated checks.

## Most effective prompts and feedback

- I shared the 2026 JLU-CP site and asked for a restrained, romantic star theme. When the first visual revision looked too similar to the original, my feedback led to a more substantial redesign.
- I supplied phone screenshots and reported cramped spacing and overlapping controls. Codex used those concrete examples to adjust the layout and run width-specific browser checks.
- I reproduced the 1BRS Cartoon-to-GFP disappearance and described the exact steps. Codex used that case for the offline regression check.

## Issues addressed during development

- My manual representation-switching check revealed that the 1BRS Cartoon target style carried over to GFP, where a small chromophore cannot be drawn as a protein ribbon. Codex changed the structure-switch logic to select Ball & stick if the previous target style is unavailable for the new structure and added an offline mobile regression check for GFP and EGFR.

- Initial network restrictions blocked source downloads; the public PDB files and 3Dmol.js distribution were obtained after network approval.
- An early desktop screenshot showed the long contact list stretching the viewer. Codex fixed the stage height and made the list scroll independently.
- Automatic labels clustered around the binding site. Codex reduced and spaced the always-visible labels; selecting a contact still shows a focused label.
- My phone screenshots revealed horizontal overflow and overlap between the residue detail and footer. Codex revised the mobile layout and checked multiple viewport widths while the browser was offline.
- A later screenshot revealed that a sticky mobile quick switch could cover the contact panel. Codex returned it to normal document flow, hid the desktop pointer accent on narrow screens, and tested the resulting screenshot.


- A tablet-width screenshot revealed an excessively tall 3D stage caused by the contact list. Codex gave the tablet viewer a stable height and kept the contact list scrollable within its panel.

- A follow-up code review by Codex found that the CSS hid the hover tooltip at 780 px while JavaScript stopped updating it only below 670 px. Codex aligned the breakpoints, removed a duplicated CSS block, and added checks at 700, 780, and 781 px. The applicant completed the desktop interaction acceptance; this code-level discrepancy was identified and fixed by Codex.

