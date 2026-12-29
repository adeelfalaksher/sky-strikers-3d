"""Compute Cloud9 outnumbered post-plant round recoveries. No raw data output.
This is a round-recovery proxy, not a measured modifier effect or match comeback rate.
"""
import argparse
import csv
import io
import json
import os
from pathlib import Path
import zstandard

C9 = {'Cloud9', 'Cloud9 GC', 'Cloud9 Kia'}

def table(path):
    with path.open(encoding='utf-8', newline='') as file:
        return list(csv.DictReader(file))

def alive(team):
    players = team.get('players', [])
    if len(players) != 5 or any(type(p.get('alive')) is not bool for p in players):
        return None
    return sum(p['alive'] for p in players)

def scan(path, valid):
    plants, ends, invalid = {}, {}, set()
    events = {'player-completed-plantBomb','game-ended-round','player-!completed-plantBomb','series-!started-game'}
    with path.open('rb') as compressed:
        with io.TextIOWrapper(zstandard.ZstdDecompressor().stream_reader(compressed), encoding='utf-8') as reader:
            for line in reader:
                if not any('"'+typ+'"' in line for typ in events):
                    continue
                for event in json.loads(line).get('events', []):
                    typ = event.get('type')
                    if typ not in events or not event.get('includesFullState'):
                        continue
                    games = (event.get('seriesState') or {}).get('games') or []
                    if not games: continue
                    game = games[-1]
                    gid = str(game.get('id'))
                    if gid not in valid: continue
                    rounds = game.get('segments') or []
                    if not rounds: continue
                    rnd = rounds[-1]
                    key = gid, str(rnd.get('id'))
                    teams = rnd.get('teams') or []
                    if len(teams) != 2: continue
                    mine = [x for x in teams if x.get('name') in C9 and str(x.get('id')) == valid[gid]]
                    if len(mine) != 1: continue
                    a = mine[0]
                    b = next(t for t in teams if t is not a)
                    if typ.startswith('player-!') or typ.startswith('series-!'):
                        invalid.add(key)
                    elif typ == 'player-completed-plantBomb':
                        m,n = alive(a),alive(b)
                        if m is None or n is None or not (1 <= m <= 5 and 1 <= n <= 5): continue
                        if a.get('side') not in ('attacker','defender'): continue
                        if key in plants: invalid.add(key)
                        plants[key] = (m,n)
                    elif typ == 'game-ended-round':
                        if rnd.get('finished') is True and sum(t.get('won') is True for t in teams)==1:
                            ends[key] = a.get('won') is True
    eligible = [(m,n,ends[k]) for k,(m,n) in plants.items() if k in ends and k not in invalid]
    return len(eligible), sum(m<n for m,n,_ in eligible), sum(m<n and w for m,n,w in eligible)

def aggregate(samples, series):
    total, behind, recovered = (sum(row[i] for row in samples) for i in range(3))
    if behind < 20: raise ValueError('At least 20 eligible outnumbered rounds required')
    rate = recovered / behind
    return {'schema':1,'source':'GRID Cloud9 post-plant outnumbered round recovery proxy',
            'seriesRead':series,'eligibleRounds':total,'sampleSize':behind,'recoveries':recovered,
            'recoveryRate':round(rate,6),'weights':[round(2-rate,6),1,round(1+rate,6)]}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--data-dir',default=os.environ.get('STL_DATA_DIR'),type=Path)
    p.add_argument('--out',type=Path,default=Path('src/data/comeback_modifiers.json'))
    a=p.parse_args()
    if not a.data_dir: p.error('Set STL_DATA_DIR to the authorized local data library.')
    root=a.data_dir.resolve()
    valid={}
    for g in table(root/'meta/games.csv'):
        if g['title']!='val' or g['finished'].lower()!='true' or g['session_valid'].lower()!='true': continue
        ids=[g[f'team{i}_id'] for i in (1,2) if g[f'team{i}_name'] in C9]
        if len(ids)==1: valid[g['game_id']]=str(ids[0])
    files=[root/r['file'] for r in table(root/'val/series.csv') if 'Cloud9' in r['teams']]
    if not files or any(not f.exists() for f in files): raise SystemExit('Complete licensed candidate series required')
    samples=[]
    for i,file in enumerate(files,1):
        samples.append(scan(file,valid))
        print(f'Processed {i}/{len(files)} feeds',flush=True)
    result=aggregate(samples,len(files))
    a.out.parent.mkdir(parents=True,exist_ok=True)
    a.out.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(result),flush=True)

if __name__=='__main__': main()
