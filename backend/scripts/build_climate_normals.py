"""Build regional climate normals from NASA POWER climatology grids."""
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlencode
from urllib.request import urlopen
from pathlib import Path
import calendar
import json

MONTHS = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split()

def fetch(job):
    start, end, param, south, west = job
    q = urlencode({'latitude-min': south, 'latitude-max': south+8,
                   'longitude-min': west, 'longitude-max': west+8,
                   'parameters': param, 'community': 'AG', 'start': start,
                   'end': end, 'format': 'JSON'})
    with urlopen('https://power.larc.nasa.gov/api/temporal/climatology/regional?'+q, timeout=90) as r:
        features = json.load(r)['features']
    return (start, param, [(f['geometry']['coordinates'][:2], f['properties']['parameter'][param]) for f in features])

def classify(temp, rain):
    # Simplified Köppen major groups, using northern hemisphere seasons.
    annual = sum(rain)
    summer = sum(rain[3:9])
    winter = annual-summer
    threshold = 20*sum(temp)/12 + (280 if summer >= .7*annual else 0 if winter >= .7*annual else 140)
    if annual < threshold:
        return 'BW' if annual < threshold/2 else 'BS'
    if min(temp) >= 18:
        return 'A'
    if max(temp) < 10:
        return 'E'
    return 'C' if min(temp) > 0 else 'D'

def main():
    jobs = [(a,b,p,s,w) for a,b in [('1981','2010'),('1991','2020')]
            for p in ['T2M','PRECTOTCORR'] for s in [6,14,22,30] for w in [68,76,84,92]]
    grids = {}
    with ThreadPoolExecutor(max_workers=4) as pool:
        for start,param,features in pool.map(fetch,jobs):
            for (lon,lat),values in features:
                if any(not isinstance(values.get(m),(int,float)) or values[m] <= -999 for m in MONTHS):
                    continue
                grids.setdefault((lon,lat),{}).setdefault(start,{})[param] = [values[m] for m in MONTHS]
    cells = []
    for (lon,lat), periods in grids.items():
        row = {'lon':lon,'lat':lat}
        for start, data in periods.items():
            if len(data) != 2: continue
            t = data['T2M']
            r = [v*calendar.monthrange(2001,i+1)[1] for i,v in enumerate(data['PRECTOTCORR'])]
            row[start] = {'zone':classify(t,r),'temp':round(sum(t)/12,1),'rain':round(sum(r))}
        if '1981' in row and '1991' in row: cells.append(row)
    out = Path(__file__).resolve().parents[2]/'frontend/src/assets/climate_normals.json'
    out.write_text(json.dumps(cells,separators=(',',':')),encoding='utf-8')
    print('Saved',len(cells),'cells',out)

if __name__ == '__main__': main()
