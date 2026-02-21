/* Vanilla deck renderer — content-driven */
(async function () {
  const stage = document.getElementById('stage');
  const deckTitle = document.getElementById('deckTitle');
  const slideLabel = document.getElementById('slideLabel');
  const progressBar = document.getElementById('progressBar');
  const modePill = document.getElementById('modePill');

  let deck = null;
  let slideEls = [];
  let idx = 0;

  function clamp(n, a, b){ return Math.max(a, Math.min(b, n)); }

  function setCompactMode(){
    // Threshold tuned for common 13-14" laptops + browser chrome
    const compact = window.innerHeight < 720 || window.matchMedia('(max-height: 720px)').matches;
    document.body.classList.toggle('compact', compact);
    modePill.textContent = compact ? 'Compact' : 'Standard';
  }

  function iconCheck(){
    return `
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M20 7L10.5 16.5L4 10" stroke="rgba(19,64,140,0.9)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
  }

  function iconNote(){
    return `
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M8 4h8a2 2 0 0 1 2 2v12l-4-2H8a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" stroke="rgba(19,64,140,0.85)" stroke-width="2" stroke-linejoin="round"/>
      </svg>`;
  }

  function el(tag, className, html){
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (html !== undefined) node.innerHTML = html;
    return node;
  }

  function renderBullets(items){
    if (!items || !items.length) return null;
    const ul = el('ul', 'bullets');
    items.forEach((t) => {
      const li = el('li', 'bullet');
      li.appendChild(el('div', 'bulletMark', iconCheck()));
      li.appendChild(el('div', 'bulletText', escapeHtml(t)));
      ul.appendChild(li);
    });
    return ul;
  }

  function escapeHtml(str){
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function slideBadge(type, n, total){
    const nice =
      type === 'title' ? 'Intro' :
      type === 'section' ? 'Section' :
      type === 'beforeAfter' ? 'Compare' :
      type === 'closing' ? 'Close' : 'Slide';
    return `
      <div class="badge"><span class="dot"></span>${nice} • ${n}/${total}</div>
    `;
  }

  function renderSlide(s, n, total){
    const wrap = el('section', 'slide');
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-roledescription', 'slide');

    const inner = el('div', 'slideInner');
    inner.appendChild(el('div', 'eyebrow', slideBadge(s.type, n, total)));

    const h = el('h1', 'headline', escapeHtml(s.headline || ''));
    inner.appendChild(h);

    if (s.subheadline){
      inner.appendChild(el('p', 'subheadline', escapeHtml(s.subheadline)));
    }

    // Main layout
    const main = el('div', 'grid');

    if (s.type === 'beforeAfter'){
      const left = el('div', 'card');
      left.appendChild(el('h2', 'cardTitle', escapeHtml(s.left?.title || 'Before')));
      const lb = renderBullets(s.left?.bullets || []);
      if (lb) left.appendChild(lb);

      const right = el('div', 'card');
      right.appendChild(el('h2', 'cardTitle', escapeHtml(s.right?.title || 'After')));
      const rb = renderBullets(s.right?.bullets || []);
      if (rb) right.appendChild(rb);

      main.appendChild(left);
      main.appendChild(right);
      inner.appendChild(main);
    } else {
      const primary = el('div', 'card');
      primary.appendChild(el('h2', 'cardTitle', escapeHtml(titleForType(s.type))));
      const b = renderBullets(s.bullets || []);
      if (b) primary.appendChild(b);

      // Secondary flourish card (illustration-like)
      const secondary = el('div', 'card');
      secondary.appendChild(el('h2', 'cardTitle', 'Blueprint'));
      secondary.appendChild(illustrationPanel(s));
      main.appendChild(primary);
      main.appendChild(secondary);
      inner.appendChild(main);
    }

    if (s.note){
      const note = el('div', 'note');
      note.appendChild(el('div', 'noteIcon', iconNote()));
      note.appendChild(el('div', '', escapeHtml(s.note)));
      inner.appendChild(note);
    }

    wrap.appendChild(inner);
    return wrap;
  }

  function titleForType(type){
    if (type === 'title') return 'Overview';
    if (type === 'closing') return 'Wrap-up';
    if (type === 'section') return 'Focus';
    return 'Key points';
  }

  function illustrationPanel(s){
    // Purely decorative, but content-aware
    const box = el('div', '');
    box.style.display = 'grid';
    box.style.gridTemplateRows = 'auto 1fr';
    box.style.gap = '14px';
    box.style.minHeight = '0';

    const mini = el('div', '');
    mini.style.display = 'flex';
    mini.style.gap = '10px';
    mini.style.flexWrap = 'wrap';

    const pills = [
      s.type === 'title' ? 'Palette' : 'Layout',
      'Cards',
      'Hierarchy',
      'Responsive'
    ];
    pills.forEach(p => {
      const node = el('span', 'pill', escapeHtml(p));
      mini.appendChild(node);
    });
    box.appendChild(mini);

    const canvas = el('div', '');
    canvas.style.border = '1px solid rgba(19,64,140,0.16)';
    canvas.style.borderRadius = '18px';
    canvas.style.background = 'radial-gradient(420px 200px at 18% 22%, rgba(43,108,255,0.16), transparent 65%), rgba(255,255,255,0.62)';
    canvas.style.position = 'relative';
    canvas.style.overflow = 'hidden';
    canvas.style.minHeight = '0';
    canvas.style.flex = '1 1 auto';

    // Bars + nodes
    const bar = el('div','');
    bar.style.position = 'absolute';
    bar.style.left = '18px';
    bar.style.right = '18px';
    bar.style.top = '18px';
    bar.style.height = '10px';
    bar.style.borderRadius = '999px';
    bar.style.background = 'linear-gradient(90deg, rgba(43,108,255,0.95), rgba(19,64,140,0.92))';
    bar.style.opacity = '0.9';
    canvas.appendChild(bar);

    const grid = el('div','');
    grid.style.position='absolute';
    grid.style.inset='44px 18px 18px 18px';
    grid.style.display='grid';
    grid.style.gridTemplateColumns='1fr 1fr';
    grid.style.gap='12px';

    for (let i=0;i<4;i++){
      const cell = el('div','');
      cell.style.border = '1px dashed rgba(19,64,140,0.22)';
      cell.style.borderRadius = '14px';
      cell.style.background = 'rgba(255,255,255,0.55)';
      cell.style.display = 'flex';
      cell.style.alignItems = 'center';
      cell.style.justifyContent = 'center';
      cell.style.color = 'rgba(11,18,32,0.70)';
      cell.style.fontWeight = '650';
      cell.style.letterSpacing = '-0.01em';
      cell.style.fontSize = '13px';
      cell.textContent = ['Clarity','Contrast','Focus','Polish'][i];
      grid.appendChild(cell);
    }
    canvas.appendChild(grid);

    box.appendChild(canvas);
    return box;
  }

  function mount(){
    stage.innerHTML = '';
    slideEls = deck.slides.map((s, i) => renderSlide(s, i+1, deck.slides.length));
    slideEls.forEach(node => stage.appendChild(node));
    deckTitle.textContent = deck.meta?.title || 'Deck';
    idx = clamp(idx, 0, slideEls.length - 1);
    update();
  }

  function update(){
    slideEls.forEach((node, i) => {
      node.classList.toggle('isActive', i === idx);
      node.classList.toggle('isPrev', i < idx);
    });
    const total = slideEls.length;
    slideLabel.textContent = `${idx + 1} / ${total}`;
    const pct = total <= 1 ? 100 : ((idx) / (total - 1)) * 100;
    progressBar.style.width = `${pct}%`;
    // URL hash for deep-linking, optional
    history.replaceState(null, '', `#${idx + 1}`);
  }

  function next(){ idx = clamp(idx + 1, 0, slideEls.length - 1); update(); }
  function prev(){ idx = clamp(idx - 1, 0, slideEls.length - 1); update(); }

  function onKey(e){
    const k = e.key;
    if (k === ' ' || k === 'Spacebar'){
      e.preventDefault();
      next();
      return;
    }
    if (k === 'ArrowRight' || k === 'PageDown'){
      e.preventDefault();
      next();
      return;
    }
    if (k === 'ArrowLeft' || k === 'PageUp'){
      e.preventDefault();
      prev();
      return;
    }
  }

  function parseHash(){
    const m = String(location.hash || '').match(/#(\d+)/);
    if (!m) return 0;
    const n = parseInt(m[1], 10);
    if (!Number.isFinite(n)) return 0;
    return clamp(n - 1, 0, (deck?.slides?.length || 1) - 1);
  }

  async function load(){
    try{
      const res = await fetch('content.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to load content.json');
      deck = await res.json();
      idx = parseHash();
      mount();
    }catch(err){
      console.error(err);
      stage.innerHTML = `
        <div class="slide isActive">
          <div class="slideInner">
            <div class="eyebrow">
              <div class="badge"><span class="dot"></span>Error</div>
            </div>
            <h1 class="headline">Couldn’t load content.json</h1>
            <p class="subheadline">Make sure all files are in the same folder.</p>
          </div>
        </div>`;
    }
  }

  // Init
  setCompactMode();
  window.addEventListener('resize', setCompactMode);
  window.addEventListener('orientationchange', setCompactMode);
  window.addEventListener('keydown', onKey);
  window.addEventListener('hashchange', () => {
    if (!deck) return;
    idx = parseHash();
    update();
  });

  await load();
})();
