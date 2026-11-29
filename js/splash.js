/* Uni𝕏 splash — shows ONCE per app launch (first load of a browser/app session),
   not every time Home is clicked. Self-contained: injects its own CSS + markup.
   Add to <head> of index.html as a plain script:  <script src="js/splash.js"></script> */
(function () {
  var KEY = 'unix-opened';
  try {
    if (sessionStorage.getItem(KEY)) return;      // already opened this session → no splash
    sessionStorage.setItem(KEY, '1');
  } catch (e) {}

  var css = `
#splash-screen{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;overflow:hidden;
  background:radial-gradient(rgba(124,179,66,.16) 1.4px,transparent 1.6px) 0 0/22px 22px,
             radial-gradient(circle at 50% 38%,#1b5e3a 0%,#0F3D26 55%,#0a2c1b 100%);
  clip-path:circle(150% at 50% 50%)}
#splash-screen.splash-hide{clip-path:circle(0% at 50% 50%);transition:clip-path .8s cubic-bezier(.7,0,.2,1)}
#splash-screen.splash-hide .splash-inner{transform:scale(1.18);opacity:0;transition:transform .5s ease,opacity .35s ease}
html.splash-on{overflow:hidden}
.splash-glow{position:absolute;width:520px;height:520px;max-width:120vw;border-radius:50%;
  background:radial-gradient(circle,rgba(124,179,66,.35),transparent 65%);animation:sp-breathe 3s ease-in-out infinite}
.splash-inner{position:relative;display:flex;flex-direction:column;align-items:center;gap:24px}
.splash-mark{position:relative;width:148px;height:148px;display:grid;place-items:center}
.splash-ring{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}
.splash-ring circle{fill:none;stroke-width:3.5}
.splash-ring .ring-bg{stroke:rgba(255,255,255,.12)}
.splash-ring .ring-fg{stroke:url(#sp-grad);stroke-linecap:round;stroke-dasharray:340;stroke-dashoffset:340;
  filter:drop-shadow(0 0 6px rgba(124,179,66,.7));animation:sp-ring 1.2s cubic-bezier(.5,0,.2,1) .35s forwards}
.splash-logo-wrap{width:96px;height:96px;border-radius:24px;overflow:hidden;
  box-shadow:0 0 0 1px rgba(255,255,255,.18),0 16px 40px -8px rgba(0,0,0,.6),0 0 40px -6px rgba(124,179,66,.55);
  animation:sp-pop .8s cubic-bezier(.34,1.56,.64,1) both}
.splash-logo-wrap img{width:100%;height:100%;display:block}
.orb{position:absolute;inset:-10px;animation:sp-spin 2.6s linear infinite}
.orb::before{content:"";position:absolute;top:0;left:50%;width:9px;height:9px;margin-left:-4.5px;border-radius:50%;background:#D9A441;box-shadow:0 0 12px #D9A441}
.orb.b{inset:-20px;animation-duration:3.8s;animation-direction:reverse}
.orb.b::before{width:6px;height:6px;margin-left:-3px;background:#7CB342;box-shadow:0 0 12px #7CB342}
.splash-name{display:flex;font:700 2.2rem Fraunces,serif;font-variation-settings:"SOFT" 100,"WONK" 1;color:#fff;letter-spacing:-.02em;opacity:0;animation:sp-up .6s ease .55s forwards}
.splash-name .x-accent{color:#7CB342;display:inline-block;animation:sp-wob 2.2s ease-in-out 1.2s infinite}
.splash-tagline{font:500 .72rem "IBM Plex Mono",monospace;color:rgba(255,255,255,.6);letter-spacing:.16em;text-transform:uppercase;opacity:0;animation:sp-up .6s ease .8s forwards}
@keyframes sp-ring{to{stroke-dashoffset:0}}
@keyframes sp-spin{to{transform:rotate(360deg)}}
@keyframes sp-pop{0%{transform:scale(.5) rotate(-8deg);opacity:0}100%{transform:none;opacity:1}}
@keyframes sp-up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes sp-breathe{0%,100%{transform:scale(1);opacity:.8}50%{transform:scale(1.18);opacity:1}}
@keyframes sp-wob{0%,100%{transform:rotate(0)}50%{transform:rotate(-8deg) scale(1.12)}}
@media (prefers-reduced-motion:reduce){
  #splash-screen *{animation:none!important}
  .splash-ring .ring-fg{stroke-dashoffset:0}.splash-name,.splash-tagline{opacity:1}
  #splash-screen.splash-hide{clip-path:none;opacity:0;transition:opacity .3s}
}`;

  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var el = document.createElement('div');
  el.id = 'splash-screen';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML =
    '<div class="splash-glow"></div>' +
    '<div class="splash-inner">' +
      '<div class="splash-mark">' +
        '<svg class="splash-ring" viewBox="0 0 120 120"><defs><linearGradient id="sp-grad" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0" stop-color="#7CB342"/><stop offset="1" stop-color="#D9A441"/></linearGradient></defs>' +
          '<circle class="ring-bg" cx="60" cy="60" r="54"/><circle class="ring-fg" cx="60" cy="60" r="54"/></svg>' +
        '<div class="splash-logo-wrap"><img src="assets/logo.svg" alt=""></div>' +
        '<i class="orb"></i><i class="orb b"></i>' +
      '</div>' +
      '<div class="splash-name">Uni<span class="x-accent">𝕏</span></div>' +
      '<div class="splash-tagline">Your campus, in one place</div>' +
    '</div>';
  document.documentElement.appendChild(el);
  document.documentElement.classList.add('splash-on');

  var MIN = 1700, start = performance.now(), finished = false;
  function remove() {
    if (el.parentNode) el.parentNode.removeChild(el);
    if (style.parentNode) style.parentNode.removeChild(style);
    document.documentElement.classList.remove('splash-on');
  }
  function done() {
    if (finished) return;
    finished = true;
    setTimeout(function () {
      el.classList.add('splash-hide');
      el.addEventListener('transitionend', function (e) {
        if (e.target === el) remove();
      });
      setTimeout(remove, 1200);               // safety net
    }, Math.max(0, MIN - (performance.now() - start)));
  }
  if (document.readyState === 'complete') done(); else window.addEventListener('load', done);
  setTimeout(done, 8000);                      // never trap the user on a slow connection
})();
