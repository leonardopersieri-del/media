#!/usr/bin/env python3
"""Rigenera i dati territoriali della Provincia di Viterbo (60 Comuni).

Fonti (open data, pacchetti npm open source):
  - italian-cap-comuni-province@1.2.0 (MIT): codici ISTAT, nomi, CAP, coordinate del centro, superficie
  - confini-istat@1.0.1: confini comunali ISTAT generalizzati (CC BY 3.0)

Uso:
  mkdir -p /tmp/tc-data && cd /tmp/tc-data
  npm pack italian-cap-comuni-province@1.2.0 confini-istat@1.0.1
  mkdir italian-cap-comuni-province-1.2.0 confini-istat-1.0.1
  tar xzf italian-cap-comuni-province-1.2.0.tgz -C italian-cap-comuni-province-1.2.0
  tar xzf confini-istat-1.0.1.tgz -C confini-istat-1.0.1
  cd <repo> && python3 scripts/generate-territorial-data.py /tmp/tc-data/

Output: src/data/comuni.generated.ts e public/data/confini-comuni-vt.geojson
"""
import json
import re
import sys
import unicodedata

P = sys.argv[1] if len(sys.argv) > 1 else './'
d = json.load(open(P + 'italian-cap-comuni-province-1.2.0/package/dist/gi_comuni_cap.json'))
rows = {}
for r in d['rows']:
    if r[5] == 'VT':
        if r[0] in rows:
            rows[r[0]]['cap'].append(r[4])
        else:
            rows[r[0]] = dict(istat=r[0], nome=r[2], cap=[r[4]], lat=float(r[14]), lng=float(r[15]), kmq=float(r[16]), capoluogo=r[12] == 'SI')


def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


out = []
for c in sorted(rows.values(), key=lambda x: x['nome']):
    c['slug'] = slug(c['nome'])
    c['cap'] = sorted(set(c['cap']))
    out.append(c)
assert len(out) == 60, f'attesi 60 Comuni, trovati {len(out)}'

ts = (
    "// Dataset generato da scripts/generate-territorial-data.py — fonte: elenco comuni ISTAT (codici, CAP, coordinate del centro, superficie)\n"
    "// tramite il pacchetto open source 'italian-cap-comuni-province' (MIT). NON modificare a mano.\n"
    "import type { Comune } from '@/types';\n\nexport const COMUNI: Comune[] = "
    + json.dumps(
        [{'istat': c['istat'], 'slug': c['slug'], 'nome': c['nome'], 'cap': c['cap'], 'lat': c['lat'], 'lng': c['lng'], 'superficieKmq': c['kmq'], 'capoluogo': c['capoluogo']} for c in out],
        ensure_ascii=False,
        indent=1,
    )
    + ";\n"
)
open('src/data/comuni.generated.ts', 'w').write(ts)

g = json.load(open(P + 'confini-istat-1.0.1/package/geojson/12/56/municipalities.json'))


def rnd(x):
    if isinstance(x, list):
        if x and isinstance(x[0], (int, float)):
            return [round(x[0], 4), round(x[1], 4)]
        return [rnd(i) for i in x]
    return x


feats = [
    {'type': 'Feature', 'properties': {'istat': '%06d' % f['properties']['id'], 'nome': f['properties']['name']}, 'geometry': {'type': f['geometry']['type'], 'coordinates': rnd(f['geometry']['coordinates'])}}
    for f in g['features']
]
json.dump(
    {'type': 'FeatureCollection', 'attribution': 'ISTAT – Confini amministrativi (versione generalizzata), CC BY 3.0', 'features': feats},
    open('public/data/confini-comuni-vt.geojson', 'w'),
    separators=(',', ':'),
)
print(f'{len(out)} Comuni, {len(feats)} confini')
