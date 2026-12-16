![PocketLens](.github/cover.jpg)

# PocketLens

[![Atlas tests and build](https://github.com/qianrong0709/PocketLens/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/qianrong0709/PocketLens/actions/workflows/checks.yml) · [Contributing](CONTRIBUTING.md)

PocketLens is the interactive companion to our review in *Digital Discovery*.

**[Pocket-based 3D molecular generation: binding-environment representations and pocket adaptability](https://doi.org/10.1039/D6DD00558F)**  
Rong Qian, Tingfei Zhu, Jiacai Yi, Woruo Chen, Lei Wang, Yanjing Duan, Ling Zhang, Jin Liu, Aiping Lyu, Dongsheng Cao and Bo Huang  
[DOI 10.1039/D6DD00558F](https://doi.org/10.1039/D6DD00558F)

The review asks two questions. What information about a binding environment does a model use? How much freedom does the protein have to adapt as a molecule is generated? Use the atlas to compare these choices across methods, then follow each record back to its source.

[Explore PocketLens](https://qianrong0709.github.io/PocketLens/) · [Method records](src/data/atlas.json) · [Run locally](#development)

### A first comparison

1. Choose one design task in Methods Explorer. Filter by the inputs available at inference time.
2. Compare two configurations for that task. Check whether each method needs a reference ligand or a particular pocket state before comparing its reported results.
3. Follow the evidence links to the original papers. Treat an unreported input as unknown.
4. Open the CDK2 viewer and compare the apo and bound surfaces to see which regions change between structures.

## Explore

- Methods Explorer with filters for tasks, representations, inference inputs, pocket states, generation frameworks, and code availability.
- Separate method identities and task configurations, with comparison of selected configurations.
- Evaluation guidance and traceable reference records.
- Interactive experimental CDK2 structures with local molecular surfaces and static apo/bound overlays.

Unknown or unreported scientific details remain explicitly marked. A code link does not imply that the method has been reproduced. Camera rotation and comparison of crystal structures are not molecular dynamics simulations.

## Development

Use Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

```sh
npm test
npm run build
npm run preview
```

## GitHub Pages

The deployment workflow builds for the `/PocketLens/` repository path and publishes the resulting static files. In the repository settings, select **Pages → Source → GitHub Actions**. Pushes to `main` then redeploy the site.

The live atlas is available at https://qianrong0709.github.io/PocketLens/.

## Data and structures

Method data are maintained in `src/data/atlas.json` and distributed in `public/data`. Preserve the evidence links, uncertainty labels, and distinction between methods and configurations when editing. Vina score, minimization, and docking protocols must remain distinguishable.

Experimental structure coordinates and provenance are under `public/structures`. The examples use RCSB entries [1HCK](https://www.rcsb.org/structure/1HCK) and [1HCL](https://www.rcsb.org/structure/1HCL). PDB coordinate usage follows the [wwPDB policy](https://www.wwpdb.org/about/usage-policies). The bundled 3Dmol.js library retains its license and provenance in `public/vendor`.

All website runtime assets are served by this site. The website does not need a remote molecular viewer or runtime downloads from a third-party CDN. Reference links open their respective publishers or repositories when followed.

This repository contains the public website. Manuscript source documents, reference PDFs, local backups, credentials, and workstation logs are not included.
