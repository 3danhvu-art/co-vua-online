const esbuild=require('esbuild'),p=require('node:path'),fs=require('node:fs');
for(const ref of ['6079986','7033b55']){
const base=p.resolve(process.env['SRC_'+ref]||ref);fs.mkdirSync('out/'+ref,{recursive:true});
esbuild.buildSync({stdin:{resolveDir:base,contents:"import React from 'react';import {createRoot} from 'react-dom/client';import App from './web/src/weird/WeirdLocal';createRoot(document.querySelector('#root')).render(<App />);",loader:'tsx'},absWorkingDir:process.cwd(),outfile:p.resolve('out',ref,'app.js'),loader:{'.css':'empty','.webp':'file','.png':'file'},platform:'browser',format:'esm',bundle:true,jsx:'automatic',alias:{shared:p.join(base,'shared/src/index.ts')},nodePaths:[p.resolve('node_modules')],define:{"process.env.NODE_ENV":'"production"',"import.meta.env":"{}"},logLevel:'error'});
fs.writeFileSync('out/'+ref+'/index.html','<!doctype html><html lang="vi"><meta charset="utf-8"><main id="root"></main><script type="module" src="./app.js"></script></html>');
}
