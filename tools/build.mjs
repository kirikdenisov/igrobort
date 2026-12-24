import {copyFileSync,unlinkSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
for(const [cmd,...args] of [[process.env.PYTHON||'python',['tools/optimize-media.py']],[process.execPath,['tools/test-editor.mjs']],[process.execPath,['build-pages.mjs']],[process.execPath,['check-site.mjs']],[process.execPath,['tools/stage.mjs']]]){
 const r=spawnSync(cmd,args[0],{stdio:'inherit'});if(r.error||r.status!==0)process.exit(r.status||1)
}

// Recheck the exact deployment tree, not merely the working directory.
copyFileSync('check-site.mjs','dist/check-site.mjs')
try { const r=spawnSync(process.execPath,['dist/check-site.mjs'],{stdio:'inherit'});if(r.status!==0)process.exitCode=1 }
finally {unlinkSync('dist/check-site.mjs')}
