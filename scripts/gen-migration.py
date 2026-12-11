#!/usr/bin/env python3
"""Generate SQLite/D1 DDL from prisma/schema.prisma (offline replacement for `prisma migrate diff`).
Usage: python3 scripts/gen-migration.py > migrations/0001_init.sql"""
import re, sys

src = open("prisma/schema.prisma").read()
enums = set(re.findall(r"^enum (\w+)", src, re.M))
models = {}
for m in re.finditer(r"^model (\w+) \{(.*?)^\}", src, re.M | re.S):
    name, body = m.group(1), m.group(2)
    fields, attrs = [], []
    for line in body.strip().splitlines():
        line = line.split("//")[0].strip()
        if not line: continue
        if line.startswith("@@"): attrs.append(line); continue
        mm = re.match(r"(\w+)\s+(\w+)(\[\])?(\?)?\s*(.*)", line)
        if mm: fields.append(dict(name=mm.group(1), type=mm.group(2), list=bool(mm.group(3)), opt=bool(mm.group(4)), attrs=mm.group(5)))
    models[name] = dict(fields=fields, attrs=attrs)

SCALAR = {"String": "TEXT", "Int": "INTEGER", "Boolean": "BOOLEAN", "DateTime": "DATETIME", "Decimal": "DECIMAL", "Json": "JSONB", "Float": "REAL", "BigInt": "BIGINT"}
q = lambda s: f'"{s}"'

def default_sql(attrs, ftype):
    m = re.search(r"@default\((.*?)\)(?=\s*(@|$))", attrs)
    if not m: return None
    v = m.group(1).strip()
    if v in ("cuid()", "uuid()") or v.startswith("cuid") : return None
    if v == "now()": return "CURRENT_TIMESTAMP"
    if v == "autoincrement()": return None
    if v in ("true", "false"): return "1" if v == "true" else "0"
    if v.startswith('"'): return "'" + v.strip('"').replace("'", "''") + "'"
    if re.fullmatch(r"-?[\d.]+", v): return v
    if ftype in enums: return "'" + v + "'"
    return None

out, rels = [], []
for mname, m in models.items():
    cols, cons, idx = [], [], []
    pk = None
    for f in m["fields"]:
        if f["type"] in models:  # relation field
            r = re.search(r"@relation\((?:\"[^\"]*\",\s*)?fields: \[(.*?)\], references: \[(.*?)\](?:, onDelete: (\w+))?", f["attrs"])
            if r:
                fk, ref, od = [x.strip() for x in r.group(1).split(",")], [x.strip() for x in r.group(2).split(",")], r.group(3)
                act = {"Cascade": "CASCADE", "SetNull": "SET NULL", "Restrict": "RESTRICT", None: None}[od]
                req = not next(x for x in m["fields"] if x["name"] == fk[0])["opt"]
                act = act or ("RESTRICT" if req else "SET NULL")
                cons.append(f'CONSTRAINT {q(mname+"_"+fk[0]+"_fkey")} FOREIGN KEY ({", ".join(q(x) for x in fk)}) REFERENCES {q(f["type"])} ({", ".join(q(x) for x in ref)}) ON DELETE {act} ON UPDATE CASCADE')
            elif f["list"]:
                pass
            continue
        if f["list"]: raise SystemExit(f"scalar list unsupported: {mname}.{f['name']}")
        t = SCALAR.get(f["type"]) or ("TEXT" if f["type"] in enums else None)
        if not t: raise SystemExit(f"unknown type {f['type']}")
        col = f"{q(f['name'])} {t}"
        if "@id" in f["attrs"]: pk = f["name"]; col += " NOT NULL PRIMARY KEY"
        elif not f["opt"]: col += " NOT NULL"
        d = default_sql(f["attrs"], f["type"])
        if d is not None: col += f" DEFAULT {d}"
        cols.append(col)
        if re.search(r"@unique\b", f["attrs"]): idx.append(("UNIQUE", [f["name"]]))
    for a in m["attrs"]:
        r = re.match(r"@@(index|unique)\(\[(.*?)\]", a)
        if r: idx.append(("UNIQUE" if r.group(1) == "unique" else "", [x.strip() for x in r.group(2).split(",")]))
    out.append(f'-- CreateTable\nCREATE TABLE {q(mname)} (\n  ' + ",\n  ".join(cols + cons) + "\n);\n")
    for kind, fs in idx:
        n = f'{mname}_{"_".join(fs)}_{"key" if kind else "idx"}'
        out.append(f'CREATE {kind+" " if kind else ""}INDEX {q(n)} ON {q(mname)}({", ".join(q(x) for x in fs)});')
    out.append("")

# implicit many-to-many tables (Prisma naming: _AToB, columns A and B, A = alphabetically first model)
seen = set()
for mname, m in models.items():
    for f in m["fields"]:
        if f["type"] in models and f["list"]:
            other = models[f["type"]]
            back = [x for x in other["fields"] if x["type"] == mname and x["list"] and x is not f]
            if back and "fields:" not in f["attrs"]:
                a, b = sorted([mname, f["type"]])
                if (a, b) in seen: continue
                seen.add((a, b))
                out.append(f'-- CreateTable\nCREATE TABLE {q("_"+a+"To"+b)} (\n  "A" TEXT NOT NULL,\n  "B" TEXT NOT NULL,\n  CONSTRAINT {q("_"+a+"To"+b+"_A_fkey")} FOREIGN KEY ("A") REFERENCES {q(a)} ("id") ON DELETE CASCADE ON UPDATE CASCADE,\n  CONSTRAINT {q("_"+a+"To"+b+"_B_fkey")} FOREIGN KEY ("B") REFERENCES {q(b)} ("id") ON DELETE CASCADE ON UPDATE CASCADE\n);')
                out.append(f'CREATE UNIQUE INDEX {q("_"+a+"To"+b+"_AB_unique")} ON {q("_"+a+"To"+b)}("A", "B");')
                out.append(f'CREATE INDEX {q("_"+a+"To"+b+"_B_index")} ON {q("_"+a+"To"+b)}("B");\n')
print("\n".join(out))
