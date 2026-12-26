# SizeRun

Turn a shirt, hoodie or uniform order into a printable cutting sheet. Enter quantities once and see totals per color and size, the production balance, and a size mix strip. Everything stays in the browser.

![A 150-piece order with 144 planned and 6 still needed](example.svg)

**[Download the project](https://github.com/Santosh0607/size-run-planner/archive/refs/heads/main.zip)** · [Open issues](https://github.com/Santosh0607/size-run-planner/issues) · [Contribute](CONTRIBUTING.md)

Extract the archive and open `index.html` in a modern browser. No package installation, server, sign-in or external data service is required.

## Plan an order

1. The example has 144 hoodies against a 150-piece target. The 45 medium hoodies account for **31.3%** of the planned pieces. Change Forest XS from 2 to 8. The balance reaches **On target**, and the same 45 medium hoodies now account for **30.0%** of 150.
2. Start a new sheet, set the target, and enter one row per color. Blank quantity cells count as zero.
3. Use **Save JSON** for an editable file. **Open JSON** validates it before replacing the current order. **Print sheet** produces a table without the editing controls.

## File format

Version 1 has seven quantities per row, in order from XS, S, M, L, XL, 2XL to 3XL. Colors must be unique after trimming, Unicode normalization and lowercasing.

```json
{
  "version": 1,
  "name": "Club shirts",
  "target": 20,
  "rows": [
    {"color": "Navy", "counts": [0, 2, 6, 6, 4, 2, 0]}
  ]
}
```

Use 1–16 colors and 0–9,999 whole pieces per cell. The target can be up to 2,000,000. Files are limited to 64 KiB. Reloading resets the example. After editing, the browser may ask before you leave; this is not guaranteed in all browsers and does not save your data. Check that your JSON download completed. Saved files are plain text. Use fictional data in any public examples.

## Contributions welcome

We welcome improvements from people who plan orders, print production sheets or manage sizes on a phone. Use a made-up order and explain which totals or steps you expect.

[Browse open issues](https://github.com/Santosh0607/size-run-planner/issues?q=is%3Aissue+is%3Aopen) and [check open pull requests](https://github.com/Santosh0607/size-run-planner/pulls) before starting. If you found a new problem, [report it with steps to reproduce](https://github.com/Santosh0607/size-run-planner/issues/new).

## Development

- `planner.js` contains the calculation logic. `app.js` connects it to `index.html` and `style.css`.
- With Node.js 22 or newer, run `node --test planner.test.js`.
- With Chrome installed, run `node scripts/browser-check.js`. Set `CHROME_BIN` if the executable is not named `google-chrome`.

[MIT license](LICENSE)
