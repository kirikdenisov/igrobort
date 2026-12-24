"""Pack geographic coordinates into delta-varints. No point removal."""
from pathlib import Path
import base64,json
p=Path(__file__).resolve().parents[1]/'world.js'
s=p.read_text()
if not s.startswith('const [land,lakes,rivers,labels]=['):raise SystemExit('Already packed or unknown input')
data=json.loads(s.split('=',1)[1].strip().rstrip(';'))
buf=bytearray()
def integer(n):
 n=2*n if n>=0 else -2*n-1
 while n>=128:buf.append((n&127)|128);n>>=7
 buf.append(n)
def coords(v,depth):
 integer(len(v))
 if depth==1:
  a=b=0
  for x,y in v:
   x,y=round(x*10000),round(y*10000)
   integer(x-a);integer(y-b);a,b=x,y
 else:
  for x in v:coords(x,depth-1)
groups=[]
types={'Polygon':2,'MultiPolygon':3,'MultiLineString':2}
for group in data[:3]:
 groups.append([g['type'] for g in group])
 for g in group:coords(g['coordinates'],types[g['type']])
packed=base64.b64encode(buf).decode()
js="""/* Natural Earth coordinates, 4 decimal degrees; delta-varint encoded. */
const [land,lakes,rivers,labels]=(()=>{
 const raw=atob(PACKED),types=TYPES,labels=LABELS;let i=0;
 function integer(){let n=0,s=0,b;do{b=raw.charCodeAt(i++);n+=(b&127)*2**s;s+=7}while(b&128);return n%2?-(n+1)/2:n/2}
 function coords(depth){const n=integer(),a=new Array(n);if(depth===1){let x=0,y=0;for(let j=0;j<n;j++){x+=integer();y+=integer();a[j]=[x/10000,y/10000]}}else{for(let j=0;j<n;j++)a[j]=coords(depth-1)}return a}
 const groups=types.map(group=>group.map(type=>({type,coordinates:coords(type==='MultiPolygon'?3:2)})));
 if(i!==raw.length)throw Error('World data length mismatch');
 return [...groups,labels]
})();
""".replace('PACKED',json.dumps(packed)).replace('TYPES',json.dumps(groups,separators=(',',':'))).replace('LABELS',json.dumps(data[3],ensure_ascii=False,separators=(',',':')))
p.write_text(js);print(f'Packed: {len(s.encode()):,} -> {len(js.encode()):,} bytes')
