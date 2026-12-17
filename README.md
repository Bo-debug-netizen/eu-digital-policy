# EU Digital Policy

An independent, interactive guide to EU digital legislation and the bodies that govern it, built on the CEPS dataset by Kai Zenner and J. Scott Marcus (fifth edition, November 2026).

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

- **Data, figures and policy overview:** Kai Zenner and J. Scott Marcus, *A dataset of EU legal and policy instruments for the digital world*, Fifth Edition, CEPS, November 2026. © CEPS 2026. Data as of 20 October 2026.
- **EU Digital Policy (this guide):** made by Bo Yu (Futureproof Solutions).
- **Typeface:** Instrument Sans, © The Instrument Sans Project Authors, under the SIL Open Font License 1.1 ([licence](source/fonts/OFL.txt)).

Suggested citation for the dataset: Zenner, K. and Marcus, J. S. (2026), 'A dataset of EU legal and policy instruments for the digital world', CEPS.

EU Digital Policy is an independent, unofficial companion. It is not produced, reviewed or endorsed by CEPS or the authors. The summaries, cross-references and discrepancy notes are its own, come without warranty, and should be checked against the original publication before being cited.

## Terms

The CEPS dataset may be used, modified and distributed freely, provided the source is properly attributed and no endorsement by CEPS is implied. The full terms are reproduced verbatim in the guide under Sources & method, and the original CEPS files are in [`ceps/`](ceps/).

The code in `source/` is © 2026 Bo Yu (Futureproof Solutions).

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
| `source/meta.json` | Name, public address, maker and update date |
| `source/social-card.html` | Source of `social-card.png`, the link-preview image |
