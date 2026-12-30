'use strict';
const Lab=(()=>{
 function mount(id,content){
   const make=(title,markup,caption,after=null)=>{
     const fig=document.createElement('figure');
     fig.className='lab work-example';
     fig.innerHTML='<h3>'+title+'</h3>'+markup+'<figcaption>'+caption+'</figcaption>';
     const target=content.querySelector('.work-example,.panel-tags,.method,.gallery-nav');
     if(after)after.after(fig);else if(target)target.before(fig);else content.append(fig);
     return fig;
   };
   if(id==='fracstack'||id==='box-counting'||id==='design')measure(make,id);
   if(id==='nnis'){
     const first=microscopy(make);
     if(typeof cellsRLE!=='undefined')instances(make,first);
   }
   if(id==='avalanches')return playback(make);
 }
 function measure(make,id){
   const design=id==='design';
   const fig=make(design?'Compare two screen patterns':'Box-count the tree',
    `<canvas width="640" height="640" role="img" aria-label="Pattern with occupied boxes highlighted"></canvas>
    <div class="row"><label>Pattern <select>${design?'<option value="screen">Branching screen</option><option value="regular">Regular screen</option>':''}<option value="tree">Website tree</option><option value="file" disabled>My image</option></select></label>
    <label class="file-button">Choose image ↗<input class="sr-only" type="file" accept="image/jpeg,image/png,image/webp"></label></div>
    <div class="row"><label>Box width <span></span></label><label><input type="checkbox" class="invert"> Invert</label></div>
    <input aria-label="Box width" class="width" type="range" min="0" max="5" value="3">
    <label>Threshold <span class="level">128</span><input class="cut" type="range" min="1" max="255" value="128"></label>
    <output></output><div class="row"><button>Download counts ↓</button></div>`,
    (design?'These are original examples of repeating openings and a branching motif. They illustrate the method independently of the chapel design. ':'The tree uses the dots on this page, without labels. ')+
    'Choose a PNG, JPEG or WebP to try your own pattern. Images stay in your browser. D₀ is a rough fit across six scales and depends on the threshold, resolution and grid position.');
   const q=s=>fig.querySelector(s);
   const canvas=q('canvas'),ctx=canvas.getContext('2d');
   const source=document.createElement('canvas');source.width=source.height=512;
   const g=source.getContext('2d',{willReadFrequently:true});
   const sizes=[4,8,16,32,64,128],map=q('select');
   let photo,fields,binary,counts,estimate;
   function sample(){
     g.setTransform(1,0,0,1,0,0);g.fillStyle='#fff';g.fillRect(0,0,512,512);g.fillStyle='#000';
     if(map.value==='tree'){
       const svg=document.querySelector('.tree-drawing'),{width,height}=svg.viewBox.baseVal;
       const k=500/Math.max(width,height);
       g.setTransform(k,0,0,k,256-width*k/2,256-height*k/2);
       for(const path of svg.parentElement.querySelectorAll('.halftone-ink'))g.fill(new Path2D(path.getAttribute('d')));
     }else if(map.value==='file'){
       const k=512/Math.max(photo.width,photo.height);
       g.drawImage(photo,(512-photo.width*k)/2,(512-photo.height*k)/2,photo.width*k,photo.height*k);
     }else{
       function motif(x,y,r,depth){
         g.fillRect(x-r,y-r,2*r,2*r);
         if(depth>0)for(const dx of [-1,1])for(const dy of [-1,1])motif(x+dx*r*1.6,y+dy*r*1.6,r*.42,depth-1);
       }
       for(let y=64;y<512;y+=128)for(let x=64;x<512;x+=128)motif(x,y,map.value==='regular'?31:19,map.value==='regular'?0:3);
     }
     fields=g.getImageData(0,0,512,512).data;
     calculate();
   }
   function calculate(){
     const cut=+q('.cut').value,reverse=q('.invert').checked;
     q('.level').textContent=cut;
     const bins=sizes.map(w=>new Uint8Array((512/w)**2));
     binary=new ImageData(512,512);
     let n=0;
     for(let i=0;i<512*512;i++){
       const j=4*i;
       const on=(fields[j]*.299+fields[j+1]*.587+fields[j+2]*.114<cut)!==reverse;
       if(on){
         n++;
         const x=i%512,y=i>>9;
         for(let m=0;m<6;m++)bins[m][(y>>(m+2))*(128>>m)+(x>>(m+2))]=1;
       }
       const d=binary.data;
       d[j]=on?36:255;d[j+1]=on?28:245;d[j+2]=on?22:232;d[j+3]=255;
     }
     counts=bins.map(b=>b.reduce((s,v)=>s+v,0));
     estimate=n>1&&n<512*512?(-counts.reduce((s,v,i)=>s+(i-2.5)*Math.log2(v),0)/17.5).toFixed(2):null;
     g.putImageData(binary,0,0);
     draw(bins);
     q('.width').oninput=()=>draw(bins);
   }
   function draw(bins){
     const m=+q('.width').value,w=sizes[m],k=640*w/512,cols=512/w;
     ctx.imageSmoothingEnabled=false;ctx.drawImage(source,0,0,640,640);
     ctx.fillStyle='#c8491d42';ctx.strokeStyle='#a53e1e73';ctx.lineWidth=.9;
     bins[m].forEach((v,i)=>{if(v){
       const x=(i%cols)*k,y=Math.floor(i/cols)*k;
       ctx.fillRect(x,y,k,k);ctx.strokeRect(x,y,k,k);
     }});
     q('span').textContent=w+' px';
     q('.width').setAttribute('aria-valuetext',w+' pixels');
     q('output').textContent=counts[m]+' occupied boxes · '+(estimate?'D₀ ≈ '+estimate:'Adjust threshold');
   }
   q('button').onclick=()=>{
     const a=document.createElement('a');a.download='box-counts.csv';
     a.href='data:text/csv;charset=utf-8,'+encodeURIComponent('width_px,occupied,threshold,inverted\n'+sizes.map((v,i)=>[v,counts[i],q('.cut').value,+q('.invert').checked].join(',')).join('\n'));a.click();
   };
   q('input[type=file]').onchange=async e=>{
     const file=e.target.files[0];if(!file)return;
     try{
       if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error();
       const bitmap=await createImageBitmap(file);
       photo?.close();photo=bitmap;
       map.querySelector('[value=file]').disabled=false;map.value='file';sample();
     }catch{q('output').textContent='Choose a readable PNG, JPEG or WebP.'}
   };
   map.onchange=sample;
   q('.cut').oninput=q('.invert').onchange=calculate;
   if(design){
     const rows=[];
     for(const value of ['regular','screen']){
       map.value=value;sample();
       rows.push((value==='regular'?'Regular':'Branching')+' screen · D₀ ≈ '+estimate);
     }
     q('figcaption').insertAdjacentHTML('beforebegin','<div class="help">'+rows.join('<br>')+'<br>Six scales, default threshold</div>');
   }else sample();
 }
 function microscopy(make){
   const fig=make('From micrograph to network',`<div class="microscope">
     <img src="artifacts/nnis-contrast.png" alt="Contrast-enhanced microscopy field">
     <img src="artifacts/nnis-mask.png" alt="Foreground segmentation">
     <img src="artifacts/nnis-skeleton.png" alt="Skeleton of the foreground network">
     <div class="grid"></div></div>
     <div class="row"><label><input type="checkbox" checked> Mask</label><label><input type="checkbox" checked> Skeleton</label><label><input type="checkbox"> Grid</label></div>
     <label>Mask opacity<input type="range" value="32"></label>
     <label>Grid width<input class="grid-scale" type="range" min="2" max="6" value="4"></label>`,
     'I isolate the foreground, then reduce its branches to thin centerlines. Toggle the layers to see where the two representations differ. The grid illustrates box counting across the field.');
   const layers=fig.querySelectorAll('.microscope > *'),controls=fig.querySelectorAll('input');
   function sync(){
     for(let i=0;i<3;i++)layers[i+1].hidden=!controls[i].checked;
     layers[1].style.opacity=controls[3].value/100;
     const step=100/2**controls[4].value+'%';
     layers[3].style.backgroundSize=step+' '+step;
   }
   controls[4].oninput=()=>controls[2].checked=true;
   fig.oninput=sync;sync();
   return fig;
 }

 function instances(make,first){
   const fig=make('Individual cells in a generated network',`<canvas width="384" height="384" role="img" aria-label="Ten simulated cells with separate instance labels"></canvas>
    <div class="row"><label>Highlight <select><option value="0">All cells</option>${Array.from({length:10},(_,i)=>'<option value="'+(i+1)+'">Cell '+(i+1)+'</option>').join('')}</select></label><button>Show all</button></div>`,
    'Select a branch to follow its cell. I generated these ten cells with NNIS, so their identities are known during growth. The colors show those training labels.',first);
   const canvas=fig.querySelector('canvas'),pick=fig.querySelector('select'),ctx=canvas.getContext('2d');
   const mask=new Uint8Array(384**2);
   for(let i=0,p=0;i<cellsRLE.length;i+=2){
     mask.fill(cellsRLE[i],p,p+cellsRLE[i+1]);p+=cellsRLE[i+1];
   }
   const colors=['#171513','#f7ad79','#a3dfdb','#cc9477','#fff0bb','#7acbbb','#e8816a','#caabda','#d1553b','#84aacc','#d2d28f'].map(s=>s.slice(1).match(/../g).map(v=>parseInt(v,16)));
   function paint(){
     const im=ctx.createImageData(384,384),n=+pick.value;
     mask.forEach((v,i)=>{
       const color=n&&v&&n!==v?[63,57,50]:colors[v];
       im.data.set(color,i*4);im.data[i*4+3]=255;
     });
     ctx.putImageData(im,0,0);
   }
   canvas.style.cursor='pointer';
   canvas.onclick=e=>{
     const b=canvas.getBoundingClientRect();
     const v=mask[Math.floor(384*(e.clientY-b.top)/b.height)*384+Math.floor(384*(e.clientX-b.left)/b.width)];
     pick.value=String(v===+pick.value?0:v);paint();
   };
   pick.onchange=paint;fig.querySelector('button').onclick=()=>{pick.value='0';paint()};paint();
 }
 function playback(make){
   const fig=make('Replay a burst',`<canvas width="840" height="650" role="img" aria-label="Spike raster above a timeline of population activity. Orange marks the selected burst."></canvas>
   <div class="row"><button>Play burst ▷</button><label>Neurons <select><option>25</option><option>50</option><option selected>100</option><option>200</option></select></label></div>
   <input aria-label="Simulation step" type="range" min="0" max="159"><output></output>`,
   'Each mark is a spike from one neuron. The line below counts all spikes at each step. Orange marks a complete avalanche from one fixed-total-input run. The replay is slowed down.');
   const slider=fig.querySelector('input'),pick=fig.querySelector('select'),button=fig.querySelector('button'),g=fig.querySelector('canvas').getContext('2d');
   let timer,run;
   function stop(){clearInterval(timer);timer=null;button.textContent='Play burst ▷'}
   function draw(){
     const t=+slider.value,r=run.spikes,n=+pick.value,max=Math.max(...r.map(a=>a.length)),x=i=>22+i*5,y=v=>577-137*v/max;
     g.fillStyle='#211c19';g.fillRect(0,0,840,650);
     g.fillStyle='#492d21';g.fillRect(x(run.begin)-2,48,(run.end-run.begin)*5,538);
     g.font='24px monospace';g.fillStyle='#ffeadb';g.fillText('Neuron spikes',20,33);g.fillText('Population activity',20,405);
     g.fillText('Step '+(run.offset+t),20,628);g.fillText(r[t].length+' spikes',615,628);
     for(let i=0;i<r.length;i++){
       g.fillStyle=i===t?'#fff':i>=run.begin&&i<run.end?'#ff9960':'#c2aca0';
       for(const j of r[i])g.fillRect(x(i)-2,56+298*j/n,4,Math.max(2,252/n));
     }
     g.strokeStyle='#e99366';g.beginPath();g.lineWidth=3;
     r.forEach((a,i)=>g.lineTo(x(i),y(a.length)));g.stroke();
     g.fillStyle='#f7ddbb';g.fillRect(20,y(run.threshold),800,1);g.fillRect(x(t)-1,48,2,540);
     fig.querySelector('output').textContent='Burst size '+run.size+' · Threshold '+run.threshold+' spikes/step';
     slider.setAttribute('aria-valuetext','Step '+(run.offset+t)+', '+r[t].length+' spikes');
   }
   function choose(){stop();run=activityRuns[pick.value];slider.value=run.begin;draw()}
   pick.onchange=choose;slider.oninput=()=>{stop();draw()};
   button.onclick=()=>{
     if(timer){stop();return}
     if(+slider.value>=run.end)slider.value=Math.max(0,run.begin-8);
     button.textContent='Pause Ⅱ';
     timer=setInterval(()=>{slider.stepUp();draw();if(+slider.value>=run.end+5||+slider.value===159)stop()},80);
   };
   choose();return stop;
 }
 return {mount};
})();
