/* Porcelain Veil projects and Porcelain Echo course overlays; static artwork. */
(() => {
  'use strict';
  const courseCards = new Set(document.querySelectorAll('.academic-page #course-highlights .profile-milestone-course'));
  const cards = [...document.querySelectorAll('.academic-page #project-highlights .profile-project-palette'), ...courseCards];
  if (!cards.length) return;

  const palette = {"id":"porcelain-veil","name":"포슬린 베일","base":"#141416","white":"#fffdf7","curves":[{"p":[0.17,1.23,0.4,0.33,0.91,1.27,1.18,0.58],"w":0.13,"a":0.22,"e":0.86,"flutter":0.002},{"p":[0.3,1.16,0.45,0.57,0.87,1.11,1.13,0.71],"w":0.058,"a":0.11,"e":0.53},{"p":[1.13,0.76,0.68,0.22,1.17,0.3,0.97,-0.12],"w":0.032,"a":0.08,"e":0.42}]};
  const coursePalette = {id: 'porcelain-echo', curves: [
    {p: [-0.1,1.14,0.21,0.58,0.61,1.27,1.14,0.66], w: 0.115, a: 0.17, e: 0.64},
    {p: [0.14,1.2,0.43,0.75,0.9,1.02,1.12,0.59], w: 0.039, a: 0.08, e: 0.43},
    {p: [1.12,0.45,0.96,0.13,1.13,0.04,0.98,-0.18], w: 0.041, a: 0.06, e: 0.3}
  ]};
  const courseWidth = 480;
  const courseHeight = 280;
  let courseField;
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

  function paintCourse(card) {
    const bounds = card.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const masks = [];
    card.querySelectorAll('.profile-milestone-title h3,.profile-milestone-score,.profile-milestone-context,.profile-course-meta').forEach(element => {
      const range = document.createRange();
      range.selectNodeContents(element);
      Array.from(range.getClientRects()).forEach(rect => {
        if (rect.width > 0 && rect.height > 0) masks.push({
          left: (rect.left - bounds.left) / bounds.width * courseWidth - 3,
          right: (rect.right - bounds.left) / bounds.width * courseWidth + 3,
          top: (rect.top - bounds.top) / bounds.height * courseHeight - 3,
          bottom: (rect.bottom - bounds.top) / bounds.height * courseHeight + 3
        });
      });
    });
    const signature = ['course', bounds.width, bounds.height, ...masks.flatMap(mask => [mask.left, mask.right, mask.top, mask.bottom])]
      .map(value => typeof value === 'number' ? Math.round(value * 100) : value).join(',');
    if (signatures.get(card) === signature) return;

    const canvas = document.createElement('canvas');
    canvas.width = courseWidth;
    canvas.height = courseHeight;
    const context = canvas.getContext('2d');
    if (!context) return;
    if (!courseField) courseField = makeWhiteSmoke(coursePalette, courseWidth, courseHeight);
    const data = context.createImageData(courseWidth, courseHeight);
    for (let y = 0; y < courseHeight; y++) for (let x = 0; x < courseWidth; x++) {
      let cover = 0;
      for (const mask of masks) {
        const dx = Math.max(mask.left - x, 0, x - mask.right);
        const dy = Math.max(mask.top - y, 0, y - mask.bottom);
        const distance = Math.hypot(dx, dy);
        if (distance < 9) {
          const q = distance / 9;
          cover = Math.max(cover, 1 - q * q * (3 - 2 * q));
        }
      }
      const alpha = Math.min(0.45, courseField[y * courseWidth + x] * 0.32) * (1 - 0.86 * cover);
      const i = (y * courseWidth + x) * 4;
      data.data[i] = 198;
      data.data[i + 1] = 204;
      data.data[i + 2] = 222;
      data.data[i + 3] = Math.round(255 * alpha);
    }
    context.putImageData(data, 0, 0);
    card.style.setProperty('--course-echo-pattern', `url("${canvas.toDataURL('image/png')}") center / 100% 100% no-repeat`);
    signatures.set(card, signature);
  }

  function paint(card) {
    if (courseCards.has(card)) {
      paintCourse(card);
      return;
    }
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
