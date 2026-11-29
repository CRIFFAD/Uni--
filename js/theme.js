/* Uni𝕏 theme switch — put this in <head> (plain script, NOT type="module")
   so the saved theme is applied before the page paints (no flash). */
(function () {
  var KEY = 'unix-theme';
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function systemDark() { return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); }
  function current() { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }

  // Saved choice wins; otherwise follow the device. To start everyone in light, replace
  // (systemDark() ? 'dark' : 'light') with 'light'.
  root.setAttribute('data-theme', stored() || (systemDark() ? 'dark' : 'light'));

  var btn = null;
  function label() {
    if (!btn) return;
    var dark = current() === 'dark';
    btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    var t = dark ? 'Switch to light mode' : 'Switch to dark mode';
    btn.setAttribute('aria-label', t);
    btn.setAttribute('title', t);
  }

  function setTheme(next, x, y) {
    function run() {
      root.setAttribute('data-theme', next);
      try { localStorage.setItem(KEY, next); } catch (e) {}
      label();
    }
    if (!document.startViewTransition || reduce) { run(); return; }
    root.classList.add('theme-switching');
    var t = document.startViewTransition(run);
    t.ready.then(function () {
      var r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.animate(
        { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + r + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(function () {});
    t.finished.then(function () { root.classList.remove('theme-switching'); },
                    function () { root.classList.remove('theme-switching'); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var right = document.querySelector('.nav-right');
    if (!right || document.getElementById('theme-toggle')) return;
    btn = document.createElement('button');
    btn.id = 'theme-toggle';
    btn.type = 'button';
    btn.innerHTML =
      '<svg class="icon-moon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>' +
      '<svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>';
    var auth = document.getElementById('nav-auth-slot');
    right.insertBefore(btn, auth || right.firstChild);
    label();
    btn.addEventListener('click', function () {
      var r = btn.getBoundingClientRect();
      setTheme(current() === 'dark' ? 'light' : 'dark', r.left + r.width / 2, r.top + r.height / 2);
    });
  });

  // follow the device only while the person hasn't chosen
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onChange = function (e) { if (!stored()) { root.setAttribute('data-theme', e.matches ? 'dark' : 'light'); label(); } };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
  }
})();
