import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
for(const [cmd,args] of [[process.env.PYTHON||'python',['tools/optimize-media.py']],[process.execPath,['tools/test-editor.mjs']],[process.execPath,['tools/stage.mjs']]]){
 const r=spawnSync(cmd,args,{stdio:'inherit'});if(r.error||r.status!==0)process.exit(r.status||1)
}
