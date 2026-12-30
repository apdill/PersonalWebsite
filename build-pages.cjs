// Run node build-pages.cjs after changing projects.js to refresh the static reading pages.
const fs=require('node:fs'),path=require('node:path');
const {records,tips}=require('./projects.js');
const all={...records,...Object.fromEntries(tips.map(t=>[t.id,t]))};
const dir=path.join(__dirname,'research');
fs.mkdirSync(dir,{recursive:true});
const escape=s=>String(s||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const site='https://apdill.com/';
const list=ids=>'<ul>'+ids.map(id=>'<li><a href="'+id+'.html">'+escape(all[id].title)+'</a></li>').join('')+'</ul>';
function page(id,title,summary,html){
 const url=site+'research/'+id+'.html';
 const name=escape(title)+' · Aiden Dillon';
 const desc=escape(summary);
 fs.writeFileSync(path.join(dir,id+'.html'),`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name}</title><meta name="description" content="${desc}">
<link rel="canonical" href="${url}"><link rel="icon" href="../fork.svg">
<meta property="og:title" content="${name}"><meta property="og:description" content="${desc}">
<meta property="og:type" content="article"><meta property="og:url" content="${url}">
<meta property="og:image" content="${site}artifacts/research-tree.png">
<meta name="twitter:card" content="summary_large_image">
<style>body{font:18px/1.6 system-ui;margin:0 auto;max-width:680px;background:#ffeadb;color:#211c19;padding:6vw 6vw 10vw}a{color:#933616;text-underline-offset:4px}header{display:flex;justify-content:space-between;font-size:16px;padding-bottom:1em;border-bottom:1px solid #b18c76}h1{font:normal clamp(38px,6vw,62px)/1.05 Georgia;letter-spacing:-.04em}h2{font:normal 30px Georgia}.lead{font-size:23px}figure{margin:28px 0}img{width:100%}figcaption,small{font-size:15px;color:#655246}li{margin-block:9px}</style></head>
<body><header><a href="../index.html">Aiden Dillon</a><a href="index.html">Research index</a></header><main><h1>${escape(title)}</h1>${html}</main></body></html>\n`);
}
for(const [id,r] of Object.entries(all)){
 const images=r.artifact?.images||(r.artifact?.file?[r.artifact]:[]);
 const desc=r.deck||r.body||images[0]?.caption||r.title;
 const children=Object.keys(all).filter(k=>(all[k].parent||all[k].upstream)===id);
 const links=[r.link,...(r.extraLinks||[])].filter(Boolean);
 const parent=r.parent||r.upstream;
 page(id,r.title,desc,`
 ${parent?'<a href="'+parent+'.html">← '+escape(all[parent].title)+'</a>':'<small>'+escape(r.kind)+'</small>'}
 <p class="lead">${escape(r.deck)}</p><p>${escape(r.body)}</p>
 <p><a href="../index.html#${id}">Open in the interactive tree ↗</a></p>
 ${images.map(img=>`<figure><img loading="lazy" src="../artifacts/${escape(img.file)}" alt="${escape(img.alt)}"><figcaption>${escape(img.caption)}</figcaption></figure>`).join('')}
 ${r.artifact?.paperCredit?'<p><a href="https://doi.org/10.3390/bioengineering11080823">Dillon et al. (2024)</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>':''}
 ${r.method?'<h2>Method</h2><p>'+escape(r.method)+'</p>':''}
 ${links.map(([label,href])=>'<p><a href="'+(href.startsWith('artifacts/')?'../':'')+escape(href)+'">'+escape(label)+'</a></p>').join('')}
 ${children.length?'<h2>Explore</h2>'+list(children):''}`);
}
page('index','Research index','Fractals, neurons, and machine vision.',list(Object.keys(all)));
fs.writeFileSync(path.join(__dirname,'sitemap.xml'),'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[site,...['index',...Object.keys(all)].map(id=>site+'research/'+id+'.html')].map(url=>'<url><loc>'+url+'</loc></url>').join('')+'</urlset>');
