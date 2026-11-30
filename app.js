(() => {
  'use strict';
  // Standard-color prices are IDR 1,000 / 1,500 / 2,000 / 2,500 / 3,000.
  // Photo-paper prices use the same proportions of the IDR 10,000 full-page baseline.
  const PRICE_TIERS = { small: 1/3, medium: 0.50, 'medium-large': 2/3, large: 5/6, full: 1.00 };
  const TIER_LABELS = { small: 'Small', medium: 'Medium', 'medium-large': 'Medium large', large: 'Large', full: 'Full A4' };
  const BASE_PRICES = { standard: 3000, photo: 10000 };
  let printMode = 'standard', pricingOverride = 'auto';
  const DPI = 96, MM_PER_INCH = 25.4;
  const A4 = { portrait: [210,297], landscape: [297,210] };
  const canvas = document.getElementById('page');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const analysisCanvas = document.createElement('canvas');
  const analysisCtx = analysisCanvas.getContext('2d', { willReadFrequently: true });
  const $ = id => document.getElementById(id);
  let objects = [], selectedId = null, nextId = 1, drag = null, analysisTimer = null, lastAnalysis = null;
  let orientation = 'portrait';
  const money = n => 'IDR ' + Math.round(n).toLocaleString('id-ID');
  const pageDims = () => A4[orientation].map(mm => Math.round(mm / MM_PER_INCH * DPI));
  const setStatus = msg => { $('status').textContent = msg; };

  function resizeCanvas() {
    const oldW = canvas.width, oldH = canvas.height;
    const [w,h] = pageDims();
    canvas.width = w; canvas.height = h;
    // Preserve each image's physical size and shift its position with the page center.
    for (const o of objects) {
      o.x = Math.max(0, Math.min(w - o.w, o.x + (w - oldW) / 2));
      o.y = Math.max(0, Math.min(h - o.h, o.y + (h - oldH) / 2));
    }
    $('pageSize').textContent = A4[orientation].join(' × ') + ' mm';
    draw();
  }
  function getObject(id) { return objects.find(o => o.id === id); }
  function draw() {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = '#fff'; ctx.fillRect(0,0,canvas.width,canvas.height);
    for (const o of objects) {
      ctx.drawImage(o.image,o.x,o.y,o.w,o.h);
      if (o.id === selectedId) {
        ctx.save(); ctx.strokeStyle = '#159b78'; ctx.lineWidth = Math.max(2,canvas.width/397);
        ctx.setLineDash([7,4]); ctx.strokeRect(o.x,o.y,o.w,o.h); ctx.setLineDash([]);
        const s = Math.max(10,canvas.width/65);
        ctx.fillStyle = '#159b78'; ctx.fillRect(o.x+o.w-s,o.y+o.h-s,s,s);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(o.x+o.w-s+2,o.y+o.h-s+2,s-4,s-4);
        ctx.restore();
      }
    }
    updateSelectionUI();
    scheduleAnalysis();
  }
  function updateSelectionUI() {
    const selected = getObject(selectedId);
    $('deleteBtn').disabled = !selected; $('rotateBtn').disabled = !selected;
    $('objectList').innerHTML = '';
    if (!objects.length) {
      $('objectList').innerHTML = '<div class="empty">No images yet. Paste or add an image to begin.</div>';
      return;
    }
    objects.forEach((o,i) => {
      const item = document.createElement('div');
      item.className = 'object-item' + (o.id === selectedId ? ' active' : '');
      const thumb = document.createElement('img'); thumb.src = o.src; thumb.alt = '';
      const name = document.createElement('span'); name.className = 'object-name'; name.textContent = o.name || ('Image ' + (i+1));
      const choose = document.createElement('button'); choose.textContent = 'Select'; choose.addEventListener('click',()=>{selectedId=o.id;draw();});
      item.append(thumb,name,choose); $('objectList').append(item);
    });
  }
  function scheduleAnalysis() {
    clearTimeout(analysisTimer);
    analysisTimer = setTimeout(analyze, 180);
  }
  function analyze() {
    analysisCanvas.width = canvas.width; analysisCanvas.height = canvas.height;
    analysisCtx.fillStyle = '#fff'; analysisCtx.fillRect(0,0,canvas.width,canvas.height);
    for (const o of objects) analysisCtx.drawImage(o.image,o.x,o.y,o.w,o.h);
    const {data} = analysisCtx.getImageData(0,0,analysisCanvas.width,analysisCanvas.height);
    let cSum=0,mSum=0,ySum=0,kSum=0,inkSum=0,occupied=0;
    const total = data.length / 4;
    for (let i=0;i<data.length;i+=4) {
      const r=data[i]/255,g=data[i+1]/255,b=data[i+2]/255;
      const k=1-Math.max(r,g,b);
      let c=0,m=0,y=0;
      if (k < 0.999999) {
        c=(1-r-k)/(1-k); m=(1-g-k)/(1-k); y=(1-b-k)/(1-k);
      }
      cSum+=c; mSum+=m; ySum+=y; kSum+=k;
      const pixelInk=Math.min(1,c+m+y+k);
      inkSum+=pixelInk;
      // Ignore near-white pixels and anti-aliasing noise when measuring printed area.
      if (Math.max(255-data[i],255-data[i+1],255-data[i+2]) >= 12) occupied++;
    }
    const occupancy = occupied/total;
    const inkCoverage = inkSum/total;
    const density = occupied ? inkSum/occupied : 0;
    // Pricing is based on occupied page area only. Ink density remains informational.
    const isBlank = occupied === 0;
    let tier = 'small';
    if (occupancy >= 0.80) tier = 'full';
    else if (occupancy >= 0.65) tier = 'large';
    else if (occupancy >= 0.50) tier = 'medium-large';
    else if (occupancy >= 0.30) tier = 'medium';
    const basePrice = BASE_PRICES[printMode];
    const priceForTier = key => Math.round((basePrice * PRICE_TIERS[key]) / 100) * 100;
    const autoPrice = isBlank ? 0 : priceForTier(tier);
    const price = isBlank ? 0 : (pricingOverride === 'auto' ? autoPrice : priceForTier(pricingOverride));
    const pct = n => (n/total*100).toFixed(1)+'%';
    $('coverage').textContent=(inkCoverage*100).toFixed(1)+'%';
    $('coverageBar').style.width=Math.min(100,inkCoverage*100)+'%';
    $('occupiedArea').textContent=(occupancy*100).toFixed(1)+'%';
    $('inkDensity').textContent=(density*100).toFixed(1)+'%';
    $('cyan').textContent=pct(cSum); $('magenta').textContent=pct(mSum);
    $('yellow').textContent=pct(ySum); $('black').textContent=pct(kSum);
    $('cyanBar').style.width=Math.min(100,cSum/total*100)+'%';
    $('magentaBar').style.width=Math.min(100,mSum/total*100)+'%';
    $('yellowBar').style.width=Math.min(100,ySum/total*100)+'%';
    $('blackBar').style.width=Math.min(100,kSum/total*100)+'%';
    $('tierName').textContent=(isBlank?'Blank':TIER_LABELS[tier])+' · '+(isBlank?'No printable content':(pricingOverride==='auto'?'Automatic':'Manual override'))+' · '+(printMode==='photo'?'Photo paper':'Standard color');
    $('basePrice').textContent=money(basePrice);
    $('smallPrice').textContent=money(priceForTier('small'));
    $('mediumPrice').textContent=money(priceForTier('medium'));
    $('mediumLargePrice').textContent=money(priceForTier('medium-large'));
    $('largePrice').textContent=money(priceForTier('large'));
    $('fullPrice').textContent=money(priceForTier('full'));
    $('finalPrice').textContent=money(price);
    $('rawPrice').textContent=isBlank?'Blank page · no print charge':'Automatic estimate: '+money(autoPrice)+' · '+(pricingOverride==='auto'?'no override':'manual price selected');
    lastAnalysis={occupancy,density,inkCoverage,tier,autoPrice,price,isBlank};
    setStatus('Analyzed just now · live estimate enabled');
  }
  function addImage(image, name='Pasted image', src=null) {
    const maxW=canvas.width*.78, maxH=canvas.height*.78;
    const scale=Math.min(maxW/image.width,maxH/image.height,1);
    const w=Math.max(1,image.width*scale),h=Math.max(1,image.height*scale);
    const o={id:nextId++,image,name,src:src||image.src,x:(canvas.width-w)/2,y:(canvas.height-h)/2,w,h};
    objects.push(o); selectedId=o.id; draw(); setStatus('Image added · calculating page estimate');
  }
  function loadFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const url=URL.createObjectURL(file), img=new Image();
    img.onload=()=>{addImage(img,file.name,url);};
    img.onerror=()=>{URL.revokeObjectURL(url);setStatus('Could not load '+file.name);};
    img.src=url;
  }
  function canvasPoint(e) {
    const r=canvas.getBoundingClientRect();
    return {x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};
  }
  function hitTest(p) {
    for(let i=objects.length-1;i>=0;i--){
      const o=objects[i];
      if(p.x>=o.x && p.x<=o.x+o.w && p.y>=o.y && p.y<=o.y+o.h) return o;
    }
    return null;
  }
  canvas.addEventListener('pointerdown',e=>{
    const p=canvasPoint(e), o=getObject(selectedId);
    if(o){
      const hs=Math.max(14,canvas.width/55);
      if(p.x>=o.x+o.w-hs && p.y>=o.y+o.h-hs && p.x<=o.x+o.w+hs && p.y<=o.y+o.h+hs){
        drag={type:'resize',id:o.id,startX:p.x,startY:p.y,startW:o.w,startH:o.h,ratio:o.w/o.h}; canvas.setPointerCapture(e.pointerId); return;
      }
    }
    const hit=hitTest(p);
    if(hit){selectedId=hit.id;drag={type:'move',id:hit.id,lastX:p.x,lastY:p.y};canvas.setPointerCapture(e.pointerId);}
    else {selectedId=null;drag=null;}
    draw();
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag)return;
    const p=canvasPoint(e),o=getObject(drag.id); if(!o)return;
    if(drag.type==='move'){
      o.x=Math.max(0,Math.min(canvas.width-o.w,o.x+p.x-drag.lastX));
      o.y=Math.max(0,Math.min(canvas.height-o.h,o.y+p.y-drag.lastY));
      drag.lastX=p.x;drag.lastY=p.y;
    } else {
      const newW=Math.max(24,Math.min(canvas.width-o.x,drag.startW+(p.x-drag.startX)));
      const newH=newW/drag.ratio;
      const scale=Math.min(1,(canvas.height-o.y)/newH);
      o.w=newW*scale;o.h=newH*scale;
    }
    draw();
  });
  const stopDrag=()=>{drag=null;};
  canvas.addEventListener('pointerup',stopDrag);canvas.addEventListener('pointercancel',stopDrag);
  $('uploadBtn').addEventListener('click',()=>$('fileInput').click());
  $('fileInput').addEventListener('change',e=>{[...e.target.files].forEach(loadFile);e.target.value='';});
  document.addEventListener('paste',e=>{
    const items=[...(e.clipboardData?.items||[])];
    const imageItem=items.find(item=>item.type.startsWith('image/'));
    if(imageItem){const file=imageItem.getAsFile();if(file)loadFile(file);e.preventDefault();}
  });
  $('orientation').addEventListener('change',e=>{
    orientation=e.target.value;
    resizeCanvas();
  });
  $('deleteBtn').addEventListener('click',()=>{
    objects=objects.filter(o=>o.id!==selectedId);selectedId=null;draw();setStatus('Selected image removed');
  });
  function rotateSelected(direction) {
    const o=getObject(selectedId);if(!o)return;
    const oldW=o.w, oldH=o.h;
    const centerX=o.x+oldW/2, centerY=o.y+oldH/2;
    o.w=oldH;o.h=oldW;
    o.x=Math.max(0,Math.min(canvas.width-o.w,centerX-o.w/2));
    o.y=Math.max(0,Math.min(canvas.height-o.h,centerY-o.h/2));
    const temp=document.createElement('canvas');temp.width=o.image.height;temp.height=o.image.width;
    const t=temp.getContext('2d');
    t.translate(temp.width/2,temp.height/2);
    t.rotate(direction === 'clockwise' ? Math.PI/2 : -Math.PI/2);
    t.drawImage(o.image,-o.image.width/2,-o.image.height/2);
    const rotated=new Image();
    rotated.onload=()=>{o.image=rotated;draw();};
    rotated.src=temp.toDataURL();
  }
  $('rotateBtn').addEventListener('click',()=>rotateSelected('clockwise'));
  function fitSelectedToPage() {
    const o=getObject(selectedId);if(!o)return;
    const scale=Math.min(canvas.width*.9/o.image.width,canvas.height*.9/o.image.height);
    o.w=o.image.width*scale;o.h=o.image.height*scale;o.x=(canvas.width-o.w)/2;o.y=(canvas.height-o.h)/2;draw();
  }
  $('fitBtn').addEventListener('click',fitSelectedToPage);
  $('newPageBtn').addEventListener('click',()=>{
    if(objects.length&&!confirm('Clear all images from this page?'))return;
    objects.forEach(o=>{if(o.src&&o.src.startsWith('blob:'))URL.revokeObjectURL(o.src);});
    objects=[];selectedId=null;draw();setStatus('Page cleared');
  });
  $('analyzeBtn').addEventListener('click',analyze);
  $('pricingOverride').addEventListener('change',e=>{pricingOverride=e.target.value;analyze();});
  $('printMode').addEventListener('change',e=>{printMode=e.target.value;analyze();});
  $('exportBtn').addEventListener('click',()=>{
    const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height;
    const c=out.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,out.width,out.height);
    objects.forEach(o=>c.drawImage(o.image,o.x,o.y,o.w,o.h));
    const a=document.createElement('a');a.download='a4-print-layout.png';a.href=out.toDataURL('image/png');a.click();
  });
  const dropZone=$('dropZone'),overlay=$('dropOverlay');
  let dragDepth=0;
  document.addEventListener('dragenter',e=>{if(e.dataTransfer?.types.includes('Files')){dragDepth++;overlay.classList.add('show');}});
  document.addEventListener('dragleave',()=>{dragDepth=Math.max(0,dragDepth-1);if(!dragDepth)overlay.classList.remove('show');});
  document.addEventListener('dragover',e=>{if(e.dataTransfer?.types.includes('Files'))e.preventDefault();});
  document.addEventListener('drop',e=>{
    if([...e.dataTransfer.files].some(f=>f.type.startsWith('image/'))){e.preventDefault();[...e.dataTransfer.files].forEach(loadFile);}
    dragDepth=0;overlay.classList.remove('show');
  });
  $('themeToggle').addEventListener('click',()=>{
    const light=document.body.dataset.theme !== 'light';
    document.body.dataset.theme=light?'light':'dark';
    $('themeToggle').textContent=light?'☾ Dark mode':'☀ Light mode';
    $('themeToggle').setAttribute('aria-label',light?'Switch to dark theme':'Switch to light theme');
    $('themeToggle').setAttribute('aria-pressed',String(light));
  });
  document.addEventListener('keydown',e=>{
    const target=e.target;
    const typing=target && (target.isContentEditable || ['INPUT','TEXTAREA','SELECT'].includes(target.tagName));
    if(typing || e.altKey || e.ctrlKey || e.metaKey) return;
    if(e.key==='Delete'){
      if(getObject(selectedId)){
        e.preventDefault();
        objects=objects.filter(o=>o.id!==selectedId);selectedId=null;draw();setStatus('Selected image removed');
      }
    } else if(e.key.toLowerCase()==='f'){
      if(getObject(selectedId)){e.preventDefault();fitSelectedToPage();}
    } else if(e.key==='ArrowRight'){
      if(getObject(selectedId)){e.preventDefault();rotateSelected('clockwise');}
    } else if(e.key==='ArrowLeft'){
      if(getObject(selectedId)){e.preventDefault();rotateSelected('counterclockwise');}
    }
  });
  resizeCanvas(); analyze();
})();
