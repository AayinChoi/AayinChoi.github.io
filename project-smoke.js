/* Black Chrome project and Black Crystal course surfaces; static artwork. */
(() => {
  'use strict';
  const courseCards = new Set(document.querySelectorAll('.academic-page .academic-highlights .profile-milestone-course, .dsc-record-page .dsc-sequence-viewport > .dsc-sequence-card, .portfolio-highlights .dsc-sequence-viewport > .dsc-sequence-card:not(.gallery-project-surface)'));
  const cards = [...document.querySelectorAll('.academic-page :is(#project-highlights,#aerospace-highlights) .profile-project-palette'), ...courseCards];
  if (!cards.length) return;

  const courseWidth = 480;
  const courseHeight = 280;
  const width = 480;
  const height = 280;
  let frame;
  const active = new Set();
  const pending = new Set();
  const signatures = new WeakMap();

  function paintPorcelain(card, course) {
    const bounds = card.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const masks = [];
    card.querySelectorAll('.profile-milestone-title h3,.profile-milestone-score,.profile-milestone-context,.profile-project-output,.profile-course-meta').forEach(element => {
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
    const ranked = card.classList.contains('profile-record-distinction');
    const signature = ['porcelain', course, ranked, bounds.width, bounds.height, ...masks.flatMap(mask => [mask.left,mask.right,mask.top,mask.bottom])].join(',');
    if (signatures.get(card) === signature) return;
    const edge = course ? (ranked ? '#dec99c' : '#c1c6d0') : (ranked ? '#725422' : '#a5afbb');
    const ink = course ? (ranked ? '#e3dccf' : '#d6d8de') : '#455365';
    const edgeStrength = ranked ? 1 : 0.72;
    const faceStrength = ranked ? 0.98 : 0.82;
    const clearText = masks.map(mask => `<rect x="${mask.left-1}" y="${mask.top-1}" width="${mask.right-mask.left+2}" height="${mask.bottom-mask.top+2}" fill="#000" opacity="0.92" filter="url(#text-blur)"/>`).join('');
    const art = course ? `
      <defs>
        <linearGradient id="face-a" gradientUnits="userSpaceOnUse" x1="260" y1="0" x2="480" y2="240"><stop offset="0" stop-color="${ink}" stop-opacity="${0.02*faceStrength}"/><stop offset="0.6" stop-color="${ink}" stop-opacity="${0.2*faceStrength}"/><stop offset="1" stop-color="#000" stop-opacity="0.5"/></linearGradient>
        <linearGradient id="face-b" gradientUnits="userSpaceOnUse" x1="250" y1="0" x2="380" y2="280"><stop offset="0" stop-color="#000" stop-opacity="0.7"/><stop offset="0.55" stop-color="${edge}" stop-opacity="${0.11*edgeStrength}"/><stop offset="1" stop-color="#000" stop-opacity="0.15"/></linearGradient>
        <linearGradient id="face-c" gradientUnits="userSpaceOnUse" x1="220" y1="40" x2="350" y2="250"><stop offset="0" stop-color="#000" stop-opacity="0.2"/><stop offset="1" stop-color="${ink}" stop-opacity="${0.07*faceStrength}"/></linearGradient>
      </defs>
      <path d="M252 0 L480 0 L480 280 Z" fill="url(#face-a)"/><path d="M252 0 L480 280 L348 280 Z" fill="url(#face-b)"/><path d="M252 0 L348 280 L195 280 Z" fill="url(#face-c)"/>
      <path d="M252 0 L348 280" fill="none" stroke="${edge}" stroke-opacity="${0.32*edgeStrength}" stroke-width="0.8"/><path d="M252 0 L480 280" fill="none" stroke="${ink}" stroke-opacity="${0.17*faceStrength}" stroke-width="0.8"/>` : `
      <defs><linearGradient id="chrome" gradientUnits="userSpaceOnUse" x1="270" y1="0" x2="500" y2="0"><stop offset="0" stop-color="${ink}" stop-opacity="0.03"/><stop offset="0.35" stop-color="${ink}" stop-opacity="0.025"/><stop offset="0.55" stop-color="${ink}" stop-opacity="0.18"/><stop offset="0.6" stop-color="${ink}" stop-opacity="0.12"/><stop offset="0.75" stop-color="${ink}" stop-opacity="0.16"/><stop offset="1" stop-color="${ink}" stop-opacity="0.03"/></linearGradient></defs>
      <path d="M370 -10 C520 110 260 180 325 300 L480 300 L480 -10 Z" fill="url(#chrome)"/><path d="M370 -10 C520 110 260 180 325 300" fill="none" stroke="${ink}" stroke-opacity="0.32" stroke-width="1.1"/>
      <path d="M428 0 L480 0 L480 280 L354 280 Z" fill="${edge}" fill-opacity="0.075"/><path d="M428 0 L354 280" fill="none" stroke="${edge}" stroke-opacity="0.32" stroke-width="0.9"/>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="280" viewBox="0 0 480 280" preserveAspectRatio="none" shape-rendering="geometricPrecision" color-interpolation="sRGB"><defs><filter id="text-blur" filterUnits="userSpaceOnUse" x="-30" y="-30" width="540" height="340" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="5"/></filter><mask id="text-clear" maskUnits="userSpaceOnUse" x="0" y="0" width="480" height="280" style="mask-type:luminance"><rect width="480" height="280" fill="#fff"/>${clearText}</mask></defs><g mask="url(#text-clear)">${art}</g></svg>`;
    const surface = `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / 100% 100% no-repeat`;
    card.style.setProperty(course ? '--course-crystal-art' : '--project-smoke-surface', course ? surface : `${surface},linear-gradient(135deg,#e8edf1,#dce2e8)`);
    signatures.set(card, signature);
  }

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
    if (document.documentElement.dataset.theme === 'light') {
      paintPorcelain(card, true);
      return;
    }
    const bounds = card.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const masks = [];
    card.querySelectorAll('.profile-milestone-title h3,.profile-milestone-score,.profile-milestone-context,.profile-course-meta').forEach(element => {
      // Block-level qualifiers must not clear an entire paragraph-width strip.
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        if (!node.textContent.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        Array.from(range.getClientRects()).forEach(rect => {
          if (rect.width > 0 && rect.height > 0) masks.push({
            left: (rect.left - bounds.left) / bounds.width * courseWidth - 3,
            right: (rect.right - bounds.left) / bounds.width * courseWidth + 3,
            top: (rect.top - bounds.top) / bounds.height * courseHeight - 3,
            bottom: (rect.bottom - bounds.top) / bounds.height * courseHeight + 3
          });
        });
      }
    });
    const ranked = card.classList.contains('profile-record-distinction');
    const restrainedRecord = ['dsc-sequence-i', 'dsc-sequence-iii'].includes(card.id);
    const goldArtwork = ranked && !card.closest('.portfolio-highlights') && !restrainedRecord;
    const signature = ['black-crystal', ranked, goldArtwork, bounds.width, bounds.height, ...masks.flatMap(mask => [mask.left, mask.right, mask.top, mask.bottom])]
      .map(value => typeof value === 'number' ? Math.round(value * 100) : value).join(',');
    if (signatures.get(card) === signature) return;

    const canvas = document.createElement('canvas');
    canvas.width = courseWidth;
    canvas.height = courseHeight;
    const context = canvas.getContext('2d');
    if (!context) return;
    const edge = goldArtwork ? [222,201,156] : [193,198,208];
    // Both course finishes match the latest approved Black Crystal preview.
    const face = goldArtwork ? [227,220,207] : [214,216,222];
    const gold = alpha => `rgba(${edge.join(',')},${alpha * (goldArtwork ? 1 : 0.72)})`;
    const pearl = alpha => `rgba(${face.join(',')},${alpha * (goldArtwork ? 0.98 : 0.82)})`;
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
    if (document.documentElement.dataset.theme === 'light') {
      paintPorcelain(card, false);
      return;
    }
    const bounds = card.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const masks = measureMasks(card, bounds);
    const ranked = card.classList.contains('profile-record-distinction');
    const prismColor = ranked ? 'rgb(213,190,140)' : 'rgb(199,207,221)';
    const signature = [ranked ? 1 : 0, bounds.width, bounds.height, ...masks.flatMap(mask => [mask.left, mask.right, mask.top, mask.bottom])]
      .map(value => Math.round(value * 100)).join(',');
    if (signatures.get(card) === signature) return;

    // Keep the approved artwork as vectors, so curves stay sharp at any screen density.
    const clearText = masks.map(mask =>
      `<rect x="${mask.left - 1}" y="${mask.top - 1}" width="${mask.right - mask.left + 2}" height="${mask.bottom - mask.top + 2}" fill="#000" opacity="0.92" filter="url(#text-blur)"/>`
    ).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" shape-rendering="geometricPrecision" color-interpolation="sRGB">
      <defs>
        <linearGradient id="chrome" gradientUnits="userSpaceOnUse" x1="270" y1="0" x2="500" y2="0">
          <stop offset="0" stop-color="#000" stop-opacity="0.65"/>
          <stop offset="0.35" stop-color="#fffdf7" stop-opacity="0.025"/>
          <stop offset="0.55" stop-color="#fffdf7" stop-opacity="0.7"/>
          <stop offset="0.6" stop-color="#000" stop-opacity="0.8"/>
          <stop offset="0.75" stop-color="#fffdf7" stop-opacity="0.16"/>
          <stop offset="1" stop-color="#000" stop-opacity="0.2"/>
        </linearGradient>
        <filter id="text-blur" filterUnits="userSpaceOnUse" x="-30" y="-30" width="540" height="340" color-interpolation-filters="sRGB">
          <feGaussianBlur stdDeviation="5"/>
        </filter>
        <mask id="text-clear" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}" style="mask-type:luminance">
          <rect width="${width}" height="${height}" fill="#fff"/>
          ${clearText}
        </mask>
      </defs>
      <g mask="url(#text-clear)">
        <path d="M370 -10 C520 110 260 180 325 300 L480 300 L480 -10 Z" fill="url(#chrome)"/>
        <path d="M370 -10 C520 110 260 180 325 300" fill="none" stroke="#fffdf7" stroke-opacity="0.65" stroke-width="1.1"/>
        <path d="M428 0 L480 0 L480 280 L354 280 Z" fill="${prismColor}" fill-opacity="0.075"/>
        <path d="M428 0 L354 280" fill="none" stroke="${prismColor}" stroke-opacity="0.32" stroke-width="0.9"/>
      </g>
    </svg>`;
    card.style.setProperty('--project-smoke-surface', `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / 100% 100% no-repeat,var(--project-smoke-base,#141416)`);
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
  if (typeof MutationObserver === 'function') {
    const themeChanges = new MutationObserver(() => active.forEach(schedule));
    themeChanges.observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  }
})();
