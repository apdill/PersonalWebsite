'use strict';
const Studio=(()=>{
 const $=q=>document.querySelector(q);
 const content=$('#detail-content'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let peekTimer,copyTimer,cleanup;
 const previews={retinal:'retinal-published-sem.webp','published-paper':'retinal-fluorescence.webp',fracstack:'fracstack-koch.png',nnis:'nnis-gan-comparison.png','area-plasticity':'growing-network.png'};
 function hidePeek(){clearTimeout(peekTimer);$('.peek')?.remove()}
 function peek(button,data){
   hidePeek();
   if(innerWidth<900||reduce.matches||data.root)return;
   const src=previews[button.dataset.note]||data.artifact?.images?.[0]?.file||data.artifact?.file;
   if(!src&&!data.videoPreview&&!data.showcase&&!data.samples)return;
   peekTimer=setTimeout(()=>{
     if($('#detail').open||!button.matches(':hover'))return;
     const im=new Image();im.className='peek';im.alt='';im.referrerPolicy='no-referrer';
     im.src=src?'artifacts/'+src:data.samples?'artifacts/fluency-preview.png':data.videoPreview||data.showcase.src;
     im.onload=()=>{
       if(!button.matches(':hover')||$('#detail').open)return;
       // Prefer space above the title, then try either side. Skip the image
       // when there is no clear space among the dots and revealed labels.
       const b=button.querySelector('.node-label').getBoundingClientRect();
       const map=$('#map').getBoundingClientRect();
       const avoid=[...document.querySelectorAll('.node-dot,.tree-node:not(.peripheral) .node-label,.peripheral:is(.revealed,.zoom-label,:focus-visible) .node-label')].map(n=>n.getBoundingClientRect());
       const cx=(b.left+b.right)/2-79,cy=(b.top+b.bottom)/2-56;
       for(const [left,top] of [[cx,b.top-128],[b.right+18,cy],[b.left-176,cy],[cx,b.bottom+16],[b.right+18,b.top-128],[b.left-176,b.top-128]]){
         const x=Math.max(8,Math.min(innerWidth-166,left));
         if(top<Math.max(8,map.top)||top+112>Math.min(innerHeight-8,map.bottom))continue;
         if(avoid.some(r=>r.right>x-8&&r.left<x+166&&r.bottom>top-8&&r.top<top+120))continue;
         im.style.left=x+'px';im.style.top=top+'px';
         $('.peek')?.remove();document.body.append(im);
         break;
       }
     };
   },670);
 }
 // A small shared drift carries the trunk. Each branch flexes at its own
 // attachment, so its children ride along before adding their own motion.
 let motions=[],enabled=!reduce.matches;
 function moveTree({canopy,base,limbs},compact){
   motions.forEach(a=>a.cancel());
   const reach=compact?14:7.5;
   const rise=compact?7:3;
   const cycle=Array.from({length:81},(_,i)=>{
     const t=2*Math.PI*i/80;
     const wind=.93*Math.sin(t)+.14*Math.sin(2*t)+.07*Math.sin(3*t);
     const breath=Math.sin(2*t);
     return {t,dx:reach*wind,dy:-rise*breath,opacity:.93+.07*breath};
   });
   const timing={duration:9600,iterations:Infinity};
   canopy.style.transformOrigin='50% '+base+'px';
   motions=[canopy.animate(cycle.map(({dx,dy,opacity})=>({
     transform:'skewX('+Math.atan(-dx/(base-dy))+'rad) scaleY('+(1-dy/base)+')',
     opacity
   })),timing)];
   for(const limb of limbs.values()){
     if(!limb.group)continue;
     const {x,y,endX,endY,thickness}=limb;
     const height=Math.max(0,1-endY/base);
     const fine=Math.min(1,5/thickness);
     // Long, low limbs should barely lift as the breeze passes through.
     const lateral=Math.min(1,Math.abs(endX-x)/180);
     const flex=(.004+.019*fine)*(.56+.64*height)*(1-.32*lateral);
     // Slightly offset the gust across the crown. Fine shoots trail the
     // heavier wood and pick up a second, lighter ripple.
     const phase=endX*.009+endY*.004;
     const lag=.55*fine+.35*height+.85*Math.sin(phase);
     limb.angles=cycle.map(({t})=>flex*(
       .76*Math.sin(t-lag)+.33*fine*Math.sin(2*t+phase)+.13*Math.sin(3*t-phase)
     ));
     limb.group.style.transformOrigin=x+'px '+y+'px';
     motions.push(limb.group.animate(limb.angles.map(angle=>({transform:'rotate('+angle+'rad)'})),timing));
   }
   for(const node of document.querySelectorAll('.tree-node:not(.root)')){
     const ox=+node.dataset.x,oy=+node.dataset.y;
     // Sample the same chain once for the HTML dot. Labels stay still.
     let gap=12;
     const frames=cycle.map(({dx,dy},i)=>{
       let x=ox,y=oy;
       for(let limb=limbs.get(node.dataset.target);limb?.angles;limb=limbs.get(limb.parent)){
         const c=Math.cos(limb.angles[i]),s=Math.sin(limb.angles[i]);
         const u=x-limb.x,v=y-limb.y;
         x=limb.x+u*c-v*s;
         y=limb.y+u*s+v*c;
       }
       const height=1-y/base;
       const tx=x-ox+height*dx,ty=y-oy+height*dy;
       gap=Math.max(gap,Math.ceil(Math.abs(tx))+6);
       return {transform:'translate('+tx+'px,'+ty+'px)'};
     });
     node.style.setProperty('--tip-gap',gap+'px');
     motions.push(node.querySelector('.node-dot').animate(frames,timing));
   }
   syncMotion();
 }
 function syncMotion(){
   const control=$('#motion');
   document.body.classList.toggle('paused',!enabled);
   control.textContent=enabled?'Pause motion':'Play motion';
   control.setAttribute('aria-pressed',String(enabled));
   const active=enabled&&!$('#tree-scene').classList.contains('reading');
   for(const a of motions){
     if(active&&a.playState!=='running')a.play();
     if(!active&&a.playState!=='paused')a.pause();
   }
 }
 function init(){
   $('#motion').onclick=()=>{enabled=!enabled;syncMotion()};
   reduce.onchange=()=>{
     enabled=!reduce.matches;
     if(!enabled)content.querySelectorAll('video').forEach(v=>v.pause());
     syncMotion();
   };
   $('#copy-link').onclick=async function(){
     clearTimeout(copyTimer);
     const href=location.protocol==='file:'?location.href:new URL('research/'+location.hash.slice(1)+'.html',location.href).href;
     try{await navigator.clipboard.writeText(href);this.textContent='Copied'}
     catch{window.prompt('Copy this link',href)}
     copyTimer=setTimeout(()=>this.textContent='Copy link',2200);
   };
   document.addEventListener('keydown',e=>{
     if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!$('#detail').open){e.preventDefault();$('#open-index').click()}
   });
 }
 function clear(){
   hidePeek();
   cleanup?.();cleanup=null;
   content.querySelectorAll('video').forEach(v=>v.pause());
   content.style.animation='none';
   void content.offsetWidth;
   content.style.animation='';
 }
 const bibliography=`<section class="bibliography" id="works"><h3>Publications &amp; presentations</h3>
 <ul><li><a href="https://doi.org/10.3390/bioengineering11080823" target="_blank" rel="noopener">Evolution of Retinal Neuron Fractality When Interfacing with Carbon Nanotube Electrodes</a><br>A. P. Dillon et al. · <i>Bioengineering</i> 11 (8), 823 · 2024</li>
 <li><a href="artifacts/obs-2024.pdf" target="_blank" rel="noopener">Oregon Bioengineering Symposium poster ↗</a><br>November 2024</li>
 <li>Invited lecture · Laurentian University<br>Ontario, Canada · Spring 2025</li></ul></section>`;
 function search(notes){
   content.insertAdjacentHTML('afterbegin',`<input id="filter" type="search" autocomplete="off" aria-label="Search research and background" placeholder="Search projects, figures, methods…">
     <div class="quick"><a href="artifacts/Aiden_Dillon_Resume_2026.pdf" target="_blank">Résumé ↗</a><button>Publications &amp; talks ↓</button></div><div aria-live="polite" class="result"></div>`);
   content.insertAdjacentHTML('beforeend',bibliography);
   const filter=$('#filter');
   $('.quick button').onclick=()=>{$('#works').hidden=false;$('#works a').focus()};
   const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
   filter.oninput=()=>{
     const query=norm(filter.value.trim());
     let count=0;
     for(const entry of content.querySelectorAll('.index-entry')){
       const hit=[...entry.querySelectorAll('button')].some(b=>{
         const n=notes[b.dataset.open];
         return norm([n.title,n.deck,n.body,n.subtitle,n.tags,n.kind,n.artifact?.caption].join(' ')).includes(query);
       });
       entry.hidden=!hit;if(hit)count++;
     }
     for(const section of content.querySelectorAll('.index-section'))section.hidden=!section.querySelector('.index-entry:not([hidden])');
     $('#works').hidden=!norm($('#works').textContent).includes(query);
     $('.result').textContent=count||!$('#works').hidden?'':'No matches. Try “growth” or “microscopy”.';
   };
   filter.onkeydown=e=>{
     if(e.key!=='Enter')return;
     const term=norm(filter.value.trim());
     const buttons=[...content.querySelectorAll('.index-entry:not([hidden]) button')];
     (buttons.find(b=>norm(b.textContent).includes(term))||buttons[0])?.click();
   };
   if(innerWidth>800)filter.focus({preventScroll:true});
 }
 function viewer(images,index){
   const dlg=document.createElement('dialog');dlg.className='viewer';dlg.setAttribute('aria-label','Figure viewer');
   dlg.innerHTML=`<header><strong></strong><button aria-label="Zoom out">−</button><button>Fit</button><button aria-label="Zoom in">+</button><a download>Download ↓</a><button aria-label="Close figure">Close ×</button></header>
   <section><img draggable="false"></section><footer><button>← Previous</button><span></span><button>Next →</button></footer>`;
   const img=dlg.querySelector('img'),stage=dlg.querySelector('section');
   let k,x,y,drag;
   function render(){
     const limitX=(k-1)*stage.clientWidth/2,limitY=(k-1)*stage.clientHeight/2;
     x=Math.max(-limitX,Math.min(limitX,x));y=Math.max(-limitY,Math.min(limitY,y));
     img.style.transform='translate('+x+'px,'+y+'px) scale('+k+')';
     stage.style.cursor=k>1?'grab':'zoom-in';
   }
   function zoom(f){k=Math.min(8,Math.max(1,k*f));render()}
   function next(n){
     index=(index+n+images.length)%images.length;
     const current=images[index];
     img.src=current.src;img.alt=current.alt;
     dlg.querySelector('strong').textContent=current.closest('figure').querySelector('h3')?.textContent||$('#detail-title').textContent;
     dlg.querySelector('a').href=img.src;
     dlg.querySelector('span').textContent=(index+1)+' / '+images.length;
     dlg.querySelector('footer').hidden=images.length<2;
     k=1;x=y=0;render();
   }
   const actions=[()=>zoom(.7),()=>next(0),()=>zoom(1.5),()=>dlg.close(),()=>next(-1),()=>next(1)];
   dlg.querySelectorAll('button').forEach((b,i)=>b.onclick=actions[i]);
   dlg.onkeydown=e=>{
     const action={ArrowLeft:4,ArrowRight:5,'+':2,'=':2,'-':0,'0':1}[e.key];
     if(action!=null){e.preventDefault();actions[action]()}
   };
   stage.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.002))};
   stage.onpointerdown=e=>{drag=[e.clientX,e.clientY,x,y];stage.setPointerCapture(e.pointerId)};
   stage.onpointermove=e=>{if(drag){x=drag[2]+e.clientX-drag[0];y=drag[3]+e.clientY-drag[1];render()}};
   stage.onpointerup=e=>{if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<4)zoom(k>1?0:2);drag=null};
   stage.onpointercancel=()=>drag=null;
   dlg.onclose=()=>dlg.remove();
   document.body.append(dlg);dlg.showModal();next(0);
 }
 function decorate(id,record,notes,tips){
   const anchor=content.querySelector('.panel-tags');
   if(id==='about'||id==='published-paper'){
     if(anchor)anchor.insertAdjacentHTML('beforebegin',bibliography);else content.insertAdjacentHTML('beforeend',bibliography);
   }
   if(id==='area-plasticity'){
     anchor.insertAdjacentHTML('beforebegin','<h3>Open question</h3><p>'+record.question+'</p>');
   }
   if(record.method){
     const html='<details class="method"><summary>Methods &amp; assumptions</summary><div>'+record.method+'</div></details>';
     if(anchor)anchor.insertAdjacentHTML('beforebegin',html);else content.insertAdjacentHTML('beforeend',html);
   }
   if(id==='retinal-micrograph'||id==='retinal-box-counting'){
     content.insertAdjacentHTML('beforeend','<div class="related-links"><button data-open="nnis">Explore microscopy layers in NNIS <span>→</span></button></div>');
   }
   if(record.parent){
     const siblings=tips.filter(t=>t.parent===record.parent);
     const i=siblings.indexOf(record);
     if(siblings.length>1){
       const prev=siblings[(i+siblings.length-1)%siblings.length],next=siblings[(i+1)%siblings.length];
       content.insertAdjacentHTML('beforeend',`<div class="gallery-nav"><button data-open="${prev.id}">← ${prev.title}</button><button data-open="${next.id}">${next.title} →</button></div>`);
     }
   }
   const images=[...content.querySelectorAll('.paper-figure a[href^="artifacts/"] img,.example-pair img')];
   images.forEach((img,i)=>{
     let target=img.closest('a');
     if(!target){target=document.createElement('button');target.style.padding='0';img.replaceWith(target);target.append(img)}
     target.setAttribute('aria-haspopup','dialog');
     target.onclick=e=>{if(e.ctrlKey||e.metaKey)return;e.preventDefault();viewer(images,i)};
   });
   content.querySelectorAll('video').forEach(v=>{
     const b=v.nextElementSibling;
     v.onpause=()=>b.textContent='Play animation';
     v.onplay=()=>b.textContent='Pause animation';
     b.onclick=()=>v.paused?v.play():v.pause();
     if(!reduce.matches&&!document.body.classList.contains('paused'))v.play().catch(()=>{});
     const a=document.createElement('a');a.download='';a.href=v.src;a.textContent='Download ↓';a.style.float='right';b.after(a);
   });
   cleanup=Lab.mount(id,content);
 }
 return {init,search,peek,hidePeek,clear,decorate,moveTree,syncMotion};
})();
