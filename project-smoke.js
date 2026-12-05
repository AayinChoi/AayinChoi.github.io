/* Porcelain Veil projects and Black Crystal course surfaces; static artwork. */
(() => {
  'use strict';
  const courseCards = new Set(document.querySelectorAll('.academic-page #course-highlights .profile-milestone-course'));
  const cards = [...document.querySelectorAll('.academic-page #project-highlights .profile-project-palette'), ...courseCards];
  if (!cards.length) return;

  const palette = {"id":"porcelain-veil","name":"포슬린 베일","base":"#141416","white":"#fffdf7","curves":[{"p":[0.17,1.23,0.4,0.33,0.91,1.27,1.18,0.58],"w":0.13,"a":0.22,"e":0.86,"flutter":0.002},{"p":[0.3,1.16,0.45,0.57,0.87,1.11,1.13,0.71],"w":0.058,"a":0.11,"e":0.53},{"p":[1.13,0.76,0.68,0.22,1.17,0.3,0.97,-0.12],"w":0.032,"a":0.08,"e":0.42}]};
  const courseWidth = 480;
  const courseHeight = 280;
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
    const ranked = card.classList.contains('profile-record-distinction');
    const signature = ['black-crystal', ranked, bounds.width, bounds.height, ...masks.flatMap(mask => [mask.left, mask.right, mask.top, mask.bottom])]
      .map(value => typeof value === 'number' ? Math.round(value * 100) : value).join(',');
    if (signatures.get(card) === signature) return;

    const canvas = document.createElement('canvas');
    canvas.width = courseWidth;
    canvas.height = courseHeight;
    const context = canvas.getContext('2d');
    if (!context) return;
    const edge = ranked ? [222,201,156] : [193,198,208];
    // First place keeps the original crystal face; ordinary uses the refined platinum face.
    const face = ranked ? [224,216,231] : [214,216,222];
    const gold = alpha => `rgba(${edge.join(',')},${alpha * (ranked ? 1 : 0.72)})`;
    const pearl = alpha => `rgba(${face.join(',')},${alpha * (ranked ? 1 : 0.82)})`;
    const black = alpha => `rgba(0,0,0,${alpha})`;
    const gradient = (x1,y1,x2,y2,stops) => {
      const value = context.createLinearGradient(x1,y1,x2,y2);
      stops.forEach(([position,color]) => value.addColorStop(position,color));
      return value;
    };
    const polygon = (points,fill) => {
      context.beginPath();
      points.forEach(([x,y],index) => index ? context.lineTo(x,y) : context.moveTo(x,y));
      context.closePath();
      context.fillStyle = fill;
      context.fill();
    };
    const line = (points,color) => {
      context.beginPath();
      points.forEach(([x,y],index) => index ? context.lineTo(x,y) : context.moveTo(x,y));
      context.strokeStyle = color;
      context.lineWidth = 0.8;
      context.stroke();
    };
    polygon([[252,0],[480,0],[480,280]],gradient(260,0,480,240,[[0,pearl(0.02)],[0.6,pearl(0.2)],[1,black(0.5)]]));
    polygon([[252,0],[480,280],[348,280]],gradient(250,0,380,280,[[0,black(0.7)],[0.55,gold(0.11)],[1,black(0.15)]]));
    polygon([[252,0],[348,280],[195,280]],gradient(220,40,350,250,[[0,black(0.2)],[1,pearl(0.07)]]));
    line([[252,0],[348,280]],gold(0.32));
    line([[252,0],[480,280]],pearl(0.17));

    if ('filter' in context) {
      context.save();
      context.globalCompositeOperation = 'destination-out';
      context.filter = 'blur(5px)';
      context.fillStyle = 'rgba(0,0,0,0.9)';
      masks.forEach(mask => context.fillRect(mask.left - 1, mask.top - 1, mask.right - mask.left + 2, mask.bottom - mask.top + 2));
      context.restore();
    } else {
      const data = context.getImageData(0,0,courseWidth,courseHeight);
      for (let y = 0; y < courseHeight; y++) for (let x = 0; x < courseWidth; x++) {
        let cover = 0;
        for (const mask of masks) {
          const dx = Math.max(mask.left - x, 0, x - mask.right);
          const dy = Math.max(mask.top - y, 0, y - mask.bottom);
          const distance = Math.hypot(dx,dy);
          if (distance < 9) {
            const q = distance / 9;
            cover = Math.max(cover,1 - q * q * (3 - 2 * q));
          }
        }
        const i = (y * courseWidth + x) * 4 + 3;
        data.data[i] = Math.round(data.data[i] * (1 - 0.9 * cover));
      }
      context.putImageData(data,0,0);
    }
    card.style.setProperty('--course-crystal-art', `url("${canvas.toDataURL('image/png')}") center / 100% 100% no-repeat`);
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
