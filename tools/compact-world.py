"""One-time simplification of Natural Earth data; retain all topology and labels."""
from pathlib import Path
import json
p=Path(__file__).resolve().parents[1]/'world.js'
s=p.read_text(); data=json.loads(s.split('=',1)[1].strip().rstrip(';'))
def compact(v):
 if isinstance(v,list):return [compact(x) for x in v]
 if isinstance(v,float):return round(v,4)
 return v
for group in data[:3]:
 for g in group:g['coordinates']=compact(g['coordinates'])
p.write_text('const [land,lakes,rivers,labels]='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
print(f'World: {len(s.encode()):,} -> {p.stat().st_size:,} bytes')
