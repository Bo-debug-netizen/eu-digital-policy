# EU Digital Policy

An independent, interactive guide to EU digital legislation and the bodies that govern it, built on the CEPS dataset of EU legal and policy instruments for the digital world (Zenner and Marcus, Fifth Edition, 2026).

**[Open the guide](https://bo-debug-netizen.github.io/eu-digital-policy/)** · [Latest release](https://github.com/Bo-debug-netizen/eu-digital-policy/releases/latest) · [How to cite](#citation)

[![EU Digital Policy: 171 applicable laws, 89 marked for revision, 677 governance mandates](social-card.png)](https://bo-debug-netizen.github.io/eu-digital-policy/)

**Data as of:** 20 October 2026 (CEPS dataset, Fifth Edition)

**Guide last updated:** 18 December 2026

## Scope

158 Green Wall entries covering 171 applicable laws (89 of them marked for revision), 18 pending proposals and 8 planned initiatives, and 677 governance mandates held by 341 bodies, in twelve policy sectors. Each law links its workbook record, impact assessment, evaluation, governing bodies and the passages of the policy overview that discuss it.

## Data integrity

- The workbook text shown in the guide was compared cell by cell with the CEPS workbook for this release: 158 law, 150 impact-assessment, 133 evaluation and 637 governance records, with no differences. Status labels match both the workbook's colour coding and Figure 2.
- Where the policy overview, workbook and figures disagree, the guide shows both readings in a note marked as its own. It never corrects the source.
- Every build checks the edition's totals and every cross-reference between the data files, and every published version passes 64 automated checks in a headless browser. The page makes no outside requests and works offline.

## Citation

Cite the data in the form the dataset asks for:

> Zenner, K. and Marcus, J.S. (2026), ‘A dataset of EU legal and policy instruments for the digital world’, Fifth Edition, CEPS.

**Copy citation**, on every record in the guide, adds the exact workbook cell or page. To cite the guide itself, use [CITATION.cff](CITATION.cff) (*Cite this repository* on GitHub).

## Credits and licences

- **Data, figures and policy overview:** Copyright CEPS 2026. Free to use for any purpose, unchanged or modified, provided the source is properly attributed and nothing suggests that CEPS endorses the use ([full notice](ceps/Dataset_112026-Policy-overview.pdf), page 2).
- **EU Digital Policy (this guide):** made by [Bo Yu](https://www.linkedin.com/in/bycsr/) ([Futureproof Solutions](https://www.futureproofsolutions.fr/)).
- **Licences:** code [MIT](LICENSE); the guide's own text [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), credited to Bo Yu (Futureproof Solutions), EU Digital Policy; Instrument Sans [SIL OFL 1.1](source/fonts/OFL.txt). The logo and the Futureproof Solutions marks are not covered. See [NOTICE](NOTICE).

EU Digital Policy is not produced, reviewed or endorsed by CEPS or the authors. Its summaries and notes are its own, come without warranty, and should be checked against the original publication before being cited.

## Build

Offline use: download `index.html` and the `ceps/` folder and keep them together. To change the guide, edit `source/` and run `node source/publish.js "what changed"` (Node.js 22+, Edge or Chrome): it rebuilds, validates the data, runs the browser checks and publishes, and stops if any step fails.
