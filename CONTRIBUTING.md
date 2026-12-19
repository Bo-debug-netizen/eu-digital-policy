# Contributing to EU Digital Policy

Thank you for helping to keep this guide accurate. It is an independent companion to the CEPS dataset of EU digital legislation (Zenner and Marcus, 2026, Fifth Edition), so the most useful contribution is a precise correction.

You can write in English, French or Chinese.

## Report a correction

[Open a correction](https://github.com/Bo-debug-netizen/eu-digital-policy/issues/new?template=correction.yml) and give:

- the law or body concerned, with the address of its record in the guide;
- what the guide shows;
- what the CEPS source shows, and where: the workbook cell, the figure or the page of the policy overview;
- the language you were reading.

## What the guide changes, and what it does not

The guide reproduces CEPS material as published and never corrects the source.

| You found | What it means |
|---|---|
| A difference between the guide and the CEPS source | An error in the guide. Please report it |
| A disagreement inside the CEPS material, between the policy overview, the workbook and the figures | The guide shows both readings in a note labelled **Guide's note** |
| An error in the CEPS dataset itself, or a development after 20 October 2026 | Outside the guide's scope: it reflects the data as of that date |

## Translations

English is the authoritative version. To propose a change, [open a translation issue](https://github.com/Bo-debug-netizen/eu-digital-policy/issues/new?template=translation.yml).

- **French:** act titles are the official EUR-Lex titles, and EU bodies carry their official French names. Please cite the EU publication that uses the term you propose.
- **Chinese:** a reference translation. A Chinese name is used only where an authoritative EU source in Chinese uses one.

## Code changes

Please open an issue before a pull request, so that the change can be agreed first.

`index.html` is generated from `source/`: edit the files in `source/`, never `index.html` itself. The build and the checks need only Node.js 22 or later, and the browser checks drive Microsoft Edge or Google Chrome.

```sh
node source/build.js   # build index.html and validate the data
node source/check.js   # run the browser checks
```

Both must pass. The page makes no external requests and works offline, and a change must keep it that way.

## Licences

[NOTICE](NOTICE) sets out the terms for each part of the repository. Contributions are made under those terms.

## Conduct

This project follows its [Code of Conduct](CODE_OF_CONDUCT.md).
