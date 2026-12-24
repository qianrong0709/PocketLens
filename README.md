![PocketLens](.github/cover.jpg)

# PocketLens

[![Atlas tests and build](https://github.com/qianrong0709/PocketLens/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/qianrong0709/PocketLens/actions/workflows/checks.yml) · [Contributing](CONTRIBUTING.md)

PocketLens is the interactive companion to our review in *Digital Discovery*.

**[Pocket-based 3D molecular generation: binding-environment representations and pocket adaptability](https://doi.org/10.1039/D6DD00558F)**  
Rong Qian, Tingfei Zhu, Jiacai Yi, Woruo Chen, Lei Wang, Yanjing Duan, Ling Zhang, Jin Liu, Aiping Lyu, Dongsheng Cao and Bo Huang  
[DOI 10.1039/D6DD00558F](https://doi.org/10.1039/D6DD00558F)

The review asks two questions. What information about a binding environment does a model use? How much freedom does the protein have to adapt as a molecule is generated? Use the atlas to compare these choices across methods, then follow each record back to its source.

[Explore PocketLens](https://qianrong0709.github.io/PocketLens/) · [Method records](src/data/atlas.json) · [Run locally](#development)

### Catalog coverage

The 2026-12-24 catalog covers **59 methods and 74 configurations**. [Table 1](https://qianrong0709.github.io/PocketLens/#/methods?reviewTable=Table+1) maps to 29 core methods. [The review map](https://qianrong0709.github.io/PocketLens/#/review-map) lists PGMG and ECloudGen separately alongside PocketGPT from the text. These three generate molecular strings and are excluded from the core count. [Table 4](https://qianrong0709.github.io/PocketLens/#/methods?reviewTable=Table+4) links eight study comparisons to their evaluation settings.

Choose a primary family from the review or inspect a particular configuration. Families beyond Table 1 are editorial assignments. Input evidence distinguishes 66 configurations with inspected entry points and eight with paper-level conditions. The latter can omit preprocessing or runtime inputs. Selective updates extend the original 2026-10-04 collection.

[Explore all 74 configurations](https://qianrong0709.github.io/PocketLens/#/methods?audit=Reviewed) or [filter for weight listings](https://qianrong0709.github.io/PocketLens/#/methods?weights=File+listed). Open a configuration or expand a comparison cell for its inference entry, checkpoint, split and evaluation sources. [The evidence notes](https://github.com/qianrong0709/AIDD-Skills/blob/main/skills/pocketlens/references/reproducibility.md) include inspection dates and source links. For [45 configurations](https://qianrong0709.github.io/PocketLens/#/methods?entry=Code+inspected&weights=File+listed&split=Code+inspected&protocol=Code+inspected), the entry, split selection and evaluation code were inspected and a weight file or archive was listed. No checkpoint was loaded and no model was run.

The [38-configuration follow-up](https://github.com/qianrong0709/AIDD-Skills/blob/main/skills/pocketlens/references/reproducibility.md#evidence-gaps) resolved 18 evidence gaps. [29 configurations still have gaps](https://qianrong0709.github.io/PocketLens/#/methods?gap=Any+gap). A split selector can establish which partition is read without verifying every ID. Evaluation code may cover only a specific metric such as validity.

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

The [PocketLens catalog in AIDD-Skills](https://github.com/qianrong0709/AIDD-Skills/blob/main/skills/pocketlens/references/atlas.json) supplies method and configuration records. To refresh a local checkout, pass that file to the offline converter. Use Python 3.10 or later.

```sh
catalog=../AIDD-Skills/skills/pocketlens/references/atlas.json
python3 scripts/sync_catalog.py "$catalog"
python3 scripts/sync_catalog.py "$catalog" --check
npm test
npm run build:pages
```

The converter preserves the site's evaluation guide sources and local reference IDs. It writes identical snapshots to `src/data/atlas.json` and `public/data/atlas.json`. The `catalogDigest` matches `catalog_digest` in AIDD-Skills. The check fails if either snapshot differs from the supplied catalog. Keep the three Vina modes separate and preserve unresolved fields when contributing.

Experimental structure coordinates and provenance are under `public/structures`. The examples use RCSB entries [1HCK](https://www.rcsb.org/structure/1HCK) and [1HCL](https://www.rcsb.org/structure/1HCL). PDB coordinate usage follows the [wwPDB policy](https://www.wwpdb.org/about/usage-policies). The bundled 3Dmol.js library retains its license and provenance in `public/vendor`.

All website runtime assets are served by this site. The website does not need a remote molecular viewer or runtime downloads from a third-party CDN. Reference links open their respective publishers or repositories when followed.

This repository contains the public website. Manuscript source documents, reference PDFs, local backups, credentials, and workstation logs are not included.
