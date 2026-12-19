import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const here=new URL('.',import.meta.url);
const {outputFiles}=await build({entryPoints:[fileURLToPath(new URL('lab.ts',here))],write:false,bundle:true,format:'iife',platform:'browser',minify:true});
const shell=await readFile(new URL('index.html',here),'utf8');
const script=outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
if(!shell.includes('<script src="engine.js"></script>'))throw Error('Missing insertion point');
await writeFile(process.argv[2]??'/tmp/WeirdChess-Phong-Thu-Lo-Sau.html',shell.replace('<script src="engine.js"></script>',()=>'<script>'+script+'</script>'));
