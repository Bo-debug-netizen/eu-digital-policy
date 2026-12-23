# EU Digital Policy

**English** · [Français](README.fr.md) · [简体中文](README.zh.md)

EU Digital Policy is an independent, interactive guide to the CEPS dataset of EU digital legislation (Zenner and Marcus, 2026, Fifth Edition). It shows which EU digital laws apply, which are marked for revision and which bodies govern them, each with its source: 171 applicable laws, the 677 governance mandates attached to them, and each law's impact-assessment and evaluation record.

It is intended for lawyers, compliance officers, regulators, policy analysts, researchers and journalists, and is free to use: it opens in any current browser, with no account or installation, in English, French and Simplified Chinese.

**[Open the guide](https://www.futureproofsolutions.fr/eu-digital-policy/guide)** · [Ouvrir en français](https://www.futureproofsolutions.fr/eu-digital-policy/guide?lang=fr) · [打开中文版](https://www.futureproofsolutions.fr/eu-digital-policy/guide?lang=zh) · [Download for offline use](https://github.com/Bo-debug-netizen/eu-digital-policy/releases/latest) · [Cite or reuse](#citation-and-reuse)

[![EU Digital Policy, in English, French and Chinese: 171 applicable laws, 89 marked for revision, 677 governance mandates](social-card.png)](https://www.futureproofsolutions.fr/eu-digital-policy/guide)

**Data as of:** 20 October 2026 (CEPS dataset, Fifth Edition) · **Guide last updated:** 23 December 2026

## Scope and limitations

The CEPS dataset maps EU digital legislation in several components. EU Digital Policy brings four of them, the policy overview, the workbook and two large-format figures (the Green Wall and the Governance Iceberg), together on a single page that can be searched, cited and used offline. Each law opens a record that combines its status, workbook entry, impact assessment, evaluation, governing bodies, connected laws and the passages of the policy overview that discuss it. CEPS sets out its counting and classification rules in a separate [Methodology Paper](https://cdn.ceps.eu/2026/11/Dataset_112026-Explaining-the-methodology.pdf), which is not included here.

The guide is an independent companion. It is not a CEPS or EU publication and does not constitute legal advice. It reflects the data as of 20 October 2026 and does not track later developments. CEPS material is reproduced as published: where the policy overview, the workbook and the figures disagree, the guide shows both readings in a note labelled **Guide's note** and never corrects the source.

## Sectors covered

The dataset sorts EU digital legislation into twelve sectors, from research and emerging technologies to the digital transformation of individual industries. The sector names are CEPS's. The descriptions are this guide's short summaries of the CEPS definitions, which the guide gives in full.

|  | Sector | What it covers |
|---|---|---|
| A | Research, Innovation & Emerging Technologies | Funding and governance of research in AI, quantum, high-performance computing and other critical technologies |
| B | Industrial Policy & Strategic Autonomy | Industrial capacity and economic security, including semiconductors, cloud, energy grids and critical raw materials |
| C | Connectivity & Digital Infrastructure | Telecom networks, radio spectrum, domain names, public-sector interoperability and space programmes |
| D | Competition & Market Access | Competition, state aid, public procurement, customs and company digitalisation |
| E | Product Safety, Compliance & Standards | Product safety, conformity assessment and standardisation |
| F | Intellectual Property & Digital Creativity | Copyright, designs, trade marks, patents, databases, software and trade secrets |
| G | Data Governance, Privacy & Digital Identity | Data protection and privacy, digital identity and trust services, data sharing and reuse |
| H | Cybersecurity & Digital Resilience | Security of networks, information systems, products with digital elements and critical entities |
| I | Platforms, Online Services & Media | Online platforms, gatekeepers, audiovisual and media services, political advertising and platform work |
| J | Digital Consumer Rights & E-Commerce | Consumer protection, contracts and redress in online commerce |
| K | Digital Justice, Security & Rights | Cybercrime, digital evidence, digitalised judicial and border procedures, and their fundamental-rights safeguards |
| L | Sectoral Digital Transformation | Sector rules that depend on data and digital systems, in finance, tax, health, mobility, labour and migration |

## Features

| View | Contents |
|---|---|
| **Overview** | The three key figures, the policy overview's figures and tables, and summaries of its findings, each linked to the page it summarises |
| **Laws** | The 158 Green Wall entries in one table: filter by sector and status, sort, and export to CSV |
| **Green Wall** | CEPS Figure 2: every entry by sector and status; each box opens its record |
| **Governance Iceberg** | CEPS Figure 3: the bodies that govern each group of laws, sector by sector; each box opens its record |
| **Sources & method** | The status key, the nine body types, the authors' counting rules, discrepancies between sources, the source files and the dataset terms |

- **Law records:** status as of 20 October 2026 in both CEPS wordings (Figure 2 and workbook Table 1), workbook entry, impact assessment, evaluation, governance records, Iceberg bodies, connected laws, the relevant passages of the policy overview, and any discrepancy between sources.
- **Body records:** institutional type, shading and badge in the figure, law group, connected laws and the passages that mention the body.
- **Search:** laws, bodies, findings and tables by name, acronym (GDPR) or act number (2016/679). Accents and case are ignored, and a misspelt query falls back to the closest match. The French and Chinese versions also match English names.
- **Links and citations:** the view, filters, sort order and open record are part of the address, so a view can be bookmarked or shared as it stands; a record's link carries the name of the law or body. **Copy citation** returns the dataset's citation with the record's exact place in it (workbook cell, figure or page), the data date where it applies, and the link.
- **CSV export:** the Laws table as displayed, with its filters and sort order and each row's workbook cell and links. The file is UTF-8 with a byte-order mark, so spreadsheets display French and Chinese text correctly, and cells that a spreadsheet could read as formulas are neutralised.
- **Print:** a print layout headed by the record's link, the data date and the print date.

## Languages

English is the authoritative version. The French and Simplified Chinese versions carry the same data, notes and features. The EN | FR | 中文 switch in the header changes the language, and links preserve the choice (`?lang=fr`, `?lang=zh`).

- **French:** act titles are the official EUR-Lex titles, in full in records and in their official short form in lists. EU bodies carry their official French names, each sourced from an EU publication, and the official French acronym where an EU source defines one (RGPD, ABE, AEMF); otherwise the English acronym is kept (DSA, DMA). EUR-Lex links open the French text wherever EUR-Lex publishes one.
- **Chinese:** a reference translation, marked as non-authoritative on every page and in print. Acts and bodies keep their official English names and numbers. A Chinese name is used only where an authoritative EU source in Chinese uses one, in practice the EU Delegation to China's own pages (for example 通用数据保护条例 for the GDPR), and the source is recorded. EUR-Lex publishes no Chinese texts, so its links open the English text.
- **Both:** CEPS's own wording remains in English, as published; its definitions, headings and notes are followed by the guide's translation, labelled as such.
- **Review:** both translations went through several rounds of independent review, covering terminology and names against primary EU sources, the native legal register in context, and sentence-by-sentence fidelity to the English.

## Offline use

Download the offline archive from the [latest release](https://github.com/Bo-debug-netizen/eu-digital-policy/releases/latest), unzip it and open `index.html`; no connection is needed after that. The archive contains the guide, the CEPS source files it links to and the licence texts.

## Data integrity

- The workbook text shown in the guide was compared cell by cell with this edition of the CEPS workbook: 158 law, 150 impact-assessment, 133 evaluation and 637 governance records (131 law-group headings and 506 bodies), with no differences. Status labels match both the workbook's colour coding and Figure 2.
- Every build validates the edition's totals, the arithmetic of the figures and tables and the cross-references between the data files, and confirms that the CEPS files are the published ones (SHA-256).
- Every published version passes 141 automated checks in a headless browser across the three languages, covering layout at phone, laptop and desktop widths, keyboard and touch use, search, the language switch, CSV export, printing, and French and Chinese typography.
- The page makes no external requests and works offline.

## Citation and reuse

Cite the data in the form the dataset requires:

> Zenner, K. and Marcus, J.S. (2026), ‘A dataset of EU legal and policy instruments for the digital world’, Fifth Edition, CEPS.

To cite a specific record, use **Copy citation** in the guide. To cite the guide itself, use [CITATION.cff](CITATION.cff) (*Cite this repository* on GitHub).

| Reused material | Credit | Terms |
|---|---|---|
| CEPS data, figures and policy overview | The citation above | Copyright CEPS 2026. The dataset may be used for any purpose, unchanged or modified, and freely distributed, provided the source is properly attributed and nothing suggests that CEPS endorses the use ([full notice](ceps/Dataset_112026-Policy-overview.pdf), page 2) |
| The guide's own text: summaries, discrepancy notes and cross-references | Bo Yu (Futureproof Solutions), EU Digital Policy | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Code | Copyright (c) 2026 Bo Yu (Futureproof Solutions) | [MIT](LICENSE) |
| Typefaces | [Schibsted Grotesk](source/fonts/OFL-Schibsted-Grotesk.txt); [FP Display, based on Bricolage Grotesque](source/fonts/OFL-Bricolage-Grotesque.txt) | SIL OFL 1.1 |

The Futureproof Solutions marks are not covered by these licences. [NOTICE](NOTICE) sets out the terms for each part of the repository.

## Credits

- **Data, figures and policy overview:** Kai Zenner and J. Scott Marcus, CEPS.
- **EU Digital Policy (this guide):** made by [Bo Yu](https://www.linkedin.com/in/bycsr/) ([Futureproof Solutions](https://www.futureproofsolutions.fr/?lang=en)).

EU Digital Policy is not produced, reviewed or endorsed by CEPS or the authors. Its summaries and notes are its own and come without warranty; check them against the original publication before citing them.

## Feedback

Corrections and questions are welcome in English, French or Chinese: [open an issue](https://github.com/Bo-debug-netizen/eu-digital-policy/issues).

## Development

`index.html` is generated from `source/`: code, data and one language file per language. There is nothing to install: the build and the checks need only Node.js 22 or later, and the browser checks drive Microsoft Edge or Google Chrome.

```sh
node source/build.js              # build index.html and validate the data
node source/check.js              # run the browser checks
node source/publish.js "message"  # stamp the date, build, check, commit and push; stops if any step fails
```
