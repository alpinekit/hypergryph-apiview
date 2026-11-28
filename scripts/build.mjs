import {cp,mkdir,rm,writeFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url);const p=n=>new URL(n,root);await rm(p('dist/'),{recursive:true,force:true});await mkdir(p('dist/'),{recursive:true});await cp(p('src/'),p('dist/'),{recursive:true});await writeFile(p('dist/.nojekyll'),'');console.log('Built dist/ — relative URLs support GitHub project Pages.');
