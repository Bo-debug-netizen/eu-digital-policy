# EU Digital Policy

An independent, interactive guide to EU digital legislation and the bodies that govern it, built on the CEPS dataset by Kai Zenner and J. Scott Marcus (Fifth Edition, 2026).

**[Open EU Digital Policy](https://bo-debug-netizen.github.io/eu-digital-policy/)**

[![EU Digital Policy: 171 applicable laws, 89 marked for revision, 677 governance mandates](social-card.png)](https://bo-debug-netizen.github.io/eu-digital-policy/)

**Data as of:** 20 October 2026 (CEPS dataset, Fifth Edition)

**Guide last updated:** 18 December 2026

## What is in it

| View | What it shows |
|---|---|
| Overview | Headline numbers, Figures 1 and 4, the tables from the policy overview, and 30 summarised findings |
| Laws | All 158 Green Wall entries in a sortable, filterable table, with a CSV download that opens cleanly in spreadsheets |
| Green Wall | Figure 2: every law by sector and status. Click an entry for its full record |
| Governance Iceberg | Figure 3: the bodies and mandates behind each law, sector by sector |
| Sources & method | Status key, body types, how the authors count, where the sources differ, and the dataset terms |

Search covers laws, bodies, findings and tables, by name, acronym or act number, and suggests the nearest spelling when nothing matches (Ctrl/⌘ + K).

Every record shows its status as of the data date, with the source's own definition. Text quoted from CEPS carries its source reference; the guide's own notes are marked **Guide's note**.

## Share and cite

Every view, law, body, finding and filter has its own address. Use **Share** in the top bar, or **Copy link** in any detail panel or finding. Links to a law or body carry its name, so they keep working when a later edition reorders the dataset; older numbered links still open. Some examples:

- [The GDPR on the Green Wall](https://bo-debug-netizen.github.io/eu-digital-policy/#wall~law/general-data-protection-regulation-gdpr)
- [The AI Act in the Laws table](https://bo-debug-netizen.github.io/eu-digital-policy/#laws~law/ai-act)
- [The European Data Protection Board under the GDPR on the Governance Iceberg](https://bo-debug-netizen.github.io/eu-digital-policy/#iceberg~body/european-data-protection-board-edpb-in-gdpr)
- [Laws in sector G that are being updated](https://bo-debug-netizen.github.io/eu-digital-policy/#laws/G+upd)
- [Finding 1: new laws sit on older foundations](https://bo-debug-netizen.github.io/eu-digital-policy/#overview/findings/p9)

**Copy citation**, in any law or body record and under each finding, copies the dataset's citation followed by the record's place in it (workbook table and cell, or policy overview page), the data date and the link.

## Credits

- **Source of the data, figures and policy overview:** Zenner, K. and Marcus, J.S. (2026), ‘A dataset of EU legal and policy instruments for the digital world’, Fifth Edition, CEPS. Copyright CEPS 2026. Data as of 20 October 2026.
- **EU Digital Policy (this guide):** made by [Bo Yu](https://www.linkedin.com/in/bycsr/) ([Futureproof Solutions](https://www.futureproofsolutions.fr/)).
- **Typeface:** Instrument Sans, © The Instrument Sans Project Authors, under the SIL Open Font License 1.1 ([licence](source/fonts/OFL.txt)).

When you cite the data, use the citation the dataset asks for:

> Zenner, K. and Marcus, J.S. (2026), ‘A dataset of EU legal and policy instruments for the digital world’, Fifth Edition, CEPS.

EU Digital Policy is an independent, unofficial companion. It is not produced, reviewed or endorsed by CEPS or the authors. Its summaries, cross-references and discrepancy notes are its own, come without warranty, and should be checked against the original publication before being cited.

## Licences

Different terms apply to different parts of this repository. [`NOTICE`](NOTICE) says which part [`LICENSE`](LICENSE) covers.

| Part | Terms |
|---|---|
| The code: `source/app.js`, `styles.css`, `shell.html`, `build.js`, `check.js`, `publish.js`, `woff2.js`, `social-card.html`, `404.html`, and the same code inside `index.html` | [MIT](LICENSE), © 2026 Bo Yu (Futureproof Solutions) |
| This guide's own text: the summaries of the policy overview, the discrepancy notes and the cross-references between laws, bodies and passages | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit "Bo Yu (Futureproof Solutions), EU Digital Policy" and link to the site |
| The CEPS dataset: workbook records, figures, tables and the files in [`ceps/`](ceps/) | Copyright CEPS 2026. Free to use for any purpose, unchanged or modified, and to distribute, provided the source is properly attributed and nothing suggests that CEPS endorses the use. Full notice: page 2 of the [policy overview](ceps/Dataset_112026-Policy-overview.pdf) |
| Instrument Sans | [SIL Open Font License 1.1](source/fonts/OFL.txt) |
| The EU Digital Policy logo | © 2026 Bo Yu (Futureproof Solutions). Use it to refer or link to this guide. The icon set is part of the code (MIT) |
| The Futureproof Solutions name, symbol and wordmark | © Futureproof Solutions. Not covered by the licences above |

The CC BY 4.0 licence covers Bo Yu's own contribution only. The CEPS terms continue to apply to the underlying CEPS material.

## Logo and icons

<img src="assets/logo-lockup.png" alt="EU Digital Policy logo" width="440">

The mark shows the rulebook above the waterline and the larger governance machinery below it, after the dataset's Green Wall and Governance Iceberg. The icons share one 24 px grid and a 1.75 px stroke, and take the colour of the text around them.

![The 18 icons: close, back, search, share, link, check, download, external, plus, minus, fit, file, table, wall, iceberg, sort, up, down](assets/icons.png)

Files are in [`assets/`](assets/): `logo-mark.svg`, `logo-mark-512.png`, `logo-lockup.png`, `touch-icon.png` (180 px, for phone home screens, with the corners filled because phones round them), the icon sprite `icons.svg`, and `brand.html`, a sheet that shows them all. Their sources are in `source/brand/`.

## Use it offline

Download `index.html` and the `ceps/` folder, keep them together, and open `index.html`. Everything else is inside that one file.

## Rebuild and publish

`index.html` is generated, so edit the files in `source/` and rebuild. Requires Node.js 22 or later; the check also needs Edge or Chrome.

```
node source/build.js                     rebuild index.html (stops if the data no longer adds up)
node source/check.js                     open index.html in headless Edge or Chrome and check it
node source/publish.js "what changed"    stamp today's date, rebuild, check, commit and push
```

The build checks the data against the edition's own numbers in `source/meta.json` (158 entries, 171 laws, 677 mandates, every link between the files). The check opens the built page from disk and tests deep links, search, filters, the CSV, printing and widths from 320 to 1920 px. Publishing stops, with nothing committed, if either fails.

| Path | Contents |
|---|---|
| `source/shell.html`, `styles.css`, `app.js` | Page shell, styles and behaviour |
| `source/data/` | The four data blocks: Green Wall cells, workbook records, Iceberg boxes, policy overview |
| `source/figures/` | Figures 2 and 3 as inline SVG, and the source's status definitions |
| `source/fonts/` | Instrument Sans and its licence; `source/woff2.js` packs the fonts as WOFF2 for the page |
| `source/brand/` | The logo mark, the icon sprite, and the Futureproof Solutions symbol and wordmark |
| `source/meta.json` | Name, public address, maker (with links), repository, update date, and the edition's numbers the build checks |
| `source/check.js` | The browser check, with no dependencies |
| `source/social-card.html` | Source of `social-card.png`, the link-preview image |

## Changes

| Date | What changed |
|---|---|
| 18 December 2026 | Fonts packed as WOFF2 (the page is about 100 KB smaller); a home-screen icon; buttons say Show for a place in the guide and Open for a record, view or file; the Laws table's sort order is kept in its link; `NOTICE` says what `LICENSE` covers |
| 18 December 2026 | The build checks the data adds up; shared links name the law or body; a message if the page cannot start or a link names a missing record; the Iceberg says it is loading |
| 18 December 2026 | Copy citation with the record's place in the dataset; the tab names the open record; body types and connected laws in records; links say where they go; spreadsheet-safe CSV; printouts carry their link and data date |
| 18 December 2026 | The Laws table fits laptop widths; small screens and high zoom scroll as one page; the header keeps one row; heading order and keyboard focus fixed |
| 18 December 2026 | Search by words, acronyms and act numbers, one result per body, nearest spelling when nothing matches |
| 18 December 2026 | Data date and status definitions on every view and record; the guide's own notes marked; differences between Figure 2 and workbook Table 1 noted; the authors' finding headings quoted |
| 18 December 2026 | The dataset terms trimmed to the legally required part |
| 17 December 2026 | First publication: five views, search, deep links, CSV; Figure 1 redrawn; logo, icons, maker links and licences |
