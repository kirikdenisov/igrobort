import openpyxl, pathlib, json, subprocess, re, unicodedata, collections, sys
root=pathlib.Path(__file__).resolve().parents[1]
if len(sys.argv)!=3: raise SystemExit('Usage: python tools/import-catalogs-once.py V1.xlsx V2.xlsx')
if (root/'review-data.js').exists(): raise SystemExit('Catalog already imported; this migration is one-time.')
data=json.loads(subprocess.check_output(['node','-e',"const fs=require('fs');console.log(JSON.stringify(Function(fs.readFileSync('data.js','utf8')+';return {places,rounds,catalogMeta}')()))"],cwd=root))
def norm(s):
 return ''.join(c for c in unicodedata.normalize('NFKD',str(s or '').casefold()) if c.isalnum())
def safe(v):return str(v or '').strip()
def url(cell):return cell.hyperlink.target if cell.hyperlink and (cell.hyperlink.target or '').startswith('https://') else (safe(cell.value) if safe(cell.value).startswith('https://') else '')
def source_fields(headers,cells):
 return [{'label':safe(h),'value':safe(c.value),'url':url(c)} for h,c in zip(headers,cells) if h and (c.value is not None or url(c))]
countries={'Соединенные Штаты':'США','Соединённые Штаты':'США','United States':'США','United Kingdom':'Великобритания','Russian Federation':'Россия'}
# Preserve existing names/IDs; case/punctuation-only game aliases.
game_names={norm(p['game']):p['game'] for p in data['places']}
game_names.update({norm('Metro 2033 Redux'):'Метро 2033 Redux',norm('Fallout: New Vegas'):'Fallout New Vegas',norm('Call of Duty: WWII'):'Call of Duty WWII'})
for p in data['places']:
 if p['country'] in countries:p['country']=countries[p['country']]
for m in data['catalogMeta']['city']:
 if '|' in m['key']:
  c,k=m['key'].rsplit('|',1);m['key']=c+'|'+countries.get(k,k)
existing=data['places'][:]
def key(game,real,country,mod=''):return norm(game),norm(real),norm(country),norm(mod)
seen={key(p['game'],p['realName'],p['country']):p['id'] for p in existing}
# Compare exact title/name for existing locations, only within the same game and country.
old_titles={(norm(p['game']),norm(p['title']),norm(p['country'])):p['id'] for p in existing}
review=[]
def add(p,record,mod=''):
 k=key(p['game'],p['realName'],p['country'],mod)
 d=seen.get(k) or (old_titles.get((norm(p['game']),norm(p['title']),norm(p['country']))) if not mod else None)
 if d:
  record['duplicateOf']=d
 else:
  seen[k]=p['id']
  if isinstance(p.get('lat'),(int,float)) and isinstance(p.get('lng'),(int,float)) and abs(p['lat'])<=85 and abs(p['lng'])<=180:
   data['places'].append(p)
 record['place']=p
 review.append(record)
w=openpyxl.load_workbook(sys.argv[1],data_only=True)
s=w['Каталог']
headers=[c.value for c in s[1]]
for cells in list(s.rows)[1:]:
 r=[x.value for x in cells]
 if not r[25]:continue
 game=game_names.get(norm(r[1]),safe(r[1]))
 country=countries.get(r[5],safe(r[5]))
 p=dict(id=r[25],title=safe(r[2]),game=game,city=safe(r[4]) or country,country=country,realName=safe(r[3]),lat=r[11],lng=r[12],type=safe(r[13]),genre=safe(r[14]),shape='point',approx=True,pic='pending-photo',gallery='',realPic='',photoMode='Отдельно',desc=safe(r[18]),findInGame=safe(r[17]),lookFor=safe(r[16]),url=url(cells[27]) or url(cells[20]),infoSource=url(cells[32]),draft=True,originalShape=safe(r[8]),reviewHint=safe(r[9])+' · '+safe(r[10]),priority=safe(r[6]))
 rec=dict(id=p['id'],catalog='V1',genre=safe(r[0]),fields=source_fields(headers,cells))
 add(p,rec)
w.close()
w=openpyxl.load_workbook(sys.argv[2],data_only=True);s=w['Каталог V2'];headers=[c.value for c in s[6]]
for cells in list(s.rows)[6:]:
 r=[x.value for x in cells]
 if not isinstance(r[1],str) or not r[1].startswith('ig-v2-'):continue
 game=game_names.get(norm(r[3]),safe(r[3]));mod=safe(r[4]);mod='' if mod in ['—','-'] else mod
 country=countries.get(r[8],safe(r[8]));genre=safe(r[2])
 typ='Мод' if mod else ('Прототип' if 'прототип' in safe(r[10]).lower() else 'Игра')
 genre2='Симуляторы' if any(t in genre.lower() for t in ['симуля','транспорт','авиа','железнодор']) else 'Гонки' if 'гонк' in genre.lower() else 'Шутеры' if 'шутер' in genre.lower() else 'Экшн' if 'экшн' in genre.lower() else 'RPG' if 'rpg' in genre.lower() else 'Другое'
 p=dict(id=r[1],title=safe(r[16]) if r[16] and 'Уточнить' not in r[16] else safe(r[6]),game=game,city=safe(r[7]) or country,country=country,realName=safe(r[6]),lat=r[26],lng=r[27],type=typ,genre=genre2,shape='point',approx=True,pic='pending-photo',gallery='',realPic='',photoMode='Отдельно',desc=safe(r[14]),findInGame=safe(r[17]),lookFor=safe(r[15]),url=url(cells[19]),draft=True,originalShape=safe(r[9]),reviewHint=safe(r[10])+' · '+safe(r[13]),priority=safe(r[11]),modName=mod)
 add(p,dict(id=p['id'],catalog='V2',genre=genre,fields=source_fields(headers,cells)),mod)
# Reuse coordinates only when names AND country match uniquely, and source is a point.
# V2 remains without location unless exact matching real place and point, no centroid guessing.
coordindex=collections.defaultdict(set)
for p in data['places']:
 if p.get('originalShape','Точка')=='Точка' and p['shape']=='point':
  coordindex[(norm(p['realName']),norm(p['country']))].add((p['lat'],p['lng']))
for r in review:
 p=r['place']
 if r['catalog']=='V2' and not r.get('duplicateOf') and p['lat'] is None and p['originalShape']=='Точка':
  pts=coordindex[(norm(p['realName']),norm(p['country']))]
  if len(pts)==1:
   p['lat'],p['lng']=next(iter(pts));p['reviewHint']+=' · Координаты совпадающего названия из V1; сверить'
   data['places'].append(p)
# Compact runtime data: rich raw source fields are loaded only by review page/editor.
def js(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('\u2028','\\u2028').replace('\u2029','\\u2029')
(root/'data.js').write_text(''.join(f'const {k} = {js(v)};\n' for k,v in data.items()),encoding='utf8')
(root/'review-data.js').write_text('const reviewRecords = '+js(review)+';\n',encoding='utf8')
print(dict(imported=len(review),mapped=len(data['places'])-len(existing),duplicates=sum('duplicateOf'in r for r in review),pending=sum(r['place']['lat'] is None and 'duplicateOf' not in r for r in review),v2mapped=sum(r['catalog']=='V2' and r['place']['lat'] is not None and 'duplicateOf' not in r for r in review),games=len(set(p['game'] for p in data['places']))))
for r in review:
 if r.get('duplicateOf'):print(r['id'],r['place']['game'],r['place']['realName'],r['duplicateOf'])
