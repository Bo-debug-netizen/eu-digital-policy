# EU Digital Policy

English · [Français](README.fr.md) · [中文](README.zh.md)

An independent, interactive guide to the CEPS dataset of EU digital laws (Zenner and Marcus, 2026, Fifth Edition): 171 applicable laws, the 677 governance mandates behind them, and the impact assessment and evaluation record of each law, in English, French and Chinese.

**[Open the guide](https://www.futureproofsolutions.fr/eu-digital-policy/guide)** · [Version française](https://www.futureproofsolutions.fr/eu-digital-policy/guide?lang=fr) · [中文版](https://www.futureproofsolutions.fr/eu-digital-policy/guide?lang=zh) · [Latest release](https://github.com/Bo-debug-netizen/eu-digital-policy/releases/latest) · [How to cite](#citation)

[![EU Digital Policy, in English, French and Chinese: 171 applicable laws, 89 marked for revision, 677 governance mandates](social-card.png)](https://www.futureproofsolutions.fr/eu-digital-policy/guide)

**Data as of:** 20 October 2026 (CEPS dataset, Fifth Edition)

**Guide last updated:** 19 December 2026

## What it is, and what it is not

The CEPS dataset maps EU digital legislation in a policy overview, a workbook and two large figures, the Green Wall and the Governance Iceberg. EU Digital Policy puts them on one page that can be searched, cited and opened offline. Every law opens a record that brings together its status, workbook entry, impact assessment, evaluation, governing bodies, connected laws and the passages of the policy overview that discuss it.

It is an independent companion, not a CEPS or EU publication, and not legal advice. It shows the data as of 20 October 2026 and does not track later changes. It reproduces the CEPS material as published: where the policy overview, the workbook and the figures disagree, it shows both readings in a note marked as its own and never corrects the source.

## Who it is for

Lawyers, compliance officers, regulators, policy analysts, researchers and journalists who need to see, with sources, which EU digital laws apply, which are being revised and which bodies govern them.

## What is inside

| View | What it shows |
|---|---|
| **Overview** | The three key figures, the policy overview's figures and tables, and summaries of its findings, each linked to the page it summarises |
| **Laws** | The 158 Green Wall entries in a table that can be filtered by sector and status, sorted and downloaded as CSV |
| **Green Wall** | CEPS Figure 2: every entry by sector and status; select a box to open its record |
| **Governance Iceberg** | CEPS Figure 3: the bodies that govern each group of laws, sector by sector; select a box to open its record |
| **Sources & method** | The status key, the nine body types, how the authors count, where the sources differ, the source files and the dataset terms |

- **Law records:** the status as of 20 October 2026 in both CEPS wordings (Figure 2 and workbook Table 1), the workbook entry, impact assessment, evaluation, governance records, Iceberg bodies, connected laws, the passages of the policy overview that discuss the law, and any difference between the sources.
- **Body records:** the institutional type, the shading and badge in the figure, the law group, the connected laws and the passages that mention the body.
- **Search:** laws, bodies, findings and tables, by name, acronym (GDPR) or act number (2016/679), ignoring accents and case, with the nearest match offered for a typo. In French and Chinese it also finds English names.
- **Copy link and Copy citation:** every record has a link that names it; the citation adds the exact workbook cell or page.
- **CSV:** the Laws table as shown, with its filters and order, each row's workbook cell and links, safe to open in a spreadsheet.
- **Print:** a print layout headed by the record's link, the data date and the print date.

## Languages

English is the authoritative version. The French and Simplified Chinese versions have the same data, notes and features. The EN | FR | 中文 switch in the header changes language, and links carry the choice (`?lang=fr`, `?lang=zh`).

- **French:** act titles are the official titles published on EUR-Lex, in full in each record and in their official short form in lists. EU bodies carry their official French names, each taken from an EU source, and official French acronyms where an EU source defines one (RGPD, ABE, AEMF); otherwise the English acronym stays (DSA, DMA). EUR-Lex links open the French text wherever EUR-Lex publishes one.
- **Chinese:** a reference translation, labelled as not authoritative on every page and in print. Acts and bodies keep their official English names and numbers; a Chinese name is used only where an authoritative EU source in Chinese uses one, in practice the EU Delegation to China's own pages (for example 通用数据保护条例 for the GDPR), with the source recorded. EUR-Lex publishes no Chinese texts, so its links open the English text.
- **In both:** CEPS's own wording stays in English, as published. Its definitions, headings and notes carry the guide's translation underneath, labelled as such.
- **Review:** both translations went through successive rounds by independent reviewers, who checked terminology and names against primary EU sources, the native legal register in context, and fidelity to the English sentence by sentence.

## Data integrity and checks

- The workbook text shown in the guide was compared cell by cell with the CEPS workbook for this release: 158 law, 150 impact-assessment, 133 evaluation and 637 governance records, with no differences. Status labels match both the workbook's colour coding and Figure 2.
- Where the policy overview, workbook and figures disagree, the guide shows both readings in a note marked as its own. It never corrects the source.
- Every build checks the edition's totals and every cross-reference between the data files. Every published version passes 122 automated checks in a headless browser across the three languages, including layout at phone, laptop and desktop widths, search, the language switch, CSV, print, and French and Chinese typography.
- The page makes no outside requests and works offline.

## Citation

Cite the data in the form the dataset asks for:

> Zenner, K. and Marcus, J.S. (2026), ‘A dataset of EU legal and policy instruments for the digital world’, Fifth Edition, CEPS.

**Copy citation**, on every record in the guide, adds the exact workbook cell or page. To cite the guide itself, use [CITATION.cff](CITATION.cff) (*Cite this repository* on GitHub).

## Credits and licences

- **Data, figures and policy overview:** Copyright CEPS 2026. Free to use for any purpose, unchanged or modified, provided the source is properly attributed and nothing suggests that CEPS endorses the use ([full notice](ceps/Dataset_112026-Policy-overview.pdf), page 2).
- **EU Digital Policy (this guide):** made by [Bo Yu](https://www.linkedin.com/in/bycsr/) ([Futureproof Solutions](https://www.futureproofsolutions.fr/?lang=en)).
- **Licences:** code [MIT](LICENSE); the guide's own text [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), credited to Bo Yu (Futureproof Solutions), EU Digital Policy; typefaces [Schibsted Grotesk](source/fonts/OFL-Schibsted-Grotesk.txt) and [FP Display, based on Bricolage Grotesque](source/fonts/OFL-Bricolage-Grotesque.txt), both SIL OFL 1.1. The Futureproof Solutions marks are not covered. See [NOTICE](NOTICE).

EU Digital Policy is not produced, reviewed or endorsed by CEPS or the authors. Its summaries and notes are its own, come without warranty, and should be checked against the original publication before being cited. To report an error, [open an issue](https://github.com/Bo-debug-netizen/eu-digital-policy/issues).

## Offline use and build

- **Offline:** download the offline zip from the [latest release](https://github.com/Bo-debug-netizen/eu-digital-policy/releases/latest), unzip it and open `index.html`. It holds the guide and the CEPS source files it links to.
- **Build:** `index.html` is generated from `source/` (code, data and one language file per language). `node source/build.js` builds and validates the data; `node source/check.js` runs the browser checks (Node.js 22 or later, with Edge or Chrome); `node source/publish.js "what changed"` stamps the date, builds, checks, commits and pushes, and stops if any step fails.
