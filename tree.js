/* The tree is an editorial map: coordinates control the composition, while
   project records below own the content, connections, and destination links. */
'use strict';
(() => {
  const {records,tips}=portfolio;
  const notes = {...records, ...Object.fromEntries(tips.map(tip=>[tip.id,tip]))};

  function lineage(id) {
    const path = [id];
    let parent;
    while ((parent = notes[path[0]].parent || notes[path[0]].upstream)) path.unshift(parent);
    return path;
  }
  function owningProject(id) {
    while (notes[id].parent) id=notes[id].parent;
    return id;
  }
  function segmentId(id) {
    return (notes[id].parent ? 'tip-' : 'limb-') + id;
  }

  const $ = s => document.querySelector(s);
  const scene = $('#tree-scene');
  const viewport = $('#map');
  const ns = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs, parent) {
    const element = document.createElementNS(ns, tag);
    for (const [key,value] of Object.entries(attrs)) element.setAttribute(key,value);
    parent.append(element);
    return element;
  }
  // These hidden silhouettes define ink density, not visible filled branches.
  // The halftone screen renders the final tree as individual circular dots.
  function tapered(d, startWidth, endWidth, attrs, parent) {
    const sourceStart=startWidth,sourceEnd=endWidth;
    startWidth*=3.5;endWidth*=3;
    const guide=svgEl('path',{d,visibility:'hidden'},parent);
    const length=guide.getTotalLength(),steps=Math.max(35,Math.ceil(length/3));
    const left=[],right=[];
    for(let i=0;i<=steps;i++) {
      const t=i/steps,s=t*length,p=guide.getPointAtLength(s);
      const a=guide.getPointAtLength(Math.max(0,s-.6)),b=guide.getPointAtLength(Math.min(length,s+.6));
      const dx=b.x-a.x,dy=b.y-a.y,n=Math.hypot(dx,dy)||1;
      // Keep volume through each curve and taper gently into its terminal node.
      const radius=(endWidth+(startWidth-endWidth)*Math.pow(1-t,.95))/2;
      left.push(`${(p.x-dy/n*radius).toFixed(2)},${(p.y+dx/n*radius).toFixed(2)}`);
      right.push(`${(p.x+dy/n*radius).toFixed(2)},${(p.y-dx/n*radius).toFixed(2)}`);
    }
    guide.remove();
    return svgEl('path',{d:`M${left.join(' L')} L${right.reverse().join(' L')}Z`,'data-centerline':d,'data-start-width':sourceStart,'data-end-width':sourceEnd,...attrs},parent);
  }
  // Resolve attachments against the actual curve, never a nearby control point.
  function attachment(parentId,x,y) {
    const shape=document.getElementById(parentId);
    const guide=svgEl('path',{d:shape.dataset.centerline||shape.getAttribute('d'),visibility:'hidden'},$('.tree-drawing'));
    const length=guide.getTotalLength();
    const distance=s=>{const p=guide.getPointAtLength(s);return (p.x-x)**2+(p.y-y)**2;};
    let best=0,error=Infinity;
    for(let s=0;s<=length;s+=3){const e=distance(s);if(e<error){best=s;error=e;}}
    if(distance(length)<error)best=length;
    let low=Math.max(0,best-3),high=Math.min(length,best+3);
    for(let i=0;i<20;i++){const a=low+(high-low)/3,b=high-(high-low)/3;if(distance(a)<distance(b))high=b;else low=a;}
    const s=(low+high)/2,p=guide.getPointAtLength(s),a=guide.getPointAtLength(Math.max(0,s-.3)),b=guide.getPointAtLength(Math.min(length,s+.3));
    const t=s/length,start=Number(shape.dataset.startWidth||2)*3.5,end=Number(shape.dataset.endWidth||1)*3;
    guide.remove();
    return {x:p.x,y:p.y,angle:Math.atan2(b.y-a.y,b.x-a.x),width:end+(start-end)*Math.pow(1-t,.95),t};
  }
  function attachedPath(d,parentId,reverse=false) {
    const numbers=d.match(/^M([\d.-]+) ([\d.-]+) C([\d.-]+) ([\d.-]+)/);
    const p=attachment(parentId,Number(numbers[1]),Number(numbers[2]));
    const reach=Math.hypot(Number(numbers[3])-Number(numbers[1]),Number(numbers[4])-Number(numbers[2]));
    const angle=p.angle+(reverse?Math.PI:0);
    return {d:d.replace(/^M[\d.-]+ [\d.-]+ C[\d.-]+ [\d.-]+/,`M${p.x} ${p.y} C${p.x+Math.cos(angle)*reach} ${p.y+Math.sin(angle)*reach}`),t:p.t};
  }
  const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let hoverTimer;
  function node(id, data, target = `limb-${id}`) {
    const tip=target.startsWith('tip-');
    const button = document.createElement('button');
    button.className = `tree-node${data.root?' root':''}${tip?' tip':''}${data.left?' left-label':''}${data.center?' center-label':''}${data.secondary?' secondary':''}`;
    if(!tip)button.classList.add('annotated-node');
    button.style.left = `${data.x}px`;
    button.style.top = `${data.y}px`;
    button.dataset.project = id;
    button.dataset.target = target;
    button.dataset.note = data.id || id;
    button.dataset.x = data.x;
    button.dataset.y = data.y;
    button.setAttribute('aria-label', `${data.title}${tip?` — ${data.artifact?'artifact':'outcome'} of ${notes[data.parent].title}`:` — ${data.kind.toLowerCase()}`}`);
    button.setAttribute('aria-haspopup','dialog');
    button.innerHTML = `<span class="node-dot" aria-hidden="true"></span><span class="node-label"><span class="node-title">${escapeHTML(data.title)}</span>${data.subtitle?`<span class="node-sub">${escapeHTML(data.subtitle)}</span>`:''}</span>`;
    button.addEventListener('click',event=>{
      if(dragged)return;
      if((event.pointerType==='touch'||(event.detail>0&&lastPointer==='touch'))&&revealTouch(button))return;
      openRecord(button.dataset.note);
    });
    button.addEventListener('pointerenter',event=>{
      clearTimeout(hoverTimer);
      if(event.pointerType==='touch'||dialog.open)return;
      reveal(button);
      Studio.peek(button,data);
      if(data.root)highlight(null);
      else hoverTimer=setTimeout(()=>highlight(button),140);
    });
    button.addEventListener('pointerleave',event=>{
      if(event.pointerType==='touch')return;
      Studio.hidePeek();
      if(dialog.open)return;
      releaseLabels();
      clearTimeout(hoverTimer);
      highlight(null);
    });
    button.addEventListener('focus',()=>{
      clearTimeout(hoverTimer);
      highlight(button);
      if(button.matches(":focus-visible")){
        reveal(button);
        ensureVisible(button);
      }
    });
    button.addEventListener('blur',()=>{clearTimeout(hoverTimer);highlight(null);releaseLabels();});
    $('#tree-nodes').append(button);
  }
  const trunkGuide=$('.trunk'),trunkLength=trunkGuide.getTotalLength();
  for (const [id, record] of Object.entries(records)) {
    let d=record.junction?records[record.junction].path:record.path;
    let startWidth=0,position=0;
    if(!record.junction)startWidth=record.width*(record.root?3.6:2);
    if(!record.root){
      const targetY=Number(d.match(/^M[\d.]+ ([\d.]+)/)[1]);
      let nearest=null,distance=Infinity;
      for(let i=0;i<=500;i++){const p=trunkGuide.getPointAtLength(trunkLength*i/500),gap=Math.abs(p.y-targetY);if(gap<distance){distance=gap;nearest=p;position=i/500;}}
      if(record.junction){record.x=nearest.x;record.y=nearest.y;}
      else d=d.replace(/^M[\d.]+ [\d.]+/,`M${nearest.x} ${nearest.y}`);
      startWidth=Math.min(startWidth,(6+20*Math.pow(1-position,1.2))*.86);
    }
    if(!record.junction)tapered(d,startWidth,record.root?2.6:1.4,{id:`limb-${id}`,class:`branch tapered ${record.root?'root-path':''}`,'data-project':id,'data-parent':'tree-trunk','data-attachment':position},record.root?$('#root-paths'):$('#branch-paths'));
    node(id,record);
  }
  function drawTip(id, parent, path, layout={}) {
    const project=owningProject(parent);
    if(layout.fork){
      const trunk=$('#tree-trunk');
      tapered(path,Number(trunk.dataset.endWidth)*3/3.5,4,{id,class:'branch tapered','data-project':parent,'data-parent':'tree-trunk','data-attachment':1},$('#branch-paths'));
      tapered(layout.fork,3.55,3.25,{id:'paper-fork',class:'tapered','data-project':project,'data-parent':id},$('#branch-paths'));
      return;
    }
    if(layout.crown){
      const parentSegment=notes[id.slice(4)].sharedFork?'paper-fork':segmentId(parent);
      tapered(path,2.85,2.1,{id,class:'tapered','data-project':project,'data-parent':parentSegment},$('#branch-paths'));
      tapered(layout.crown,1.8,.55,{id:'crown-'+id,class:'tapered','data-project':project,'data-parent':id},$('#branch-paths'));
      return;
    }
    svgEl('path',{id,d:path,class:'tip-path','data-project':project,'data-parent':segmentId(parent)},$('#tip-paths'));
  }
  tapered(trunkGuide.getAttribute('d'),26,6,{id:'tree-trunk',class:'trunk-solid'},$('.trunk-group'));
  for (const tip of tips) {
    const id=`tip-${tip.id}`;
    drawTip(id,tip.parent,tip.path,tip);
    node(owningProject(tip.id),tip,id);
  }
  // Keep the unlabeled twigs in the canopy as part of the drawing.
  drawTip('canopy-1','fluency','M510 253 C485 227 456 204 455 165');
  drawTip('canopy-2','fluency','M510 253 Q555 201 565 168 T596 109');
  drawTip('canopy-5','design','M1070 677 Q1150 673 1179 636 T1254 610');
  drawTip('canopy-6','design','M1070 677 C1101 696 1120 728 1152 741 S1212 752 1233 758');
  trunkGuide.remove();
  const extraRoots=[
    ['M716 771 C704 818 650 830 632 867 C611 909 585 907 557 938',12,1.1],
    ['M726 777 C732 834 797 845 819 890 C842 933 861 929 880 960',11,1.1],
    ['M582 822 C574 864 520 870 480 906 C449 934 414 914 389 945',7,1],
    ['M849 812 C854 855 915 859 949 894 C990 933 1022 913 1055 947',7,1]
  ];
  extraRoots.forEach(([d,start,end],index)=>{
    const parentId=index%2?'limb-contact':'limb-education',joined=attachedPath(d,parentId);
    tapered(joined.d,start,end,{id:`root-extra-${index}`,class:'branch tapered root-path','data-project':'about','data-parent':parentId,'data-attachment':joined.t},$('#root-paths'));
  });

  // Deterministic recursive branching adds self-similarity without random layout shifts.
  let seed=419;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  let twigId=0;
  function twig(x,y,length,angle,depth,root=false,parentAngle=angle,width=5,parentId='',project='',attachmentT=1) {
    if (!depth || length<4) return;
    const desiredTurn=Math.atan2(Math.sin(angle-parentAngle),Math.cos(angle-parentAngle));
    const turn=Math.max(-.58,Math.min(.58,desiredTurn));
    angle=parentAngle+turn;
    const endX=x+Math.cos(angle)*length,endY=y+Math.sin(angle)*length;
    const c1x=x+Math.cos(parentAngle)*length*.42,c1y=y+Math.sin(parentAngle)*length*.42;
    const endAngle=parentAngle+turn*1.2;
    const c2x=endX-Math.cos(endAngle)*length*.3,c2y=endY-Math.sin(endAngle)*length*.3;
    const id=`twig-${twigId++}`,endWidth=depth===1?Math.min(.65,width*.55):Math.max(.65,width*.77);
    tapered(`M${x} ${y} C${c1x} ${c1y} ${c2x} ${c2y} ${endX} ${endY}`,width/3.5,endWidth/3,{id,class:`twig twig-shape${root?' root-twig':''}`,'data-parent':parentId,'data-attachment':attachmentT,'data-project':project,'data-turn-degrees':Math.abs(turn*1.2*180/Math.PI)},$('#fine-branches'));
    const leftLength=length*(.64+random()*.1),leftAngle=angle-.26-random()*.23;
    const rightLength=length*(.59+random()*.15),rightAngle=angle+.24+random()*.24;
    // Finish each small fork with one flowing tip, leaving breathing room
    // between silhouettes instead of doubling into a thicket of tiny wisps.
    twig(endX,endY,leftLength,depth===2?endAngle:leftAngle,depth-1,root,endAngle,endWidth*.94,id,project);
    if(depth>2)twig(endX,endY,rightLength,rightAngle,depth-1,root,endAngle,endWidth*.82,id,project);
    if(depth===1&&!root&&random()>.55)svgEl('ellipse',{cx:endX,cy:endY,rx:2.4,ry:1.2,transform:`rotate(${angle*180/Math.PI} ${endX} ${endY})`,class:'growth-mark'},$('#growth-marks'));
  }
  function sprout(parentId,x,y,length,angle,depth,root=false) {
    const p=attachment(parentId,x,y),parent=document.getElementById(parentId);
    // Start inside the parent's centerline with its tangent, then curve away.
    twig(p.x,p.y,length,angle,depth,root,p.angle,Math.min(10,p.width*.47),parentId,parent.dataset.project||'about',p.t);
  }
  [['limb-fracstack',486,497,73,-2.3],['limb-fracstack',548,544,68,-1.3],['limb-fracstack',378,448,61,-2.9],['limb-fluency',597,346,75,-2.6],['limb-fluency',631,388,68,-1.4],['limb-nnis',864,462,75,-1.5],['limb-nnis',908,442,64,-.7],['limb-nnis',993,402,54,-1.9],['limb-design',847,672,68,-.58],['limb-design',919,673,58,.88],['limb-area-plasticity',548,684,43,-2],['tip-box-counting',260,344,42,-2.1],['canopy-2',565,168,37,-2],['canopy-5',1179,636,41,-.88]].forEach(a=>sprout(...a,5));
  [['limb-education',580,823,66,2.6],['limb-education',470,862,56,2.5],['limb-contact',854,815,64,.6],['limb-contact',980,853,53,.5],['limb-about',735,904,38,1.8],['limb-about',723,823,57,2.1],['root-extra-0',632,867,50,2.3],['root-extra-1',819,890,45,.8],['root-extra-2',480,906,35,2.3],['root-extra-3',949,894,36,.7]].forEach(a=>sprout(...a,4,true));

  // Side shoots start on the same curves that carry the figure dots.
  function crownTwigs(shoots){
    for(const [branch,x,y,length,angle,depth] of shoots){
      sprout(branch,x,y,length,angle,depth);
    }
  }
  crownTwigs([
    ['tip-retinal-micrograph',659,282,36,-1.22,4],
    ['crown-tip-retinal-micrograph',612,171,54,-1.55,5],
    ['crown-tip-retinal-micrograph',540,114,32,-2.85,4],
    ['tip-retinal-box-counting',755,213,48,-1.92,5],
    ['crown-tip-retinal-box-counting',797,114,43,-.92,4],
    ['tip-retinal-morphology',846,310,37,-.72,4],
    ['crown-tip-retinal-morphology',975,220,62,-1.28,5],
    ['crown-tip-retinal-morphology',1066,186,39,-.12,4]
  ]);
  const desktopDrawing=$('.tree-drawing').innerHTML;
  const desktopScaleY=.78;
  const compactPositions={
    'box-counting':{x:254,y:664,left:true},
    'information-dimension':{x:280,y:797,left:true,path:'M282 730 C249 743 290 771 280 797'},
    'fracstack-app':{x:185,y:1013,left:true,path:'M282 730 C154 794 223 921 185 1013'},
    'network-growth':{x:475,y:464},
    'published-paper':{x:376,y:383,path:'M350 410 C353 394 366 396 376 383',fork:'M376 383 C391 359 409 361 423 331'},
    'retinal-micrograph':{x:263,y:210,left:true,path:'M376 383 C382 352 353 333 322 313 S282 287 282 260 S274 227 263 210',crown:'M263 210 C247 186 216 187 191 172 S152 136 114 130'},
    'retinal-box-counting':{x:429,y:135,left:true,path:'M423 331 C438 299 410 282 404 258 S397 219 414 197 S436 161 429 135',crown:'M429 135 C423 112 400 102 393 85 S394 54 381 31'},
    'retinal-morphology':{x:522,y:286,path:'M423 331 C437 305 459 309 481 309 S512 299 522 286',crown:'M522 286 C540 263 538 239 557 224 S607 215 626 196 S647 177 668 171'},
    retinal:{left:true},fluency:{x:282,y:350,left:true},
    nnis:{x:400,y:540,forkY:605},fracstack:{x:282,y:730,left:true},
    design:{x:437,y:962,forkY:1030},robot:{x:453,y:1400},
    'arduino-robot-arm':{x:492,y:1310},
    'area-plasticity':{x:286,y:1210,left:true},
    'morphological-growth':{x:271,y:1100,left:true},
    avalanches:{x:268,y:1310,left:true},scaling:{x:236,y:1415,left:true},
    'correlation-dimension':{x:272,y:883,left:true},lacunarity:{x:245,y:945,left:true},
    resume:{x:180,y:1776,center:true},education:{x:130,y:1635,center:true},about:{x:355,y:1720,center:true},contact:{x:580,y:1635,center:true}
  };
  let compactLayout,sceneWidth,sceneHeight;
  const annotations={
    fracstack:{x:445,y:302,align:'center',width:240,anchor:'bottom'},
    fluency:{x:390,y:108,align:'right',width:342},
    retinal:{x:913,y:475,align:'left',width:420},
    nnis:{x:1230,y:405,align:'left',width:194},
    design:{x:1220,y:572,align:'left',width:200},
    'area-plasticity':{x:388,y:530,align:'center',width:275,anchor:'bottom'},
    robot:{x:1002,y:764,align:'center',width:214},
    resume:{x:578,y:965,align:'center',width:160},education:{x:390,y:828,align:'right',width:245},
    about:{x:735,y:1000,align:'center',width:280},
    contact:{x:1100,y:820,align:'left',width:275}
  };
  function layoutAnnotations(){
    const drawing=$('.tree-drawing');
    drawing.querySelector('.annotation-leaders')?.remove();
    if(compactLayout)return;
    const leaders=svgEl('g',{class:'annotation-leaders'},drawing);
    for(const [id,anchor] of Object.entries(annotations)){
      const label={...anchor,y:anchor.y*desktopScaleY};
      const button=scene.querySelector(`.annotated-node[data-project="${id}"]`),point=button.dataset;
      button.style.setProperty('--label-x',`${label.x-point.x+10}px`);
      button.style.setProperty('--label-y',`${label.y-point.y+22}px`);
      button.style.setProperty('--label-width',`${label.width}px`);
      button.dataset.labelAlign=label.align;
      const endX=label.x+(label.align==='left'?-10:label.align==='right'?10:0),endY=label.y+(label.anchor==='bottom'?button.querySelector('.node-label').offsetHeight+4:label.align==='center'?-10:15);
      svgEl('path',{d:`M${point.x} ${point.y} Q${endX} ${point.y} ${endX} ${endY}`,'data-project':id},leaders);
    }
  }
  function placeNode(button,point) {
    const y=compactLayout?point.y:point.y*desktopScaleY;
    button.style.left=`${point.x}px`;button.style.top=`${y}px`;
    button.dataset.x=point.x;button.dataset.y=y;
    button.classList.toggle('left-label',!!point.left);
    button.classList.toggle('center-label',!!point.center);
  }
  function layoutTree(compact) {
    if(compact===compactLayout)return;
    compactLayout=compact;
    sceneWidth=compact?720:1440;sceneHeight=compact?1890:Math.ceil(1090*desktopScaleY);
    scene.style.width=`${sceneWidth}px`;scene.style.height=`${sceneHeight}px`;
    scene.classList.toggle('compact',compact);
    const drawing=$('.tree-drawing');
    drawing.setAttribute('viewBox',`0 0 ${sceneWidth} ${sceneHeight}`);
    drawing.innerHTML=desktopDrawing;
    const projectButtons=[...scene.querySelectorAll('.tree-node:not(.tip)')];
    const tipButtons=[...scene.querySelectorAll('.tree-node.tip')];
    if(!compact){
      projectButtons.forEach(button=>placeNode(button,records[button.dataset.project]));
      tipButtons.forEach((button,i)=>placeNode(button,tips[i]));
      $('.ground').setAttribute('transform',`scale(1 ${desktopScaleY})`);
      Studio.moveTree(Halftone.render(drawing,sceneWidth,sceneHeight,desktopScaleY),compact);
      return;
    }
    for(const id of ['fine-branches','branch-paths','root-paths','tip-paths','growth-marks'])$(`#${id}`).replaceChildren();
    seed=419;twigId=0;
    $('.trunk-group').replaceChildren();
    $('.ground').setAttribute('d','M20 1540 Q180 1535 350 1540 T700 1540');
    $('.earth-wash').setAttribute('d','M20 1540 Q180 1535 350 1540 T700 1540 V1890 H20Z');
    const trunkD='M350 1546 C330 1040 362 942 350 850 C338 758 363 650 350 550 C343 490 343 448 350 410';
    tapered(trunkD,27,3,{id:'tree-trunk',class:'trunk-solid'},$('.trunk-group'));
    projectButtons.forEach(button=>{
      const id=button.dataset.project,record=records[id],p=compactPositions[id];
      if(record.junction){
        const fork=attachment('tree-trunk',350,compactPositions[record.junction].forkY);
        Object.assign(p,{x:fork.x,y:fork.y});
        placeNode(button,p);
        return;
      }
      placeNode(button,p);
      const d=record.root?`M350 1546 C350 1590 ${p.x} ${p.y-65} ${p.x} ${p.y}`:`M350 ${p.forkY ?? p.y+90} C350 ${p.y+40} ${p.x} ${p.y+45} ${p.x} ${p.y}`;
      const joined=attachedPath(d,'tree-trunk',!!record.root);
      tapered(joined.d,record.root?15:record.secondary?5:10,1.6,{id:`limb-${id}`,class:`branch tapered${record.root?' root-path':''}`,'data-project':id,'data-parent':'tree-trunk','data-attachment':joined.t},record.root?$('#root-paths'):$('#branch-paths'));
      if(!record.root&&!record.secondary)sprout(`limb-${id}`,350,p.y+78,32,p.left?-2.4:-.7,3);
    });
    tipButtons.forEach((button,i)=>{
      const tip=tips[i],p=compactPositions[tip.parent];
      const point=compactPositions[tip.id] || {x:p.left?245:475,y:p.y+(tip.parent==='nnis'?72:-70),left:!!p.left};
      
      placeNode(button,point);
      const bend=(point.y-p.y)*.55;
      drawTip(button.dataset.target,tip.parent,point.path || `M${p.x} ${p.y} C${p.x} ${p.y+bend} ${point.x} ${point.y-bend} ${point.x} ${point.y}`,point);
    });
    [
      ['M350 1540 C320 1615 255 1665 225 1755',13,1],
      ['M350 1540 C385 1620 435 1675 493 1770',13,1],
      ['M287 1641 C250 1680 165 1710 102 1735',7,1],
      ['M413 1649 C455 1685 559 1690 621 1735',7,1]
    ].forEach(([d,start,end],index)=>{
      const parentId=index<2?(index?'limb-contact':'limb-education'):`root-extra-${index-2}`,joined=attachedPath(d,parentId);
      tapered(joined.d,start,end,{id:`root-extra-${index}`,class:'branch tapered root-path','data-project':'about','data-parent':parentId,'data-attachment':joined.t},$('#root-paths'));
    });
    [['root-extra-0',225,1700,48,2],['root-extra-1',493,1710,45,.9],['limb-education',130,1635,46,2],['limb-contact',580,1635,46,1],['limb-about',355,1720,45,1.5]].forEach(a=>sprout(...a,4,true));
    crownTwigs([
      ['tip-retinal-micrograph',288,279,32,-1.25,4],
      ['crown-tip-retinal-micrograph',212,182,34,-1.75,4],
      ['tip-retinal-box-counting',404,245,32,-1.98,4],
      ['crown-tip-retinal-box-counting',396,90,28,-.9,4],
      ['crown-tip-retinal-morphology',554,228,43,-1.32,5],
      ['crown-tip-retinal-morphology',623,199,25,-.15,4]
    ]);
    Studio.moveTree(Halftone.render(drawing,sceneWidth,sceneHeight),compact);
  }

  let lingerTimer;
  function highlight(button) {
    clearTimeout(lingerTimer);
    const active=Boolean(button && !button.classList.contains('root'));
    scene.classList.toggle('has-highlight',active);
    if(!active)return;
    const route=new Set(lineage(button.dataset.note).map(segmentId));
    // Include unlabeled stem sections that two figures share before they fork.
    for(const segment of route){
      const parent=document.getElementById(segment)?.dataset.parent;
      if(parent && parent!=='tree-trunk')route.add(parent);
    }
    const project=records[button.dataset.project];
    const trunkBranch=[...route].reverse().map(id=>document.getElementById(id)).find(el=>el?.dataset.parent==='tree-trunk');
    const fork=Number((trunkBranch || document.getElementById('limb-'+project.junction)).dataset.attachment);
    for(const path of scene.querySelectorAll('.halftone-ink')){
      const onRoute=path.dataset.segment.split(' ').some(segment=>
        segment==='roots' || route.has(segment) ||
        (segment.startsWith('trunk:') && Number(segment.slice(6))<=fork)
      );
      if(onRoute)path.style.setProperty('--delay',path.dataset.wave*26+'ms');
      path.classList.toggle('lit',onRoute);
    }
    for(const node of scene.querySelectorAll('.tree-node')){
      node.classList.toggle('lit',node.classList.contains('root') || route.has(node.dataset.target));
    }
    for(const leader of scene.querySelectorAll('.annotation-leaders path')){
      leader.classList.toggle('lit',records[leader.dataset.project].root || route.has(segmentId(leader.dataset.project)));
    }
  }

  const dialog=$('#detail');
  let returnFocus=null, viewedNote=null;

  // Keep label geometry stable for the reading camera and keyboard navigation.
  const peripherals=[...scene.querySelectorAll('.tip:not([data-note="published-paper"])')];
  const descendants=new Map();
  for(const tip of peripherals){
    tip.classList.add('peripheral');
    for(const id of lineage(tip.dataset.note).slice(0,-1)){
      if(!descendants.has(id))descendants.set(id,[]);
      descendants.get(id).push(tip);
    }
  }
  let activeBranch=null,releaseTimer,lastPointer;
  function reveal(button){
    clearTimeout(releaseTimer);
    releaseTimer=null;
    if(activeBranch===button)return;
    activeBranch=button;
    const children=descendants.get(button?.dataset.note);
    for(const tip of peripherals){
      tip.classList.toggle('revealed',tip===button||!!children?.includes(tip));
    }
  }
  function releaseLabels(){
    if(releaseTimer||!activeBranch)return;
    // Allow time to cross the gap between a branch title and one of its tips.
    releaseTimer=setTimeout(()=>{
      const focused=scene.querySelector('.tree-node:focus-visible');
      reveal(focused);
    },descendants.has(activeBranch.dataset.note)?650:180);
  }
  function revealTouch(button){
    const children=descendants.get(button.dataset.note);
    if(!button.classList.contains('peripheral')&&!children)return false;
    if(activeBranch===button || button.classList.contains('revealed') ||
       (children||[button]).every(t=>t.classList.contains('zoom-label')))return false;
    reveal(button);
    highlight(button);
    $('#map-status').textContent=notes[button.dataset.note].title+'. Tap again to open.';
    return true;
  }
  viewport.addEventListener('pointermove',event=>{
    if(event.pointerType==='touch'||dialog.open||event.buttons||event.target.closest('.tree-node'))return;
    const bounds=viewport.getBoundingClientRect();
    let nearest=null,distance=38;
    for(const tip of peripherals){
      const dx=bounds.left+offsetX+tip.dataset.x*scale-event.clientX;
      const dy=bounds.top+offsetY+tip.dataset.y*scale-event.clientY;
      const gap=Math.hypot(dx,dy);
      if(gap<distance){nearest=tip;distance=gap}
    }
    if(nearest)reveal(nearest);
    else releaseLabels();
  });
  viewport.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')releaseLabels()});
  viewport.addEventListener('pointerdown',e=>{
    lastPointer=e.pointerType;
    if(!e.target.closest('.tree-node')){reveal(null);highlight(null)}
  });
  
  function showDialog() {
    reveal(null);
    clearTimeout(lingerTimer);
    clearTimeout(hoverTimer);
    Studio.hidePeek();
    $('#copy-link').hidden=!viewedNote;
    $('#copy-link').textContent='Copy link';
    if (!dialog.open) {returnFocus=document.activeElement;dialog.showModal();}
    dialog.scrollTop=0;
    $('#close-detail').focus({preventScroll:true});
  }
  function linkMarkup(link) {
    const external=link[1].startsWith('https:');
    return `<a class="external-link" href="${escapeHTML(link[1])}"${external?' target="_blank" rel="noopener noreferrer"':''}>${escapeHTML(link[0])}<span aria-hidden="true">↗</span></a>`;
  }
  function openRecord(id) {
    if(!Object.hasOwn(notes,id))return;
    if(location.hash!=='#'+id){
      const method=dialog.open && history.state?.treeNote ? 'replaceState' : 'pushState';
      history[method]({treeNote:true},'', '#'+id);
    }
    showRecord(id);
  }
  function mountLacunarity(){
    // Box width and lacunarity exported by FracStack for the sample tree.
    // Each frame maps the foreground fraction at every valid window position.
    const samples=[[1,3.55254],[2,3.43570],[4,3.26420],[8,2.96487],[15,2.54069],
      [29,2.11272],[56,1.65736],[110,1.26168],[216,1.07073],[423,1.01627]];
    const figure=document.createElement('figure');
    figure.className='work-example lacunarity';
    figure.innerHTML=`
      <h3>Measuring gaps with lacunarity</h3>
      <div class="example-pair">
        <div><div class="mass-field" role="img" aria-label="Binary branching tree with an example sampling window"><i></i></div><span>Sample tree</span></div>
        <div><div class="mass-field density" role="img" aria-label="Foreground coverage across window positions"></div><span>Local coverage</span></div>
      </div>
      <div class="field-reading"><label for="window-size">Box width</label><output for="window-size"></output></div>
      <input id="window-size" type="range" min="0" max="${samples.length-1}" value="6" aria-describedby="coverage-key">
      <figcaption id="coverage-key">Change the box width to see how much of the tree falls inside the box at each position. Lighter areas have more coverage. As coverage becomes more uniform, lacunarity (Λ) approaches 1.</figcaption>`;
    const slider=figure.querySelector('input');
    function update(){
      const index=slider.valueAsNumber;
      const [width,value]=samples[index];
      figure.querySelector('i').style.width=width/846*100+'%';
      figure.querySelector('.density').style.backgroundPositionY=index/(samples.length-1)*100+'%';
      figure.querySelector('output').textContent=width+' px · Λ '+value.toFixed(2);
      slider.setAttribute('aria-valuetext',width+' pixels, lacunarity '+value.toFixed(2));
    }
    slider.addEventListener('input',update);
    update();
    $('#detail-content .panel-tags, #detail-content .paper-figure').before(figure);
  }
  function artifactMarkup(artifact,title){
    const icon=artifact.icon ? `<figure class="work-example app-icon"><img src="artifacts/${escapeHTML(artifact.icon)}" alt="FracStack desktop app icon"><figcaption>${escapeHTML(artifact.caption)}</figcaption></figure>` : '';
    const media=artifact.images || (artifact.file ? [artifact] : []);
    const figures=media.map(image=>{
      const src='artifacts/'+escapeHTML(image.file);
      const label=escapeHTML(image.title || title);
      if(image.comparison){
        const [mask,translation]=image.comparison;
        return `<figure class="work-example network-comparison">
          ${image.title?`<h3>${label}</h3>`:''}
          <div class="comparison-labels"><span>Generated mask</span><span>GAN translation</span></div>
          <div class="comparison-view">
            <img src="artifacts/${escapeHTML(translation)}" alt="Simulated microscope view of the branching network.">
            <img class="comparison-mask" src="artifacts/${escapeHTML(mask)}" alt="Aligned binary mask showing the same branches in white.">
            <span class="comparison-divider" aria-hidden="true"><b>‹ ›</b></span>
            <input class="comparison-range" type="range" min="0" max="100" value="50"
              aria-label="Generated mask revealed" aria-valuetext="50 percent" aria-describedby="comparison-help">
          </div>
          <figcaption id="comparison-help">${escapeHTML(image.caption)}</figcaption>
          <a href="${src}" target="_blank" rel="noopener">Open original pair ↗</a>
        </figure>`;
      }
      const content=image.video?`<video playsinline muted loop preload="none" aria-label="${escapeHTML(image.alt)}" src="artifacts/${image.video}" poster="${src}"></video><button class="film-toggle">Play animation</button>`:`<a href="${src}" target="_blank" rel="noopener" aria-label="Open full size: ${label}">
        <img src="${src}" alt="${escapeHTML(image.alt)}"><span>View full size ↗</span>
      </a>`;
      return `<figure class="work-example paper-figure">
        ${image.title?`<h3>${label}</h3>`:''}
        ${content}
        <figcaption>${escapeHTML(image.caption)}</figcaption>
      </figure>`;
    }).join('');
    if(!artifact.panels){
      const credit=artifact.paperCredit?`<p class="image-credit">Images from <a href="${records.retinal.link[1]}">Dillon et al., 2024</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>`:'';
      return icon+figures+credit;
    }
    const panels=artifact.panels.map(([file,label,description])=>
      `<div><img src="artifacts/${file}" alt="${escapeHTML(description)}"><span>${escapeHTML(label)}</span></div>`
    ).join('');
    const [file,label]=artifact.download;
    return `<figure class="work-example"><h3>${escapeHTML(artifact.title)}</h3>
      <div class="example-pair">${panels}</div>
      <figcaption>${escapeHTML(artifact.caption)}</figcaption>
      <a download href="artifacts/${file}">${escapeHTML(label)}</a></figure>${figures}`;
  }
  function showRecord(id) {
    const record=notes[id];
    if(!record)return;
    Studio.clear();
    viewedNote=id;
    const trail=lineage(id).slice(0,-1).map(key=>
        `<a data-open="${key}" href="#${key}">${escapeHTML(notes[key].title)}</a>`
      ).join(' <span aria-hidden="true">/</span> ');
    const breadcrumbs=trail?`<nav class="note-lineage" aria-label="Project lineage">${trail}</nav>`:'';
    if(record.parent){
      $('#panel-kind').textContent=record.artifact?'':record.videoPreview?'DEMONSTRATION':'PUBLICATION';
      $('#detail-content').innerHTML=`
        ${breadcrumbs}
        <h2 id="detail-title">${escapeHTML(record.title)}</h2>
        ${record.deck?`<p class="deck">${escapeHTML(record.deck)}</p><p>${escapeHTML(record.body)}</p>`:''}
        ${record.artifact?artifactMarkup(record.artifact,record.title):''}
        ${record.videoPreview?`<figure class="work-example paper-figure">
          <button type="button" class="play-demo" aria-label="Play Arduino robot arm demonstration">
            <img src="${record.videoPreview}" alt=""><span>▶ Play demonstration</span>
          </button></figure>`:record.link?linkMarkup(record.link):''}`;
    }else if(id==='resume'){
      $('#panel-kind').textContent='2026';
      $('#detail-content').innerHTML=`<h2 id="detail-title">${escapeHTML(record.title)}</h2>${linkMarkup(record.link)}`;
    }else{
      $('#panel-kind').textContent=record.kind;
      $('#detail-content').innerHTML=`${breadcrumbs}<h2 id="detail-title">${escapeHTML(record.title)}</h2>${record.deck?`<p class="deck">${escapeHTML(record.deck)}</p>`:''}<p>${escapeHTML(record.body)}</p>${record.outputs?`<h3>${escapeHTML(record.outputTitle).toUpperCase()}</h3><ul>${record.outputs.map(output=>`<li>${escapeHTML(output)}</li>`).join('')}</ul>`:''}<div class="panel-tags">${record.tags.map(tag=>`<span>${escapeHTML(tag)}</span>`).join('')}</div>${record.link?linkMarkup(record.link):''}${record.extraLinks?record.extraLinks.map(linkMarkup).join(''):''}<h3>Related entries</h3><div class="related-links">${record.related.map(key=>`<button data-open="${key}">${escapeHTML(records[key].title)} <span aria-hidden="true">→</span></button>`).join('')}</div>`;
    }
    const preview=$('#detail-content .play-demo');
    if(preview)preview.addEventListener('click',()=>{
      const frame=document.createElement('iframe');
      frame.title='Arduino robot arm demonstration';
      frame.className='demo-player';
      frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.src='https://www.youtube.com/embed/u0LKt7FbUtw?autoplay=1&playsinline=1&start=104';
      preview.replaceWith(frame);
      frame.focus();
    });
    const slider=$('#detail-content .comparison-range');
    if(slider){
      const view=slider.parentElement;
      let dragPointer=null;
      function updateReveal(){
        view.style.setProperty('--reveal',slider.value+'%');
        slider.setAttribute('aria-valuetext',slider.value+' percent');
      }
      function dragReveal(event){
        const rect=slider.getBoundingClientRect();
        slider.value=Math.round(100*(event.clientX-rect.left)/rect.width);
        updateReveal();
      }
      slider.addEventListener('input',updateReveal);
      slider.addEventListener('pointerdown',event=>{
        if(event.button!==0 || !event.isPrimary)return;
        event.preventDefault();
        slider.focus({preventScroll:true});
        dragPointer=event.pointerId;
        view.setPointerCapture(event.pointerId);
        dragReveal(event);
      });
      view.addEventListener('pointermove',event=>{
        if(dragPointer===event.pointerId && event.buttons)dragReveal(event);
      });
      view.addEventListener('lostpointercapture',()=>{dragPointer=null;});
    }
    if(record.samples){
      const samples=record.samples.map(([,label,alt])=>
        `<figure><button type="button" aria-label="Enlarge ${label.toLowerCase()}" aria-pressed="false">
          <canvas width="512" height="512" role="img" aria-label="${alt}"></canvas></button><figcaption>${label}</figcaption></figure>`
      ).join('');
      $('#detail-content .deck').insertAdjacentHTML('afterend',`<section class="fractal-explorer" aria-label="Generated fractal examples">
        <label for="fractal-dimension">Generator dimension <output for="fractal-dimension">1.50</output></label>
        <input type="range" id="fractal-dimension" min="1.10" max="1.90" step="0.001" value="1.50">
        <div class="fractal-samples">${samples}</div></section>`);
      mountFractalSlider($('#detail-content .fractal-explorer'));
    }
    if(record.showcase){
      const {title,src,page,alt,caption,credit}=record.showcase;
      $('#detail-content .panel-tags').insertAdjacentHTML('beforebegin',`<figure class="work-example paper-figure">
        <h3>${escapeHTML(title)}</h3><a href="${page}" target="_blank" rel="noopener noreferrer">
          <img src="${src}" alt="${escapeHTML(alt)}" referrerpolicy="no-referrer"><span>Explore the chapel ↗</span>
        </a><figcaption>${escapeHTML(caption)} <small>${escapeHTML(credit)}</small></figcaption></figure>`);
    }
    if(id==='fracstack'||id==='lacunarity')mountLacunarity();
    const children=[...tips.filter(tip=>tip.parent===id),...Object.entries(records).filter(([,r])=>r.upstream===id).map(([id,r])=>({...r,id}))];
    if(children.length){
      const links=children.map(tip=>{
        const file=tip.artifact?.panels?.[0][0] || tip.artifact?.images?.[0].file || tip.artifact?.file;
        const preview=(id==='published-paper' || id==='fracstack' || id==='area-plasticity' || id==='nnis') && file
          ? `<img src="artifacts/${escapeHTML(file)}" alt="">` : '';
        return `<button data-open="${tip.id}">${preview}${escapeHTML(tip.title)} <span aria-hidden="true">→</span></button>`;
      }).join('');
      const markup=`<div class="related-links note-children">${links}</div>`;
      const tags=$('#detail-content .panel-tags');
      if(tags)tags.insertAdjacentHTML('beforebegin',markup);
      else $('#detail-content').insertAdjacentHTML('beforeend',markup);
    }
    Studio.decorate(id,record,notes,tips);
    $('#detail-content').querySelectorAll('[data-open]').forEach(item=>item.addEventListener('click',event=>{
      if(item.tagName==='A' && (event.ctrlKey||event.metaKey||event.shiftKey||event.altKey))return;
      event.preventDefault();
      openRecord(item.dataset.open);
    }));
    const lineageNav=$('#detail-content .note-lineage');
    if(lineageNav && record.artifact)$('#panel-kind').replaceChildren(lineageNav);
    showDialog();
    camera(id);
  }
  function openIndex() {
    Studio.clear();
    viewedNote=null;
    $('#panel-kind').textContent='INDEX';
    const groups=[
      ['Research & projects',Object.keys(records).filter(id=>!records[id].root)],
      ['About',Object.keys(records).filter(id=>records[id].root)]
    ];
    function indexEntry(id){
      const children=tips.filter(tip=>owningProject(tip.id)===id);
      const links=children.map(tip=>
        `<button data-open="${tip.id}">${escapeHTML(tip.title)}</button>`
      ).join('');
      return `<div class="index-entry">
        <button class="index-item" data-open="${id}">${escapeHTML(records[id].title)} <span aria-hidden="true">↗</span></button>
        ${links?`<div class="index-children">${links}</div>`:''}
      </div>`;
    }
    $('#detail-content').innerHTML=groups.map(([name,ids],i)=>
      `<section class="index-section"><h2 ${i===0?'id="detail-title"':''}>${name}</h2>${ids.map(indexEntry).join('')}</section>`
    ).join('');
    $('#detail-content').querySelectorAll('[data-open]').forEach(button=>button.addEventListener('click',()=>openRecord(button.dataset.open)));
    showDialog();
    Studio.search(notes);
  }
  function closeNotes(){
    if(history.state?.treeNote && Object.hasOwn(notes,location.hash.slice(1)))history.back();
    else{
      if(Object.hasOwn(notes,location.hash.slice(1)))history.replaceState(null,'',location.href.split('#')[0]);
      dialog.close();
    }
  }
  function syncNote(){
    const id=location.hash.slice(1);
    if(Object.hasOwn(notes,id))showRecord(id);
    else if(dialog.open)dialog.close();
  }
  window.addEventListener('hashchange',syncNote);
  $('#close-detail').addEventListener('click',closeNotes);
  dialog.addEventListener('cancel',event=>{event.preventDefault();closeNotes();});
  dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)closeNotes();}});
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    Studio.clear();
    $('#detail-content').replaceChildren();
    scene.classList.add('returning');
    scene.classList.remove('reading');
    scene.querySelector('.current')?.classList.remove('current');
    Studio.syncMotion();
    setTimeout(()=>scene.classList.remove('returning'),700);
    dialog.classList.remove('reading');
    render();
    if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
    clearTimeout(hoverTimer);
    const selected=viewedNote && scene.querySelector(`[data-note="${viewedNote}"]`);
    viewedNote=null;
    highlight(selected);
    if(selected && !selected.classList.contains('root')){
      lingerTimer=setTimeout(()=>highlight(null),1600);
    }
  });
  $('#open-index').addEventListener('click',openIndex);
  $('#start-roots').addEventListener('click',()=>openRecord('about'));
  // Pan and zoom use the same coordinates as the SVG and HTML buttons.
  let scale=1,offsetX=0,offsetY=0,minScale=.25;
  let dragged=false;
  let gesture=null;
  const pointers=new Map();
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  function constrain() {
    const w=viewport.clientWidth,h=viewport.clientHeight;
    offsetX=sceneWidth*scale<=w?(w-sceneWidth*scale)/2:clamp(offsetX,w-sceneWidth*scale-90,90);
    offsetY=sceneHeight*scale<=h?(h-sceneHeight*scale)/2:clamp(offsetY,h-sceneHeight*scale-80,80);
  }
  function render() {
    constrain();
    scene.style.setProperty('--map-scale',scale);
    scene.style.transform=`translate(${offsetX}px,${offsetY}px) scale(${scale})`;
    viewport.classList.toggle('is-zoomed',scale>minScale+.001);
    // A single zoom step reveals the whole visible set. During continuous
    // zoom, reveal the nearer dots first, then those toward the edge.
    const w=viewport.clientWidth,h=viewport.clientHeight;
    for(const tip of peripherals){
      const dx=(offsetX+tip.dataset.x*scale)/w-.5;
      const dy=(offsetY+tip.dataset.y*scale)/h-.5;
      tip.classList.toggle('zoom-label',scale/minScale>=1.06+Math.min(.16,Math.hypot(dx,dy)*.24));
    }
    $('#zoom-out').disabled=scale<=minScale+.001;
    $('#zoom-in').disabled=scale>=1.8;
  }
  function fit() {
    reveal(null);
    const compact=window.matchMedia('(max-width:800px)').matches;
    layoutTree(compact);
    const w=viewport.clientWidth;
    const available=window.innerHeight-viewport.getBoundingClientRect().top-window.scrollY;
    const fullWidth=Math.min((w-(compact?18:40))/sceneWidth,1.2);
    minScale=compact?fullWidth:clamp(available/sceneHeight,fullWidth*.88,fullWidth);
    viewport.style.height=`${Math.ceil(sceneHeight*minScale)}px`;
    scale=minScale;
    offsetX=(w-sceneWidth*scale)/2;
    offsetY=0;
    render();
    layoutAnnotations();
    if(dialog.open && viewedNote)camera(viewedNote);
    $('#map-status').textContent='Showing the whole tree. Use the index to read any entry.';
  }
  function zoom(factor,cx=viewport.clientWidth/2,cy=viewport.clientHeight/2) {
    const next=clamp(scale*factor,minScale,1.8);
    offsetX=cx-(cx-offsetX)*next/scale;
    offsetY=cy-(cy-offsetY)*next/scale;
    scale=next;render();
  }
  // The reading camera never mutates the visitor's pan and zoom.
  function camera(id){
    const button=scene.querySelector('[data-note="'+id+'"]');
    if(!button)return;
    dialog.classList.add('reading');
    scene.classList.add('reading');
    Studio.syncMotion();
    scene.querySelector('.current')?.classList.remove('current');
    button.classList.add('current','seen');
    for(const leader of scene.querySelectorAll('.annotation-leaders path')){
      leader.classList.toggle('selected-leader',leader.dataset.project===id);
    }
    highlight(button);
    const box=viewport.getBoundingClientRect();
    const bottomSheet=window.innerWidth<=800;
    let z=bottomSheet?minScale*1.4:Math.min(2.15,Math.max(scale*1.18,minScale*(innerWidth<1100?1.32:1.5)));
    const label=button.querySelector('.node-label');
    const x=+button.dataset.x,y=+button.dataset.y;
    const space=bottomSheet?box.width:window.innerWidth-dialog.offsetWidth-box.left;
    const lx=compactLayout?0:parseFloat(button.style.getPropertyValue('--label-x'))-10;
    const align=button.dataset.labelAlign;
    const mid=lx+label.offsetWidth*(align==='left'?.5:align==='right'?-.5:0);
    const local=bottomSheet||button.classList.contains('tip');
    const side=button.classList.contains('left-label')?1:-1;
    let shift=local?(button.classList.contains('center-label')?0:side*Math.min(space*.30,label.offsetWidth*z*.5)):clamp(-mid*z*.58,-space*.28,space*.28);
    if(!local){
      const left=Math.min(-14,mid-label.offsetWidth/2),right=Math.max(14,mid+label.offsetWidth/2);
      z=Math.min(z,(space-44)/(right-left));
      shift=clamp(shift,22-space/2-left*z,space/2-22-right*z);
    }
    const cy=bottomSheet?innerHeight*.11-box.top:Math.min(box.height*.5,innerHeight*.51-box.top);
    scene.style.transform='translate('+(space*.5+shift-x*z)+'px,'+(cy-y*z)+'px) scale('+z+')';
  }
  function ensureVisible(element) {
    if(dialog.open || scene.classList.contains('reading') || scale<=minScale+.001)return;
    const rect=element.getBoundingClientRect(),bounds=viewport.getBoundingClientRect();
    if(rect.left<bounds.left+15||rect.right>bounds.right-15||rect.top<bounds.top+15||rect.bottom>bounds.bottom-90) {
      offsetX+=bounds.left+bounds.width/2-(rect.left+rect.width/2);
      offsetY+=bounds.top+bounds.height*.55-(rect.top+rect.height/2);
      render();
    }
  }
  $('#zoom-in').addEventListener('click',()=>zoom(1.25));
  $('#zoom-out').addEventListener('click',()=>zoom(.8));
  $('#reset-view').addEventListener('click',()=>{fit();highlight(null);});
  viewport.addEventListener('wheel',event=>{if(!event.ctrlKey&&!event.metaKey)return;event.preventDefault();const rect=viewport.getBoundingClientRect();zoom(Math.exp(-event.deltaY*.0015),event.clientX-rect.left,event.clientY-rect.top);},{passive:false});
  viewport.addEventListener('pointerdown',event=>{
    if(event.button!==0)return;
    if(compactLayout&&event.pointerType==='touch'&&scale<=minScale+.001)return;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(pointers.size===1){dragged=false;gesture={x:event.clientX,y:event.clientY,ox:offsetX,oy:offsetY};}
    if(pointers.size===2){const [a,b]=[...pointers.values()];gesture={pinch:true,distance:Math.hypot(a.x-b.x,a.y-b.y)};}
    if(!event.target.closest('button'))viewport.setPointerCapture(event.pointerId);
  });
  window.addEventListener('pointermove',event=>{
    if(!pointers.has(event.pointerId))return;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(pointers.size===2){const [a,b]=[...pointers.values()],distance=Math.hypot(a.x-b.x,a.y-b.y);const rect=viewport.getBoundingClientRect();if(gesture.distance>0)zoom(distance/gesture.distance,(a.x+b.x)/2-rect.left,(a.y+b.y)/2-rect.top);gesture.distance=distance;dragged=true;}
    else if(gesture&&!gesture.pinch){const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;if(Math.hypot(dx,dy)>5){dragged=true;viewport.classList.add('dragging');offsetX=gesture.ox+dx;offsetY=gesture.oy+dy;render();}}
  });
  function endPointer(event) {
    pointers.delete(event.pointerId);
    if(pointers.size===1){const [p]=pointers.values();gesture={x:p.x,y:p.y,ox:offsetX,oy:offsetY};}
    else if(!pointers.size){gesture=null;viewport.classList.remove('dragging');setTimeout(()=>{dragged=false;},0);}
  }
  window.addEventListener('pointerup',endPointer);
  window.addEventListener('pointercancel',endPointer);
  viewport.addEventListener('keydown',event=>{
    if(event.key==='+'||event.key==='='){event.preventDefault();zoom(1.25);}
    else if(event.key==='-'){event.preventDefault();zoom(.8);}
    else if(event.key==='0'){event.preventDefault();fit();}
    else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)){event.preventDefault();offsetX+=event.key==='ArrowLeft'?70:event.key==='ArrowRight'?-70:0;offsetY+=event.key==='ArrowUp'?70:event.key==='ArrowDown'?-70:0;render();}
  });
  Studio.init();
  let lastWidth;
  new ResizeObserver(()=>{
    if(lastWidth===viewport.clientWidth)return;
    lastWidth=viewport.clientWidth;
    fit();
  }).observe(viewport);
  document.fonts.ready.then(layoutAnnotations);
  window.addEventListener('resize',()=>{
    if(!compactLayout && scale===minScale)fit();
    if(dialog.open && viewedNote)camera(viewedNote);
  });
  fit();
  const initialId=location.hash.slice(1);
  if(Object.hasOwn(notes,initialId)){
    if(!history.state?.treeNote){
      history.replaceState(null,'',location.href.split('#')[0]);
      history.pushState({treeNote:true},'', '#'+initialId);
    }
    showRecord(initialId);
  }
})();
