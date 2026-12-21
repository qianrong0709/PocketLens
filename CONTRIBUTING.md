# Contributing to PocketLens

Search existing issues first. For a bug, include the method, task configuration, selected filters and browser version. For a larger change, describe the intended workflow before implementing it.

Cite the paper section or table for each inference input and pocket state. Mark unreported details as unknown.

### Local checks

Run from the repository root with Node.js 22.12 or later.

```sh
npm ci
npm test
npm run build:pages
```

For method changes, update the shared AIDD-Skills catalog and run the [offline converter and drift check](README.md#data-and-structures). For viewer changes, include the structure ID and a screenshot.

Submit a focused pull request with the commands you ran, results and remaining limitations. Use only redistributable examples. Do not attach private research data or credentials.
