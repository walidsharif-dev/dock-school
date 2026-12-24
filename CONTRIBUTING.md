# Contributing to Dock School

## Start with an observation

Keep the default yard and rewards. For seeds 7, 29 and 61 record greedy successes and mean successful steps after 100 and 500 episodes. Retain failures.

[Check existing issues](https://github.com/walidsharif-dev/dock-school/issues) and choose the closest report form. Include the page, device, browser, steps, expected outcome and what you saw. Use invented examples. Please leave out client records, credentials and personal details.

The [roadmap](ROADMAP.md) describes proposed work. Reproducible results, accessibility observations and documentation corrections are welcome. For external code, images or data, discuss scope and rights with the maintainer before submitting a patch. This repository has no general reuse licence. No rights are requested through this guide.

## Verification

Use Node.js 24 from the repository root. No package installation is needed.

```sh
node --test test.mjs verify-types.mjs
node build.mjs
```

Open `dist/index.html` in a browser. Test the README example, reset the page, then check keyboard navigation, a narrow screen and reduced motion. If working on an agreed patch, copy the new `dist/index.html` to the root `index.html` after a successful build. Keep edits in the source modules, styles and shell.

For cross-project links, serve sibling folders under their repository names, for example with `python -m http.server 8000 --bind 127.0.0.1` in their shared parent. Open the project path on localhost. A file opened directly can run the model, but directory links need a web server.

## Review

Keep each agreed patch focused. Explain the result and how to reproduce it. Identify third-party or AI-assisted material and its source. Include evidence for any performance claim. Follow the [conduct guide](CODE_OF_CONDUCT.md) and use the [security process](SECURITY.md) for sensitive concerns.
