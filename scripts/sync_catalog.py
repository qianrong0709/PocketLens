#!/usr/bin/env python3
"""Build both site snapshots from the AIDD-Skills PocketLens catalog, offline."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
OUTPUTS = (ROOT / "src/data/atlas.json", ROOT / "public/data/atlas.json")
GUIDE_SOURCES = ("posebusters", "plinder", "molgenbench", "vina", "plif")
CLAIMS = {
    "task": "task", "representations": "representation", "inputs": "inputs",
    "inputState": "state", "pocketTreatment": "adaptation", "framework": "framework",
    "outputs": "outputs", "dataset": "dataset", "dockingProtocol": "evaluation",
    "atomCount": "size_rule",
}


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def convert(data, prior):
    encoded = json.dumps({k: v for k, v in data.items() if k != "catalog_digest"},
                         ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    digest = sha256(encoded.encode()).hexdigest()
    if data.get("catalog_digest", digest) != digest:
        raise ValueError("Upstream catalog digest is stale")
    updated = data["updated"]
    old_methods = {m["id"]: m for m in prior["methods"]}
    old_sources = {s["id"]: s for s in prior["sources"]}
    sources = {k: old_sources[k] for k in GUIDE_SOURCES}
    # Keep source dates tied to the configuration review, including older batches.
    inspected = {}
    for row in data["records"]:
        checked = row.get("audit", {}).get("checked", updated)
        refs = [row.get("paper"), row.get("code")]
        refs.extend(ref["source"] for ref in row["evidence"].values())
        refs.extend(ref["source"] for ref in row["assertions"])
        for url in refs:
            if url:
                inspected[url] = max(checked, inspected.get(url, ""))
    indexed = {s["url"]: s["id"] for s in sources.values()}
    methods = {}
    configs = []

    def add(url, key, title, kind, version, local=None):
        if url in indexed:
            return indexed[url]
        if key in sources or not url.startswith("https://"):
            raise ValueError(f"Invalid or conflicting source {key}: {url}")
        sources[key] = dict(id=key, title=title, url=url, kind=kind, version=version, checked=inspected.get(url, updated))
        if local:
            sources[key]["localReferenceIds"] = local
        indexed[url] = key
        return key

    add(data["review"], "pocketlens-review", data["review_title"], "paper", "Digital Discovery · 2026")
    reviewed = {r["method_id"]: r["audit"] for r in data["records"] if "audit" in r}
    for m in data["methods"]:
        key = m["id"]
        if key in methods:
            raise ValueError(f"Duplicate method {key}")
        local = old_methods.get(key, {}).get("localReferenceIds", [])
        paper = add(m["paper"], key + "-paper", m["title"], "paper", f"{m['source_type']} · {m['year']}", local)
        code = add(m["code"], key + "-code", m["name"] + " repository", "code",
                   "Repository record · execution and weights unverified") if m["code"] else None
        access = "Public" if code else "Unknown"
        if key in reviewed:
            entry = reviewed[key]["entry"]
            if entry["status"] == "on_request":
                access = "By request"
            elif entry["status"] == "unverified" and code:
                access = "Task unverified"
            elif entry["status"] == "code_reviewed" and not code:
                access = "Supplement"
        methods[key] = {
            **{k: v for k, v in m.items() if k not in ("code", "paper")},
            "familyLabel": data["families"][m["family"]],
            "sourceId": paper, "codeSourceId": code, "repo": m["code"],
            "code": access, "replication": "Not run by the Atlas",
            "localReferenceIds": local,
        }
    for row in data["records"]:
        m = methods[row["method_id"]]
        if (row["family"] != m["family"] or row["paper"] != sources[m["sourceId"]]["url"]
                or row["code"] != m["repo"] or row["name"] != m["name"]):
            raise ValueError(f"Inconsistent identity in {row['id']}")
        m.setdefault("framework", row["framework"] or "Unknown")
        config = {
            "id": row["id"], "methodId": m["id"], "label": row["variant"],
            "scopeLabel": data["input_scopes"][row["input_scope"]],
            "notes": row["notes"], "limitations": row["limitations"], "inputScope": row["input_scope"],
        }

        if "audit" in row:
            audit = row["audit"]
            for dimension in data["audit_fields"]:
                field = audit[dimension]
                if (field["status"] not in data["audit_levels"] or not field["detail"] or not field["sources"]
                        or not all(r["source"].startswith("https://") and r["locator"] for r in field["sources"])):
                    raise ValueError(f"Incomplete evidence in {row['id']}: {dimension}")
            config["audit"] = audit
            config["auditLabels"] = {
                k: data["audit_levels"][audit[k]["status"]] for k in data["audit_fields"]
            }

        def trace(ref):
            url = ref["source"]
            if url not in indexed:
                parsed = urlparse(url)
                code = parsed.hostname == "github.com" or parsed.path.endswith(".zip")
                key = m["id"] + "-" + sha256(url.encode()).hexdigest()[:12]
                label = parsed.path.split("/")[-1] + (" " + parsed.fragment if parsed.fragment else "")
                version = "Evidence link · " + parsed.hostname
                add(url, key, m["name"] + " · " + label, "code" if code else "article", version)
            if not ref["locator"]:
                raise ValueError(f"Missing locator in {row['id']}")
            return {"sourceId": indexed[url], "locator": ref["locator"]}

        if set(row["evidence"]) != set(CLAIMS.values()):
            raise ValueError(f"Unmapped fields in {row['id']}")
        for field, key in CLAIMS.items():
            ref = row["evidence"][key]
            value = row[key]
            if (value is None) != (ref["status"] == "unknown"):
                raise ValueError(f"Uncertain field mismatch in {row['id']} / {key}")
            config[field] = {"value": value if value is not None else "Unknown",
                             "status": ref["status"], **trace(ref)}
        config["evidence"] = [dict(statement=e["statement"], **trace(e)) for e in row["assertions"]]
        configs.append(config)

    if len(configs) != len({c["id"] for c in configs}) or set(methods) != {c["methodId"] for c in configs}:
        raise ValueError("Duplicate configuration or missing method")
    return {
        "auditFields": data["audit_fields"], "auditLevels": data["audit_levels"], "auditDate": data["audit_date"],
        "siteName": prior["siteName"], "schemaVersion": "2.2", "version": updated.replace("-", "."),
        "siteUpdatedAt": updated, "curationDate": updated, "literatureCutoff": data["curation_date"],
        "cutoffNote": data["scope"], "reviewTitle": data["review_title"], "review": data["review"],
        "reviewStatus": "Published in Digital Discovery · Tables 1 and 4 mapped",
        "catalogDigest": digest, "families": data["families"], "inputScopes": data["input_scopes"],
        "methods": list(methods.values()), "configurations": configs,
        "related": data["related"], "sources": list(sources.values()),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("catalog", type=Path, help="AIDD-Skills/skills/pocketlens/references/atlas.json")
    parser.add_argument("--check", action="store_true", help="fail on drift without writing")
    args = parser.parse_args()
    atlas = convert(read(args.catalog), read(OUTPUTS[0]))
    content = (json.dumps(atlas, ensure_ascii=False, indent=2) + "\n").encode()
    for path in OUTPUTS:
        if args.check:
            if path.read_bytes() != content:
                parser.error(f"{path} differs from the supplied catalog")
        else:
            path.write_bytes(content)
    print(f"{len(atlas['methods'])} methods, {len(atlas['configurations'])} configurations, "
          f"{len(atlas['related'])} related works. Catalog SHA-256 {atlas['catalogDigest']}")


if __name__ == "__main__":
    main()
