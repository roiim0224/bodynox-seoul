/* 페이지 안 행동 측정 (2026-12-07 추가) — 5개 사이트 공통 파일. 고칠 때는 다섯 곳을 똑같이 맞춥니다.
   GA4로 보내는 이벤트
   · scroll_depth  : 페이지 25·50·75·90·100% 지점에 처음 닿았을 때 (percent)
   · section_view  : 각 칸(section·footer)이 화면에 40% 이상 보였을 때 한 번 (section_name, section_index, section_count)
   · engaged_time  : 탭을 보고 있던 시간이 10·30·60·180초가 됐을 때 (seconds)
   · page_exit     : 페이지를 떠날 때 마지막 상태 (max_scroll, last_section, last_section_index, section_count, seconds)
   칸 이름은 data-track-section → id → 칸 안 첫 제목(h1~h3) 순서로 정합니다. 이름을 바꾸고 싶으면 그 칸에 data-track-section="이름"을 붙이세요.
   로컬 미리보기(localhost·127.0.0.1·file)에서는 보내지 않습니다. 확인할 때는 주소에 ?ga_debug=1 을 붙이세요.
   개인 정보(입력값·이름·연락처)는 보내지 않습니다. */
(function () {
  'use strict';
  if (window.__bxEngagement) return;
  window.__bxEngagement = true;

  var LOCAL = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';
  var DEBUG = /[?&](ga_debug|bpmdebug)=?1?(&|$)/.test(location.search);

  function send(name, params) {
    params = params || {};
    params.page_path = location.pathname;
    if (LOCAL && !DEBUG) { if (window.console && console.debug) console.debug('[engagement] ' + name, params); return; }
    try {
      if (typeof window.bpmTrack === 'function') { window.bpmTrack(name, params); return; }
      if (typeof window.gtag === 'function') window.gtag('event', name, params);
    } catch (e) { /* 측정 실패가 페이지를 멈추지 않게 */ }
  }

  /* ---------- 스크롤 깊이 ---------- */
  var marks = [25, 50, 75, 90, 100], hit = {}, maxScroll = 0;
  function scrollPct() {
    var doc = document.documentElement, body = document.body;
    var h = Math.max(doc.scrollHeight, body ? body.scrollHeight : 0) - window.innerHeight;
    if (h <= 0) return 100;
    return Math.min(100, Math.round((window.pageYOffset || doc.scrollTop) / h * 100));
  }
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    setTimeout(function () {
      ticking = false;
      var p = scrollPct();
      if (p > maxScroll) maxScroll = p;
      for (var i = 0; i < marks.length; i++) {
        if (p >= marks[i] && !hit[marks[i]]) { hit[marks[i]] = true; send('scroll_depth', { percent: marks[i] }); }
      }
    }, 200);
  }

  /* ---------- 칸(섹션) 도달 ---------- */
  var sections = [], lastIdx = -1, lastName = '(첫 화면 전)';
  function nameOf(el, i) {
    var n = el.getAttribute('data-track-section') || el.id;
    if (!n) {
      var h = el.querySelector('h1, h2, h3');
      n = h ? (h.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30) : '';
    }
    if (!n && el.tagName === 'FOOTER') n = 'footer';
    return (i + 1 < 10 ? '0' : '') + (i + 1) + '_' + (n || el.tagName.toLowerCase());
  }
  function collect() {
    var all = document.querySelectorAll('[data-track-section], section, footer');
    var list = [];
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (!el.hasAttribute('data-track-section') && el.parentElement && el.parentElement.closest('section, footer, [data-track-section]')) continue;
      if (el.closest('[hidden], template, dialog')) continue;
      list.push(el);
    }
    return list;
  }

  function startSections() {
    var list = collect();
    if (!list.length || !('IntersectionObserver' in window)) return;
    list.forEach(function (el, i) { sections.push({ el: el, name: nameOf(el, i), seen: false }); });
    var count = sections.length;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var s = null;
        for (var i = 0; i < sections.length; i++) if (sections[i].el === en.target) { s = sections[i]; s.i = i; break; }
        if (!s || s.seen) return;
        var need = Math.min(en.boundingClientRect.height * 0.4, window.innerHeight * 0.5);
        if (en.intersectionRect.height < need) return;
        s.seen = true;
        if (s.i > lastIdx) { lastIdx = s.i; lastName = s.name; }
        send('section_view', { section_name: s.name, section_index: s.i + 1, section_count: count });
      });
    }, { threshold: [0, 0.1, 0.25, 0.4, 0.6, 0.8, 1] });
    sections.forEach(function (s) { io.observe(s.el); });
  }

  /* ---------- 머문 시간 (탭을 보고 있던 시간만) ---------- */
  var visibleMs = 0, since = document.visibilityState === 'visible' ? Date.now() : 0;
  var timeMarks = [10, 30, 60, 180], timeHit = {};
  function secondsNow() { return Math.round((visibleMs + (since ? Date.now() - since : 0)) / 1000); }
  setInterval(function () {
    var s = secondsNow();
    for (var i = 0; i < timeMarks.length; i++) {
      if (s >= timeMarks[i] && !timeHit[timeMarks[i]]) { timeHit[timeMarks[i]] = true; send('engaged_time', { seconds: timeMarks[i] }); }
    }
  }, 2000);

  /* ---------- 떠날 때 ---------- */
  var sentSig = '';
  function exit() {
    var sig = maxScroll + '|' + lastIdx;
    if (sig === sentSig) return; /* 탭을 잠깐 바꿨다 돌아와도 더 내려가지 않았으면 다시 보내지 않습니다 */
    sentSig = sig;
    send('page_exit', {
      max_scroll: maxScroll,
      last_section: lastName,
      last_section_index: lastIdx + 1,
      section_count: sections.length,
      seconds: secondsNow(),
      transport_type: 'beacon'
    });
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') {
      if (since) { visibleMs += Date.now() - since; since = 0; }
      exit();
    } else if (!since) {
      since = Date.now();
    }
  });
  window.addEventListener('pagehide', exit);

  function init() {
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    startSections();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
