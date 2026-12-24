import {copyFileSync,readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {Script} from 'node:vm'
import assert from 'node:assert/strict'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=path=>readFileSync(path,'utf8')
for(const file of ['engine.mjs','app.mjs'])execFileSync(process.execPath,['--check',file])
execFileSync(process.execPath,['--test','test.mjs','verify-types.mjs'],{stdio:'inherit'})

// Two local modules, one named import. No third-party runtime or build packages.
const engine=read('engine.mjs')
let app=read('app.mjs')
if(existsSync('gallery.json'))app=app.replace('/*GALLERY*/[]',JSON.stringify(JSON.parse(read('gallery.json'))))
const inner=engine.replace(/^export /gm,'')+'\n;return {'+[...engine.matchAll(/^export (?:const|function|class) (\w+)/gm)].map(m=>m[1]).join(',')+'}'
const imports=app.match(/import\s*({[^}]+})\s*from\s*['"][^'"]+['"];?/)
const bundle='(function(){\n"use strict";\nconst '+imports[1]+' = (()=>{\n'+inner+'\n})();\n'+app.replace(imports[0],'').replace(/^export /gm,'')+'\n;mount(document.getElementById("app"));\n})();'
new Script(bundle)
const html=read('shell.html').replace('/*STYLES*/',()=>read('common.css')+'\n'+read('style.css')).replace('/*BUNDLE*/',()=>bundle.replace(/<\/script/gi,'<\\/script'))
assert.ok(html.includes('id="app"') && html.includes('mount(document') && !html.includes('/*GALLERY*/'))
assert.ok(!html.includes('\uFFFD'))
mkdirSync('dist',{recursive:true})
writeFileSync('dist/index.html',html)
console.log('Production build ready in dist/index.html')

// Keep Pages limited to the browser build and the named public media.
const version = read('VERSION').trim()
assert.match(version, /^\d+\.\d+\.\d+$/)
assert.ok(read('RELEASE.md').includes('v' + version))
assert.ok(html.includes('rel="canonical"') && html.includes('watch.html'))
mkdirSync('dist/media', {recursive:true})
for (const path of ['watch.html','sitemap.xml','media/demo.mp4','media/demo.vtt',
                    'media/poster.jpg','media/cover.jpg','media/preview.webp']) {
  copyFileSync(path, 'dist/' + path)
}
