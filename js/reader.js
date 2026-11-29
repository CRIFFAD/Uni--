/* Uni𝕏 reader — click a news card and the post opens out of it.
   Works with cards rendered later by your listeners (event delegation).
   Ctrl/Cmd-click and middle-click still open the full article page. */
(function () {
  if (window.__readerInit) return;
  window.__readerInit = true;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.createElement('div');
  root.className = 'reader';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = `
    <div class="reader-panel" role="dialog" aria-modal="true" aria-label="Post preview">
      <button class="reader-close" type="button" aria-label="Close">&times;</button>
      <div class="reader-scroll">
        <div class="reader-media"></div>
        <div class="reader-content">
          <span class="type-badge news reader-badge"></span>
          <h2 class="reader-title"></h2>
          <div class="reader-meta"></div>
          <div class="reader-text"></div>
          <div class="reader-actions">
            <a class="btn btn-primary reader-open">Open full post</a>
          </div>
        </div>
      </div>
    </div>`;
  document.body.appendChild(root);

  const $ = (s) => root.querySelector(s);
  const panel = $('.reader-panel'), scrollBox = $('.reader-scroll'), media = $('.reader-media');
  const badge = $('.reader-badge'), title = $('.reader-title'), meta = $('.reader-meta');
  const text = $('.reader-text'), link = $('.reader-open'), closeBtn = $('.reader-close');

  let currentCard = null, lastFocus = null, closing = false;

  function emojiOf(thumb) {
    if (!thumb) return '';
    for (const n of thumb.childNodes) {
      if (n.nodeType === 3 && n.textContent.trim()) return n.textContent.trim();
    }
    return '';
  }

  function fill(card) {
    const img = card.querySelector('.thumb img');
    media.textContent = '';
    if (img) {
      const i = document.createElement('img');
      i.src = img.currentSrc || img.src;
      i.alt = '';
      media.appendChild(i);
    } else {
      media.textContent = emojiOf(card.querySelector('.thumb')) || '📰';
    }
    const b = card.querySelector('.type-badge');
    badge.className = 'reader-badge ' + (b ? b.className : 'type-badge news');
    badge.textContent = b ? b.textContent : 'News';
    title.textContent = (card.querySelector('h3') || {}).textContent || '';
    meta.textContent = ((card.querySelector('.meta') || {}).textContent || '').trim();
    text.textContent = ((card.querySelector('.excerpt') || {}).textContent || '').trim()
      || 'Open the full post to read more.';
    link.setAttribute('href', card.getAttribute('href') || '#');
  }

  function geometry(card) {
    const from = card.getBoundingClientRect();
    const to = panel.getBoundingClientRect();
    return {
      s: Math.min(from.width / to.width, 1),
      dx: from.left + from.width / 2 - (to.left + to.width / 2),
      dy: from.top + from.height / 2 - (to.top + to.height / 2)
    };
  }

  function open(card) {
    currentCard = card;
    lastFocus = document.activeElement;
    fill(card);
    root.classList.add('open');
    root.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    scrollBox.scrollTop = 0;
    if (!reduce) {
      const g = geometry(card);
      panel.animate(
        [{ transform: `translate(${g.dx}px, ${g.dy}px) scale(${g.s})`, opacity: 0.35 },
         { transform: 'none', opacity: 1 }],
        { duration: 460, easing: 'cubic-bezier(.2,.8,.2,1)' }
      );
      root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    }
    closeBtn.focus({ preventScroll: true });
  }

  function finish() {
    root.classList.remove('open');
    root.setAttribute('aria-hidden', 'true');
    document.documentElement.style.overflow = '';
    closing = false;
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function close() {
    if (!root.classList.contains('open') || closing) return;
    if (reduce || !currentCard || !document.contains(currentCard)) { finish(); return; }
    closing = true;
    const g = geometry(currentCard);
    const a = panel.animate(
      [{ transform: 'none', opacity: 1 },
       { transform: `translate(${g.dx}px, ${g.dy}px) scale(${g.s})`, opacity: 0 }],
      { duration: 320, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }
    );
    root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'forwards' });
    a.onfinish = finish;
  }

  document.addEventListener('click', (e) => {
    const card = e.target.closest('a.post-card');
    if (!card || e.defaultPrevented) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    open(card);
  });
  closeBtn.addEventListener('click', close);
  root.addEventListener('click', (e) => { if (e.target === root) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
})();
