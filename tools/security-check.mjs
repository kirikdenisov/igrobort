import {readdirSync,readFileSync} from 'node:fs'
// Scan current source only. Never print a matched secret.
const rules=[/\bgh[pousr]_[A-Za-z0-9]{30,}\b/,/\bgithub_pat_[A-Za-z0-9_]{40,}\b/,/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,/\bAKIA[A-Z0-9]{16}\b/]
let failed=false
for(const f of readdirSync('.').filter(f=>/\.(js|html|json|mjs)$/.test(f))){
 const text=readFileSync(f,'utf8')
 if(rules.some(r=>r.test(text))){console.error('Possible secret in '+f+' (value hidden)');failed=true}
}
if(failed)process.exitCode=1;else console.log('Source secret-pattern scan — OK (not a history audit)')
