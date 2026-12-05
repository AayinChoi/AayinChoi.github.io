/* Black Chrome project and Black Crystal course surfaces; static artwork. */
(() => {
  'use strict';
  const courseCards = new Set(document.querySelectorAll('.academic-page #course-highlights .profile-milestone-course'));
  const cards = [...document.querySelectorAll('.academic-page #project-highlights .profile-project-palette'), ...courseCards];
  if (!cards.length) return;

  const courseWidth = 480;
  const courseHeight = 280;
  const width = 480;
  const height = 280;
  let frame;
  const active = new Set();
  const pending = new Set();
  const signatures = new WeakMap();

  function measureMasks(card, bounds) {
    const masks = [];
    card.querySelectorAll('.profile-milestone-title h3,.profile-milestone-score,.profile-milestone-context,.profile-project-output').forEach(element => {
      const range = document.createRange();
      range.selectNodeContents(element);
      Array.from(range.getClientRects()).forEach(rect => {
        if (rect.width > 0 && rect.height > 0) masks.push({
          left: (rect.left - bounds.left) / bounds.width * width - 3,
          right: (rect.right - bounds.left) / bounds.width * width + 3,
          top: (rect.top - bounds.top) / bounds.height * height - 3,
          bottom: (rect.bottom - bounds.top) / bounds.height * height + 3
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
    // Both course finishes match the latest approved Black Crystal preview.
    const face = ranked ? [227,220,207] : [214,216,222];
    const gold = alpha => `rgba(${edge.join(',')},${alpha * (ranked ? 1 : 0.72)})`;
    const pearl = alpha => `rgba(${face.join(',')},${alpha * (ranked ? 0.98 : 0.82)})`;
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
    // The approved Black Chrome curve and reflections at 100% strength.
    const white = alpha => `rgba(255,253,247,${Math.min(0.95,alpha)})`;
    const black = alpha => `rgba(0,0,0,${alpha})`;
    const gradient = context.createLinearGradient(270,0,500,0);
    [[0,black(0.65)],[0.35,white(0.025)],[0.55,white(0.7)],[0.6,black(0.8)],[0.75,white(0.16)],[1,black(0.2)]]
      .forEach(([position,color]) => gradient.addColorStop(position,color));
    context.beginPath();
    context.moveTo(370,-10);
    context.bezierCurveTo(520,110,260,180,325,300);
    context.lineTo(480,300);
    context.lineTo(480,-10);
    context.closePath();
    context.fillStyle = gradient;
    context.fill();
    context.beginPath();
    context.moveTo(370,-10);
    context.bezierCurveTo(520,110,260,180,325,300);
    context.strokeStyle = white(0.65);
    context.lineWidth = 1.1;
    context.stroke();

    if ('filter' in context) {
      context.save();
      context.globalCompositeOperation = 'destination-out';
      context.filter = 'blur(5px)';
      context.fillStyle = 'rgba(0,0,0,.92)';
      masks.forEach(mask => context.fillRect(mask.left - 1, mask.top - 1, mask.right - mask.left + 2, mask.bottom - mask.top + 2));
      context.restore();
    } else {
      const data = context.getImageData(0,0,width,height);
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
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
        const i = (y * width + x) * 4 + 3;
        data.data[i] = Math.round(data.data[i] * (1 - 0.92 * cover));
      }
      context.putImageData(data,0,0);
    }
    card.style.setProperty('--project-smoke-surface', `url("${canvas.toDataURL('image/png')}") center / 100% 100% no-repeat,#141416`);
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
