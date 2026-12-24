import {cpSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync, readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const dist='dist';rmSync(dist,{recursive:true,force:true});mkdirSync(dist)
for(const name of readdirSync('.')){
 if(/\.(html|js|css|xml|txt|ttf|woff2?|svg|ico)$/i.test(name)&&!['START.txt'].includes(name))cpSync(name,join(dist,name))
}
for(const kind of ['full','thumb'])cpSync('assets/media/'+kind,dist+'/assets/media/'+kind,{recursive:true})
writeFileSync(dist+'/.nojekyll','')
const walk=p=>readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(p,e.name)):[join(p,e.name)])
const files=walk(dist),size=files.reduce((n,f)=>n+statSync(f).size,0)
const {places,rounds}=Function(readFileSync('data.js','utf8')+';return {places,rounds}')()
const report={version:'0.4.2.1',locations:places.length,quizzes:rounds.length,pages:files.filter(f=>f.endsWith('.html')).length,files:files.length,bytes:size,images:files.filter(f=>f.endsWith('.webp')).length,worldBytes:statSync('world.js').size}
writeFileSync('build-report.json',JSON.stringify(report,null,2)+'\n');console.log(report)
