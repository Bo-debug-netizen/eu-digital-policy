# EU Digital Policy

An independent, interactive guide to EU digital legislation and the bodies that govern it, built on the CEPS dataset of EU legal and policy instruments for the digital world (Zenner and Marcus, Fifth Edition, 2026).

**[Open the guide](https://bo-debug-netizen.github.io/eu-digital-policy/)** · [Version française](https://bo-debug-netizen.github.io/eu-digital-policy/?lang=fr) · [中文版](https://bo-debug-netizen.github.io/eu-digital-policy/?lang=zh) · [Latest release](https://github.com/Bo-debug-netizen/eu-digital-policy/releases/latest) · [How to cite](#citation)

[![EU Digital Policy, in English, French and Chinese: 171 applicable laws, 89 marked for revision, 677 governance mandates](social-card.png)](https://bo-debug-netizen.github.io/eu-digital-policy/)

**Data as of:** 20 October 2026 (CEPS dataset, Fifth Edition)

**Guide last updated:** 19 December 2026

## Scope

158 Green Wall entries covering 171 applicable laws (89 of them marked for revision), 18 pending proposals and 8 planned initiatives, and 677 governance mandates held by 341 bodies, in twelve policy sectors. Each law links its workbook record, impact assessment, evaluation, governing bodies and the passages of the policy overview that discuss it.

## Data integrity

- The workbook text shown in the guide was compared cell by cell with the CEPS workbook for this release: 158 law, 150 impact-assessment, 133 evaluation and 637 governance records, with no differences. Status labels match both the workbook's colour coding and Figure 2.
- Where the policy overview, workbook and figures disagree, the guide shows both readings in a note marked as its own. It never corrects the source.
- Every build checks the edition's totals and every cross-reference between the data files, and every published version passes 122 automated checks in a headless browser, across its three languages. The page makes no outside requests and works offline.

## Languages

English is the authoritative version. The guide is also available in French and in Simplified Chinese, with the same data, notes and features; the EN | FR | 中文 switch in the header changes language, and links carry the choice (`?lang=fr`, `?lang=zh`).

- **French:** act titles are the official titles published on EUR-Lex, and bodies carry their official French names, each checked against an EU source (founding act, EUR-Lex or IATE). Where no official French name exists, the official English one is kept. EUR-Lex links open the French text wherever EUR-Lex publishes one; documents that exist only in English keep their English link.
- **Chinese:** a reference translation, labelled as not authoritative on every page. Acts and bodies keep their official English names and numbers; a Chinese name is used only where the EU Delegation to China's own Chinese pages use one (for example 通用数据保护条例 for the GDPR). EUR-Lex publishes no Chinese texts, so its links open the English text.
- **In both:** CEPS's own wording stays in English, as published. Short passages carry the guide's translation underneath, labelled as such.

## Citation

Cite the data in the form the dataset asks for:

> Zenner, K. and Marcus, J.S. (2026), ‘A dataset of EU legal and policy instruments for the digital world’, Fifth Edition, CEPS.

**Copy citation**, on every record in the guide, adds the exact workbook cell or page. To cite the guide itself, use [CITATION.cff](CITATION.cff) (*Cite this repository* on GitHub).

## Credits and licences

- **Data, figures and policy overview:** Copyright CEPS 2026. Free to use for any purpose, unchanged or modified, provided the source is properly attributed and nothing suggests that CEPS endorses the use ([full notice](ceps/Dataset_112026-Policy-overview.pdf), page 2).
- **EU Digital Policy (this guide):** made by [Bo Yu](https://www.linkedin.com/in/bycsr/) ([Futureproof Solutions](https://www.futureproofsolutions.fr/?lang=en)).
- **Licences:** code [MIT](LICENSE); the guide's own text [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), credited to Bo Yu (Futureproof Solutions), EU Digital Policy; Instrument Sans [SIL OFL 1.1](source/fonts/OFL.txt). The logo and the Futureproof Solutions marks are not covered. See [NOTICE](NOTICE).

EU Digital Policy is not produced, reviewed or endorsed by CEPS or the authors. Its summaries and notes are its own, come without warranty, and should be checked against the original publication before being cited.

## Build

Offline use: download `index.html` and the `ceps/` folder and keep them together. To change the guide, edit `source/` and run `node source/publish.js "what changed"` (Node.js 22+, Edge or Chrome): it rebuilds, validates the data, runs the browser checks and publishes, and stops if any step fails.
