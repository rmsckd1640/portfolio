// 인쇄할 때는 접어 둔 목록을 모두 편다.
addEventListener('beforeprint', () => document.querySelectorAll('details').forEach(d => { d.open = true; }));

// 왼쪽 메뉴에서 지금 보고 있는 구역을 표시한다.
(() => {
  const links = [...document.querySelectorAll('.nav a[href^="#"]')];
  if (!links.length) return;
  const secs = links.map(a => document.getElementById(decodeURIComponent(a.hash.slice(1))));
  let lock = -1;
  let timer = 0;
  let cur = -1;
  let sticky = false;

  const set = i => {
    if (i === cur) return;
    if (cur >= 0) links[cur].removeAttribute('aria-current');
    links[i].setAttribute('aria-current', 'true');
    cur = i;
  };

  // 기준선은 화면 높이의 35%. 마지막 한 화면 구간에서는 맨 아래까지 내려가서
  // 페이지 끝의 짧은 구역도 차례대로 걸린다.
  const byScroll = () => {
    const vh = innerHeight;
    const max = Math.max(document.documentElement.scrollHeight - vh, 1);
    const rem = Math.max(max - scrollY, 0);
    const span = Math.min(vh, max);
    const detail = !!document.querySelector('.d');
    const t = rem < span && !detail ? 1 - rem / span : 0;
    const line = vh * (0.35 + 0.65 * t);
    let i = 0;
    secs.forEach((s, k) => { if (s && s.getBoundingClientRect().top <= line) i = k; });
    if (detail && rem < 4) i = secs.length - 1;
    if (scrollY < 8) i = 0;
    return i;
  };

  const mark = () => set(lock >= 0 ? lock : byScroll());

  // 고정은 마지막 스크롤(스크롤이 없으면 고정한 순간)에서 150ms 뒤에 풀린다.
  // 로드 중에는 브라우저가 해시 위치를 다시 맞추느라 스크롤이 띄엄띄엄 오므로 풀지 않는다.
  const release = () => {
    clearTimeout(timer);
    if (document.readyState === 'complete') timer = setTimeout(() => { lock = -1; }, 150);
  };
  const hold = k => { lock = k; if (k >= 0) release(); mark(); };
  const fromHash = () => { sticky = false; hold(links.findIndex(a => a.hash === location.hash)); };

  // 목차를 눌러 이동해도 방문 기록을 쌓지 않는다. 뒤로 가기는 이전 페이지로 간다.
  links.forEach((a, k) => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !secs[k]) return;
    e.preventDefault();
    sticky = true;
    lock = k;
    mark();
    secs[k].scrollIntoView();
    history.replaceState(null, '', a.hash);
  }));
  // 목차를 눌러 옮긴 고정은 사용자가 직접 움직일 때(휠 · 터치 · 키 · 스크롤바 누르기)만 푼다.
  // 바로 아래 하위 구역이 기준선 안에 들어와도 누른 구역이 표시된다.
  ['wheel', 'touchmove', 'keydown', 'mousedown'].forEach(ev => addEventListener(ev, () => { lock = -1; sticky = false; }, { passive: true }));
  addEventListener('scroll', () => { if (lock >= 0 && !sticky) release(); mark(); }, { passive: true });
  addEventListener('resize', mark);
  addEventListener('hashchange', fromHash);
  lock = links.findIndex(a => a.hash === location.hash);
  mark();
  addEventListener('load', () => { if (lock >= 0) release(); });
})();
