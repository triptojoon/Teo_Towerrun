// 휴대폰과 태블릿용 터치 조작. 터치가 기본인 기기에서만 켜지고, 버튼을 누르면 키보드를 누른 것처럼 알려준다.
window.TEO_TOUCH = matchMedia('(pointer: coarse)').matches;
if (window.TEO_TOUCH) (() => {
  document.body.classList.add('touch');
  const down = new Set(); // 지금 눌려 있는 키
  const press = code => { if (!down.has(code)) { down.add(code); dispatchEvent(new KeyboardEvent('keydown', { code, cancelable: true })); } };
  const release = code => { if (down.delete(code)) dispatchEvent(new KeyboardEvent('keyup', { code })); };
  const make = (cls, html = '', label = '') => {
    const el = document.createElement('div');
    el.className = cls;
    el.innerHTML = html;
    if (label) { el.setAttribute('role', 'button'); el.setAttribute('aria-label', label); }
    return el;
  };
  // 손가락 하나를 끝까지 따라간다. 여러 손가락을 동시에 써도 섞이지 않는다.
  const resets = [];
  function track(el, start, move, end) {
    let id = null;
    const stop = () => { if (id === null) return; id = null; el.classList.remove('on'); end?.(); };
    el.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); // 확대, 길게 누르기 메뉴, 가짜 클릭 막기
    el.addEventListener('pointerdown', e => {
      if (id !== null) return;
      id = e.pointerId;
      try { el.setPointerCapture(id); } catch (_) {}
      el.classList.add('on');
      start?.(e);
    });
    el.addEventListener('pointermove', e => { if (e.pointerId === id) move?.(e); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, e => { if (e.pointerId === id) stop(); });
    resets.push(stop);
  }
  const hold = (el, code) => track(el, () => press(code), null, () => release(code));
  const tap = (el, fn) => track(el, fn);
  // 왼쪽/오른쪽 판: 손가락을 떼지 않고 밀어도 방향이 바뀐다
  function steer(el) {
    const aim = e => {
      const r = el.getBoundingClientRect(), left = e.clientX < r.left + r.width / 2;
      release(left ? 'ArrowRight' : 'ArrowLeft');
      press(left ? 'ArrowLeft' : 'ArrowRight');
      el.dataset.dir = left ? 'left' : 'right';
    };
    track(el, aim, aim, () => { release('ArrowLeft'); release('ArrowRight'); delete el.dataset.dir; });
  }

  const hud = document.getElementById('hud'), box = document.getElementById('game-container');
  const canvas = document.getElementById('gameCanvas');
  const pad = make('steer', '<i>◀</i><i>▶</i>', '왼쪽 오른쪽 이동'), jump = make('tbtn jump', '점프', '점프');
  steer(pad);
  // 실제로 보이는 높이. 아이폰에서는 vh 단위가 액자 안에서 어긋날 수 있다
  const fit = () => box.style.setProperty('--h', innerHeight + 'px');
  fit();
  addEventListener('resize', fit);
  hold(jump, 'Space');
  box.append(pad, jump);
  // 이동 버튼을 누른 채로도 아이템과 수류탄을 쓸 수 있게 한다
  document.querySelectorAll('.spring-slot').forEach(b => tap(b, () => b.click()));
  tap(canvas, e => canvas.dispatchEvent(new MouseEvent('click', { clientX: e.clientX, clientY: e.clientY })));
  // 화면을 벗어나거나 게임이 끝나면 눌린 버튼을 모두 놓는다
  const reset = () => { resets.forEach(f => f()); [...down].forEach(release); };
  addEventListener('blur', reset);
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
  new MutationObserver(() => { if (hud.classList.contains('hidden')) reset(); }).observe(hud, { attributes: true, attributeFilter: ['class'] });
})();
