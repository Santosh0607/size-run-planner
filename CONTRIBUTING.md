# Contribute to SizeRun

We welcome improvements from people who plan orders, print production sheets or manage sizes on a phone. Use a made-up order and explain which totals or steps you expect.

1. Check [issues](https://github.com/Santosh0607/size-run-planner/issues) and [open pull requests](https://github.com/Santosh0607/size-run-planner/pulls) for related work. If you want to work on an issue, a short note on your approach helps others avoid duplicate effort.
2. Fork the repository, create a branch from main and open `index.html` in a browser. No build step is required.
3. Keep the patch focused on one user problem. Keep imports local. Validate files before changing the current sheet. Use textContent for order details. Reconcile row and column sums, then check the print view.
4. For logic changes, include a regression case in `planner.test.js`. With Node.js 22 or newer, run `node --test planner.test.js`. For interface changes, check a narrow screen, desktop and keyboard navigation. The optional Chrome check is `node scripts/browser-check.js`.
5. In the pull request, link any related issue, describe the change and report tests, including anything you could not run. A small example is often more useful than a long description.

Please keep the app usable offline and avoid adding tracking or unnecessary dependencies. Use fictional data in reports. If you find a security concern, use GitHub's private reporting option where available, or request a private channel without posting sensitive details.
