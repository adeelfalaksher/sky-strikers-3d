import importlib.util
import json
from pathlib import Path
import zstandard
spec=importlib.util.spec_from_file_location('extract',Path(__file__).parents[1]/'scripts/extract_grid_comeback_odds.py')
mod=importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
def test_synthetic_stream(tmp_path):
    def row(typ,win=False):
        a={'name':'Cloud9','id':'a','side':'attacker','players':[{'alive':i<2} for i in range(5)],'won':win}
        b={'name':'synthetic opponent','id':'b','players':[{'alive':i<3} for i in range(5)],'won':not win}
        return {'events':[{'type':typ,'includesFullState':True,'seriesState':{'games':[{'id':'g','segments':[{'id':'r','teams':[a,b],'finished':typ=='game-ended-round'}]}]}}]}
    data='\n'.join(json.dumps(r) for r in [row('player-completed-plantBomb'),row('game-ended-round',True)])
    path=tmp_path/'synthetic.jsonl.zst'
    path.write_bytes(zstandard.ZstdCompressor().compress(data.encode()))
    assert mod.scan(path,{'g':'a'})==(1,1,1)
def test_aggregation():
    d=mod.aggregate([(959,318,45)],28)
    assert d['sampleSize']==318 and d['recoveries']==45
    assert abs(d['recoveryRate']-45/318)<.000001
    assert len(d['weights'])==3 and abs(sum(d['weights'])-4)<1e-6
def test_bundled_aggregate_only():
    root=Path(__file__).parents[1]
    d=json.loads((root/'src/data/comeback_modifiers.json').read_text())
    assert set(d)=={'schema','source','seriesRead','eligibleRounds','sampleSize','recoveries','recoveryRate','weights'}
    assert all(not list(root.glob(p)) for p in ['*.zst','*.jsonl','meta/*.csv','stl-hackathon-2026-grid-starter'])
