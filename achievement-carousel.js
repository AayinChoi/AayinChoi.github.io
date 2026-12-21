(() => {
  'use strict';
  function curveGeometry(center, cardWidth, viewportWidth, height, segments = 40) {
    const radius = cardWidth;
    const perspective = viewportWidth * 1.1;
    const half = cardWidth / 2;
    // Stop before the projected cylinder turns away and folds back over itself.
    const limit = Math.acos(radius / Math.hypot(perspective + radius, half)) - Math.atan2(half, perspective + radius) - 0.02;
    const maximum = half + radius * limit;
    function project(position) {
      const distance = Math.max(0, Math.abs(position) - half);
      const angle = Math.min(limit, distance / radius);
      const scale = perspective / (perspective + radius * (1 - Math.cos(angle)));
      const x = distance ? Math.sign(position) * (half + radius * Math.sin(angle)) * scale : position;
      const progress = angle / limit;
      return { x: viewportWidth / 2 + x, top: height * (1 - scale) / 2, scale, blur: 3.4 * progress ** 1.8, opacity: 1 - 0.18 * progress ** 1.5 };
    }
    const slices = [];
    for (let i = 0; i < segments; i++) {
      const from = center - half + i * cardWidth / segments;
      const to = from + cardWidth / segments;
      const a = Math.max(-maximum, from), b = Math.min(maximum, to);
      if (b <= a) { slices.push(null); continue; }
      const left = project(a), right = project(b), middle = project((a + b) / 2);
      slices.push({ x: left.x, width: right.x - left.x, sourceX: a - center + half, sourceWidth: b - a, top: middle.top, scale: middle.scale, blur: middle.blur, opacity: middle.opacity });
    }
    const start = Math.max(-maximum, center - half), end = Math.min(maximum, center + half);
    const top = [];
    if (end > start) for (let i = 0; i <= segments; i++) {
      const point = project(start + (end - start) * i / segments);
      top.push([point.x, point.top]);
    }
    const outline = [...top, ...top.slice().reverse().map(([x, y]) => [x, height - y])];
    return { slices, outline, maximum };
  }

  function initCarousel(section) {
    const viewport = section.querySelector('.dsc-sequence-viewport');
    const cards = [...viewport.querySelectorAll(':scope > .dsc-sequence-card')];
    const previous = section.querySelector('[data-sequence-step="-1"]');
    const next = section.querySelector('[data-sequence-step="1"]');
    const choices = [...section.querySelectorAll('[data-sequence-index]')];
    const status = section.querySelector('.dsc-sequence-status');
    let selected = Number(section.dataset.initialIndex || 1);
    let drag = null;
    let suppressClickUntil = 0;
    let scrollFrame = 0;
    let resizeFrame = 0;
    let lastWidth = 0;
    const curveLayer = document.createElement('div');
    curveLayer.className = 'dsc-curve-layer';
    curveLayer.setAttribute('aria-hidden', 'true');
    const surfaces = cards.map((card, index) => {
      const picture = document.createElement('div');
      picture.className = 'dsc-curve-picture';
      picture.inert = true;
      const destination = card.getAttribute('href');
      const hit = document.createElement(destination ? 'a' : 'div');
      hit.className = 'dsc-curve-target';
      hit.dataset.curveIndex = String(index);
      if (destination) {
        hit.setAttribute('href', destination);
        hit.setAttribute('draggable', 'false');
        hit.tabIndex = -1;
      }
      const slices = Array.from({ length: 40 }, () => {
        const clip = document.createElement('div');
        clip.className = 'dsc-curve-slice';
        const plane = document.createElement('div');
        plane.className = 'dsc-curve-plane';
        const copy = document.createElement('div');
        copy.className = card.className.replace(/\bis-selected\b/g, '') + ' dsc-curve-copy';
        copy.innerHTML = card.innerHTML;
        plane.append(copy); clip.append(plane); picture.append(clip);
        return { clip, plane, copy };
      });
      curveLayer.append(picture, hit);
      return { picture, hit, slices };
    });
    viewport.append(curveLayer);
    viewport.dataset.curved = 'true';

    function renderCurve() {
      const width = viewport.clientWidth, cardWidth = cards[0].offsetWidth, height = cards[0].offsetHeight;
      if (!width || !height) return;
      curveLayer.style.width = width + 'px';
      curveLayer.style.height = height + 'px';
      curveLayer.style.transform = 'translateX(' + viewport.scrollLeft + 'px)';
      const origin = viewport.getBoundingClientRect().left + width / 2;
      cards.forEach((card, index) => {
        const center = card.getBoundingClientRect().left + cardWidth / 2 - origin;
        const flat = Math.abs(center) < 0.75;
        card.classList.toggle('is-flat', flat);
        const surface = surfaces[index];
        surface.picture.hidden = surface.hit.hidden = flat;
        if (flat) return;
        const artwork = card.style.getPropertyValue('--course-crystal-art');
        if (artwork) surface.picture.style.setProperty('--course-crystal-art', artwork);
        const projectArtwork = card.style.getPropertyValue('--gallery-project-art');
        if (projectArtwork) surface.picture.style.setProperty('--gallery-project-art', projectArtwork);
        else surface.picture.style.removeProperty('--gallery-project-art');
        const geometry = curveGeometry(center, cardWidth, width, height);
        surface.hit.style.clipPath = geometry.outline.length ? 'polygon(' + geometry.outline.map(([x, y]) => x + 'px ' + y + 'px').join(',') + ')' : 'inset(100%)';
        geometry.slices.forEach((slice, i) => {
          const { clip, plane, copy } = surface.slices[i];
          clip.hidden = !slice;
          if (!slice) return;
          clip.style.left = slice.x + 'px';
          clip.style.width = slice.width + 0.7 + 'px';
          clip.style.height = height + 'px';
          clip.style.filter = 'blur(' + slice.blur + 'px)';
          clip.style.opacity = slice.opacity;
          plane.style.width = slice.sourceWidth + 'px';
          plane.style.height = height + 'px';
          plane.style.transform = 'translateY(' + slice.top + 'px) scale(' + (slice.width + 0.7) / slice.sourceWidth + ',' + slice.scale + ')';
          copy.style.width = cardWidth + 'px';
          copy.style.height = height + 'px';
          copy.style.left = -slice.sourceX + 'px';
        });
      });
    }

    const clamp = index => Math.max(0, Math.min(cards.length - 1, index));
    function targetFor(index) {
      const card = cards[index];
      return card.getBoundingClientRect().left - viewport.getBoundingClientRect().left + viewport.scrollLeft - (viewport.clientWidth - card.offsetWidth) / 2;
    }
    function nearest() {
      return cards.reduce((best, card, index) => Math.abs(targetFor(index) - viewport.scrollLeft) < Math.abs(targetFor(best) - viewport.scrollLeft) ? index : best, 0);
    }
    function select(index) {
      selected = clamp(index);
      cards.forEach((card, i) => {
        card.classList.toggle('is-selected', i === selected);
        if (i === selected) card.setAttribute('aria-current', 'true');
        else card.removeAttribute('aria-current');
      });
      choices.forEach((choice, i) => choice.setAttribute('aria-pressed', String(i === selected)));
      previous.disabled = selected === 0;
      next.disabled = selected === cards.length - 1;
      status.textContent = cards[selected].dataset.selectionLabel;
    }
    function go(index) {
      select(index);
      viewport.scrollLeft = targetFor(selected);
      renderCurve();
    }
    function size() {
      const width = viewport.clientWidth;
      if (!width) return;
      const galleryCards = section.classList.contains('portfolio-gallery') || section.dataset.cardSize === 'gallery';
      const portfolioGallery = section.classList.contains('portfolio-gallery');
      const cardWidth = portfolioGallery ? Math.min(490, width * 0.88) : width >= 1000 ? Math.min(560, Math.max(480, width * 0.43)) : Math.min(560, width * 0.88);
      const compactLayout = cardWidth < 440;
      const cardHeight = portfolioGallery ? (compactLayout ? '336px' : '264px') : compactLayout ? '350px' : galleryCards ? '280px' : '316px';
      viewport.style.setProperty('--dsc-card-width', cardWidth + 'px');
      viewport.style.setProperty('--dsc-card-gutter', (width - cardWidth) / 2 + 'px');
      viewport.style.setProperty('--dsc-card-height', cardHeight);
      viewport.dataset.compact = String(compactLayout);
      lastWidth = width;
      go(selected);
    }
    viewport.addEventListener('scroll', () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => { scrollFrame = 0; select(nearest()); renderCurve(); });
    }, { passive: true });
    viewport.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      drag = { id: event.pointerId, x: event.clientX, scroll: viewport.scrollLeft, index: selected, moved: false };
    });
    window.addEventListener('pointermove', event => {
      if (!drag || event.pointerId !== drag.id) return;
      const distance = event.clientX - drag.x;
      if (!drag.moved && Math.abs(distance) < 6) return;
      if (!drag.moved) {
        drag.moved = true;
        viewport.classList.add('is-dragging');
        viewport.setPointerCapture(event.pointerId);
      }
      event.preventDefault();
      viewport.scrollLeft = drag.scroll - distance;
    }, { passive: false });
    function endDrag(event) {
      if (!drag || event.pointerId !== drag.id) return;
      const completed = drag;
      drag = null;
      viewport.classList.remove('is-dragging');
      if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
      if (!completed.moved) return;
      suppressClickUntil = performance.now() + 350;
      let destination = nearest();
      const distance = event.clientX - completed.x;
      if (event.type !== 'pointercancel' && destination === completed.index && Math.abs(distance) > Math.min(60, cards[selected].offsetWidth * 0.15)) {
        destination = clamp(completed.index + (distance < 0 ? 1 : -1));
      }
      go(destination);
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    viewport.addEventListener('lostpointercapture', event => {
      if (drag && event.pointerId === drag.id) endDrag({ pointerId: event.pointerId, clientX: drag.x, type: 'pointercancel' });
    });
    viewport.addEventListener('click', event => {
      if (performance.now() < suppressClickUntil) { event.preventDefault(); event.stopImmediatePropagation(); return; }
      const hit = event.target.closest('[data-curve-index]');
      const card = hit ? cards[Number(hit.dataset.curveIndex)] : event.target.closest('.dsc-sequence-card');
      // Both the front face and curved hit area are real links. Preserve native
      // navigation, modifier clicks and open-in-new-tab behavior after a click.
      if (card && card.getAttribute('href')) return;
      if (card && (hit || cards.indexOf(card) !== selected)) { event.preventDefault(); go(cards.indexOf(card)); }
    }, true);
    viewport.addEventListener('focusin', event => {
      // Pointer clicks are selected on click; keyboard focus must also reveal its card.
      if (drag) return;
      const card = event.target.closest('.dsc-sequence-card');
      if (card) go(cards.indexOf(card));
    });
    viewport.addEventListener('keydown', event => {
      const destinations = { ArrowLeft: selected - 1, ArrowRight: selected + 1, Home: 0, End: cards.length - 1 };
      if (!(event.key in destinations)) return;
      event.preventDefault();
      go(destinations[event.key]);
      cards[selected].focus({ preventScroll: true });
    });
    previous.addEventListener('click', () => go(selected - 1));
    next.addEventListener('click', () => go(selected + 1));
    choices.forEach((choice, index) => choice.addEventListener('click', () => go(index)));
    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(entries => {
        if (Math.abs(entries[0].contentRect.width - lastWidth) < 0.5 || resizeFrame) return;
        resizeFrame = requestAnimationFrame(() => { resizeFrame = 0; size(); });
      });
      observer.observe(viewport);
    } else window.addEventListener('resize', size);
    if (typeof MutationObserver === 'function') {
      const artworkChanges = new MutationObserver(() => {
        if (scrollFrame) return;
        scrollFrame = requestAnimationFrame(() => { scrollFrame = 0; renderCurve(); });
      });
      cards.forEach(card => artworkChanges.observe(card, { attributes: true, attributeFilter: ['style'] }));
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(renderCurve);
    viewport.dataset.enhanced = 'true';
    section.querySelectorAll('.dsc-sequence-controls, .dsc-sequence-choices').forEach(element => { element.hidden = false; });
    size();
  }
  document.querySelectorAll('.achievement-carousel').forEach(initCarousel);
})();
