import {readdirSync,readFileSync,unlinkSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
// Only old generated files: never delete index, Editor, assets or authored JS.
let n=0
for(const f of readdirSync('.')){
 const generated=/^(?:place|game|city)-[a-z0-9_-]+\.html$/.test(f)||/^(?:place|game|city|games|cities|passport)\.html$/.test(f)
 if(generated&&/<body class="reader" data-(?:place|kind)="/.test(readFileSync(f,'utf8'))){unlinkSync(f);n++}
}
for(const f of ['pages.js','sitemap.xml','build-report.json']){
 if(readdirSync('.').includes(f)){unlinkSync(f);n++}
}
console.log('Removed old generated files:',n)
