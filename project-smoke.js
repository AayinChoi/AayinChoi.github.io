/* Silk Drift: static project-card artwork, matching the selected first preview. */
(() => {
  'use strict';
  const cards = Array.from(document.querySelectorAll('.academic-page #project-highlights .profile-project-palette'));
  if (!cards.length) return;

  const palette = {"id":"silk-drift","name":"실크 드리프트","base":"#101215","white":"#fafbf6","curves":[{"p":[-0.1,0.9,0.17,0.45,0.55,1.3,1.12,0.68],"w":0.067,"a":0.19,"e":0.91,"flutter":0.005},{"p":[-0.08,1.06,0.36,0.48,0.63,1.05,1.08,0.58],"w":0.025,"a":0.11,"e":0.58},{"p":[0.95,1.1,0.55,0.42,1.25,0.45,0.9,-0.12],"w":0.035,"a":0.1,"e":0.52,"flutter":0.012}]};
  const width = 400;
  const height = 250;
  let field;
  let frame;
  const active = new Set();
  const pending = new Set();
  const signatures = new WeakMap();

  function makeWhiteSmoke(palette,width,height,variation=0) {
  const field=new Float32Array(width*height);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  palette.curves.forEach((curve,curveIndex)=>{
    const layer=new Float32Array(width*height);
    const stamp=(cx,cy,radius,opacity)=>{
      const reach=Math.max(2,radius*2.8),r2=radius*radius*2;
      const x0=Math.max(0,Math.floor(cx-reach)),x1=Math.min(width-1,Math.ceil(cx+reach));
      const y0=Math.max(0,Math.floor(cy-reach)),y1=Math.min(height-1,Math.ceil(cy+reach));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const dx=x-cx,dy=y-cy;
        const a=opacity*Math.exp(-(dx*dx+dy*dy)/r2);
        const index=y*width+x;
        if(a>layer[index])layer[index]=a;
      }
    };
    const p=curve.p,steps=400;
    for(let k=0;k<=steps;k++) {
      const t=k/steps,s=1-t;
      let x=(s*s*s*p[0]+3*s*s*t*p[2]+3*s*t*t*p[4]+t*t*t*p[6])*width;
      let y=(s*s*s*p[1]+3*s*s*t*p[3]+3*s*t*t*p[5]+t*t*t*p[7])*height;
      const dx=(3*s*s*(p[2]-p[0])+6*s*t*(p[4]-p[2])+3*t*t*(p[6]-p[4]))*width;
      const dy=(3*s*s*(p[3]-p[1])+6*s*t*(p[5]-p[3])+3*t*t*(p[7]-p[5]))*height;
      const length=Math.hypot(dx,dy)||1,nx=-dy/length,ny=dx/length;
      const phase=curveIndex*1.37+variation*.73;
      const flutter=Math.sin(t*14+phase)*(curve.flutter||0)*height;
      x+=nx*flutter;y+=ny*flutter;
      const widthAt=curve.w*height*(.38+.62*Math.pow(Math.sin(Math.PI*t),2))*(1+.14*Math.sin(t*19+phase));
      const fade=Math.pow(Math.sin(Math.PI*(.08+t*.84)),.35);
      stamp(x,y,Math.max(1,widthAt),curve.a*2.25*fade);
      stamp(x+nx*widthAt*.45,y+ny*widthAt*.45,Math.max(1,widthAt*.48),curve.a*1.7*fade);
      const edgeX=x+nx*widthAt*.78,edgeY=y+ny*widthAt*.78;
      stamp(edgeX,edgeY,Math.max(1.1,widthAt*.22),curve.e*fade);
      stamp(edgeX,edgeY,Math.max(1.7,widthAt*.38),curve.e*.3*fade);
    }
    for(let i=0;i<field.length;i++)field[i]=1-(1-field[i])*(1-layer[i]);
  });
  return field;
}

function colorWhiteSmoke(field,palette,width,height,masks=[],strength=1) {
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  const base=rgb(palette.base),white=rgb(palette.white);
  const pixels=new Uint8ClampedArray(width*height*4);
  const linear=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);};
  for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
    const i=y*width+x;
    const a=Math.min(1,field[i]*strength);
    let color=base.map((v,c)=>Math.round(v+(white[c]-v)*a));
    let cover=0;
    for(const m of masks) {
      const dx=Math.max(m.left-x,0,x-m.right),dy=Math.max(m.top-y,0,y-m.bottom);
      const d=Math.hypot(dx,dy);
      if(d<6){const q=d/6;cover=Math.max(cover,1-q*q*(3-2*q));}
    }
    const luminance=.2126*linear(color[0])+.7152*linear(color[1])+.0722*linear(color[2]);
    if(cover>0&&luminance>.105){
      const scale=Math.pow(.105/luminance,.48);
      color=color.map(v=>Math.round(v*(1-cover+cover*scale)));
    }
    const j=i*4;
    pixels[j]=color[0];pixels[j+1]=color[1];pixels[j+2]=color[2];pixels[j+3]=255;
  }
  return pixels;
}


  function measureMasks(card, bounds) {
    const masks = [];
    card.querySelectorAll('.profile-milestone-title h3,.profile-milestone-score,.profile-milestone-context,.profile-project-output').forEach(element => {
      const range = document.createRange();
      range.selectNodeContents(element);
      Array.from(range.getClientRects()).forEach(rect => {
        if (rect.width > 0 && rect.height > 0) masks.push({
          left: (rect.left - bounds.left) / bounds.width * width - 1,
          right: (rect.right - bounds.left) / bounds.width * width + 1,
          top: (rect.top - bounds.top) / bounds.height * height - 1,
          bottom: (rect.bottom - bounds.top) / bounds.height * height + 1
        });
      });
    });
    return masks;
  }

  function paint(card) {
    const bounds = card.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const masks = measureMasks(card, bounds);
    const signature = [bounds.width, bounds.height, ...masks.flatMap(mask => [mask.left, mask.right, mask.top, mask.bottom])]
      .map(value => Math.round(value * 100)).join(',');
    if (signatures.get(card) === signature) return;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return;
    if (!field) field = makeWhiteSmoke(palette, width, height);
    const pixels = colorWhiteSmoke(field, palette, width, height, masks, 1);
    const data = context.createImageData(width, height);
    data.data.set(pixels);
    context.putImageData(data, 0, 0);
    card.style.setProperty('--project-smoke-surface', `url("${canvas.toDataURL('image/png')}") center / 100% 100% no-repeat,${palette.base}`);
    signatures.set(card, signature);
  }

  function schedule(card) {
    if (!active.has(card)) return;
    pending.add(card);
    if (frame !== undefined) return;
    frame = requestAnimationFrame(() => {
      frame = undefined;
      pending.forEach(paint);
      pending.clear();
    });
  }

  if (typeof ResizeObserver === 'function') {
    const resize = new ResizeObserver(entries => entries.forEach(entry => schedule(entry.target)));
    cards.forEach(card => resize.observe(card));
  } else {
    window.addEventListener('resize', () => active.forEach(schedule), {passive: true});
  }

  if (typeof IntersectionObserver === 'function') {
    const visibility = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        active.add(entry.target);
        schedule(entry.target);
        visibility.unobserve(entry.target);
      });
    }, {rootMargin: '320px'});
    cards.forEach(card => visibility.observe(card));
  } else {
    cards.forEach(card => { active.add(card); schedule(card); });
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => active.forEach(schedule));
  }
  window.addEventListener('pageshow', () => active.forEach(schedule));
})();
