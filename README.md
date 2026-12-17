# EU Digital Policy

An independent, interactive guide to EU digital legislation and the bodies that govern it, built on the CEPS dataset by Kai Zenner and J. Scott Marcus (Fifth Edition, 2026).

**[Open EU Digital Policy](https://bo-debug-netizen.github.io/eu-digital-policy/)**

[![EU Digital Policy: 171 applicable laws, 89 marked for revision, 677 governance mandates](social-card.png)](https://bo-debug-netizen.github.io/eu-digital-policy/)

**Last updated:** 17 December 2026

## What is in it

| View | What it shows |
|---|---|
| Overview | Headline numbers, Figures 1 and 4, the tables from the policy overview, and 30 summarised findings |
| Laws | All 158 Green Wall entries in a sortable, filterable table, with CSV download |
| Green Wall | Figure 2: every law by sector and status. Click an entry for its full record |
| Governance Iceberg | Figure 3: the bodies and mandates behind each law, sector by sector |
| Sources & method | Status key, how the authors count, where the sources differ, and the dataset terms |

Search covers laws, bodies, findings and tables (Ctrl/⌘ + K).

## Share a link

Every view, law, body, finding and filter has its own address. Use **Share** in the top bar, or **Copy link** in any detail panel or finding. Some examples:

- [The GDPR on the Green Wall](https://bo-debug-netizen.github.io/eu-digital-policy/#wall~law/66)
- [The AI Act in the Laws table](https://bo-debug-netizen.github.io/eu-digital-policy/#laws~law/122)
- [The European Data Protection Board on the Governance Iceberg](https://bo-debug-netizen.github.io/eu-digital-policy/#iceberg~body/G-body-18)
- [Laws in sector G that are being updated](https://bo-debug-netizen.github.io/eu-digital-policy/#laws/G+upd)
- [Finding 1: new laws sit on older foundations](https://bo-debug-netizen.github.io/eu-digital-policy/#overview/findings/p9)

## Credits

- **Source of the data, figures and policy overview:** Zenner, K. and Marcus, J.S. (2026), ‘A dataset of EU legal and policy instruments for the digital world’, Fifth Edition, CEPS. Copyright CEPS 2026. Data as of 20 October 2026.
- **EU Digital Policy (this guide):** made by [Bo Yu](https://www.linkedin.com/in/bycsr/) ([Futureproof Solutions](https://www.futureproofsolutions.fr/)).
- **Typeface:** Instrument Sans, © The Instrument Sans Project Authors, under the SIL Open Font License 1.1 ([licence](source/fonts/OFL.txt)).

When you cite the data, use the citation the dataset asks for:

> Zenner, K. and Marcus, J.S. (2026), ‘A dataset of EU legal and policy instruments for the digital world’, Fifth Edition, CEPS.

EU Digital Policy is an independent, unofficial companion. It is not produced, reviewed or endorsed by CEPS or the authors. The views in the dataset are the authors' own and do not represent the position of the European Parliament or the EPP Group. The authors give no warranty as to the accuracy of the content, and neither does this guide. Its summaries, cross-references and discrepancy notes are its own and should be checked against the original publication before being cited.

## Licences

Different terms apply to different parts of this repository.

| Part | Terms |
|---|---|
| The code: `source/app.js`, `styles.css`, `shell.html`, `build.js`, `publish.js`, `social-card.html`, `404.html`, and the same code inside `index.html` | [MIT](LICENSE), © 2026 Bo Yu (Futureproof Solutions) |
| This guide's own text: the summaries of the policy overview, the discrepancy notes and the cross-references between laws, bodies and passages | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit "Bo Yu (Futureproof Solutions), EU Digital Policy" and link to the site |
| The CEPS dataset: workbook records, figures, tables and the files in [`ceps/`](ceps/) | Copyright CEPS 2026. All components of the dataset are intended for public use: free to use for any purpose, unchanged or modified, and to distribute, provided the source is properly attributed and nothing suggests that CEPS endorses the use. No warranty as to accuracy. The notice is reproduced in full in the guide under Sources & method |
| Instrument Sans | [SIL Open Font License 1.1](source/fonts/OFL.txt) |
| The EU Digital Policy logo | © 2026 Bo Yu (Futureproof Solutions). Use it to refer or link to this guide. The icon set is part of the code (MIT) |
| The Futureproof Solutions name, symbol and wordmark | © Futureproof Solutions. Not covered by the licences above |

The CC BY 4.0 licence covers Bo Yu's own contribution only. The CEPS terms continue to apply to the underlying CEPS material.

## Logo and icons

<img src="assets/logo-lockup.png" alt="EU Digital Policy logo" width="440">

The mark shows the rulebook above the waterline and the larger governance machinery below it, after the dataset's Green Wall and Governance Iceberg. The icons share one 24 px grid and a 1.75 px stroke, and take the colour of the text around them.

![The 18 icons: close, back, search, share, link, check, download, external, plus, minus, fit, file, table, wall, iceberg, sort, up, down](assets/icons.png)

Files are in [`assets/`](assets/): `logo-mark.svg`, `logo-mark-512.png`, `logo-lockup.png`, the icon sprite `icons.svg`, and `brand.html`, a sheet that shows them all. Their sources are in `source/brand/`.

## Use it offline

Download `index.html` and the `ceps/` folder, keep them together, and open `index.html`. Everything else is inside that one file.

## Rebuild and publish

`index.html` is generated, so edit the files in `source/` and rebuild. Requires Node.js.

```
node source/build.js                     rebuild index.html
node source/publish.js "what changed"    stamp today's date, rebuild, commit and push
```

| Path | Contents |
|---|---|
| `source/shell.html`, `styles.css`, `app.js` | Page shell, styles and behaviour |
| `source/data/` | The four data blocks: Green Wall cells, workbook records, Iceberg boxes, policy overview |
| `source/figures/` | Figures 2 and 3 as inline SVG, and the source's status definitions |
| `source/fonts/` | Instrument Sans and its licence |
| `source/brand/` | The logo mark, the icon sprite, and the Futureproof Solutions symbol and wordmark |
| `source/meta.json` | Name, public address, maker (with links) and update date |
| `source/social-card.html` | Source of `social-card.png`, the link-preview image |
