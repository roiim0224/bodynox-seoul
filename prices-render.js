// prices.js 의 값을 가격 섹션에 그립니다.
(function(){
  var P = window.SEOUL_PRICES; if(!P) return;
  function won(n){ return n.toLocaleString("ko-KR") + "원"; }
  function $(id){ return document.getElementById(id); }
  var PH = function(t){ return '<span class="ph">' + t + '</span>'; };

  function table(rows){
    var h = '<table class="ptable"><thead><tr><th scope="col">회원권</th><th scope="col">가격</th><th scope="col">이용기간</th><th scope="col">1회당</th></tr></thead><tbody>';
    rows.forEach(function(r){
      h += '<tr><th scope="row">' + r[0] + '회</th><td>' + won(r[1]) + '</td><td>' + r[2] + '일</td><td>' + won(Math.round(r[1]/r[0])) + '</td></tr>';
    });
    return h + '</tbody></table>';
  }

  $("p-group").innerHTML = table(P.group.rows);

  // 개인수업: 강사 등급 탭
  $("p-personal-note").textContent = P.personal.note;
  var tabs = $("p-tabs"), box = $("p-personal");
  tabs.innerHTML = ""; box.innerHTML = "";   // 미리 그려 둔 HTML(검색용)을 지우고 다시 그림
  P.personal.levels.forEach(function(lv, i){
    var b = document.createElement("button");
    b.type = "button"; b.className = "tab"; b.setAttribute("role","tab");
    b.id = "tab-" + i; b.setAttribute("aria-controls","panel-" + i);
    b.textContent = lv.name;
    b.addEventListener("click", function(){ select(i); });
    tabs.appendChild(b);
    var d = document.createElement("div");
    d.id = "panel-" + i; d.setAttribute("role","tabpanel"); d.setAttribute("aria-labelledby","tab-" + i);
    d.innerHTML = (lv.desc ? '<p class="lv-desc"><strong>' + lv.name + ' 강사</strong> ' + lv.desc + '</p>' : '') + table(lv.rows);
    box.appendChild(d);
  });
  function select(i){
    P.personal.levels.forEach(function(_, j){
      var on = i === j, t = $("tab-" + j);
      t.setAttribute("aria-selected", on ? "true" : "false"); t.tabIndex = on ? 0 : -1;
      $("panel-" + j).hidden = !on;
    });
  }
  tabs.addEventListener("keydown", function(e){
    var n = P.personal.levels.length, cur = [].indexOf.call(tabs.children, document.activeElement);
    if(cur < 0) return;
    if(e.key === "ArrowRight" || e.key === "ArrowLeft"){
      var k = (cur + (e.key === "ArrowRight" ? 1 : n - 1)) % n; select(k); $("tab-" + k).focus(); e.preventDefault();
    }
  });
  select(0);

  // 초보자 프로그램 (개인수업 2회)
  $("p-starter-title").textContent = P.starter.title;
  $("p-starter-note").textContent = P.starter.note;
  $("p-starter-note").hidden = !P.starter.note;
  var sh = '<table class="ptable"><thead><tr><th scope="col">회원권</th><th scope="col">가격</th><th scope="col">이용기간</th><th scope="col">1회당</th></tr></thead><tbody>';
  P.starter.rows.forEach(function(r){
    sh += '<tr><th scope="row">' + r[0] + '</th><td>' + won(r[2]) + '</td><td>' + (P.starter.days ? P.starter.days + '일' : PH("반영 예정")) + '</td><td>' + won(Math.round(r[2]/r[1])) + '</td></tr>';
  });
  $("p-starter").innerHTML = sh + '</tbody></table>';

  // 듀엣
  $("p-duet-note").innerHTML = P.duet.note + (P.duet.perPersonUnknown ? ' ' + PH("1인 가격인지 2인 합산인지 확인 필요") : '');
  $("p-duet").innerHTML = table(P.duet.rows);

  // 환불
  var R = P.refund, el = $("p-refund");
  if(!R){ el.innerHTML = '<p class="pnote">' + PH("환불 규칙 반영 예정") + '</p>'; }
  else {
    var h = '<p class="refund-f">' + R.formula + '</p>';
    if(R.example) h += '<p class="pnote">' + R.example + '</p>';
    if(R.exceptions && R.exceptions.length) h += '<ul class="m-list refund-x">' + R.exceptions.map(function(x){ return '<li>' + x + '</li>'; }).join('') + '</ul>';
    el.innerHTML = h;
  }
})();

// 그룹수업 시간대 (timetable.js)
(function(){
  var T = window.SEOUL_TIMETABLE, ul = document.getElementById("tt"); if(!T || !ul) return;
  ul.innerHTML = "";
  // 시간이 같은 연속 요일은 한 줄로 묶음 (예: 월~금)
  var groups = [];
  T.days.forEach(function(d){
    var key = JSON.stringify(d.times), g = groups[groups.length - 1];
    if(g && g.key === key){ g.last = d.day; g.n++; } else { groups.push({key:key, first:d.day, last:d.day, times:d.times, n:1}); }
  });
  groups.forEach(function(g){
    var d = {day: g.n === 1 ? g.first : g.first + (g.n === 2 ? "·" : "~") + g.last, times: g.times};
    var li = document.createElement("li");
    var body;
    if(d.times === null) body = '<span class="ph">반영 예정</span>';
    else if(!d.times.length) body = '<span class="tt-none">수업 없음</span>';
    else body = d.times.map(function(t){ return '<span class="tt-chip num">' + t + '</span>'; }).join("");
    li.innerHTML = '<span class="tt-day">' + d.day + '</span><span class="tt-times">' + body + '</span>';
    ul.appendChild(li);
  });
  var n = document.getElementById("tt-note"), pre = [];
  if(T.rooms) pre.push("그룹실 " + T.rooms + "곳");
  if(T.capacity) pre.push("수업당 정원 " + T.capacity + "명");
  if(T.updated) pre.push(T.updated);
  var base = n.getAttribute("data-base") || n.textContent;
  if(pre.length) n.textContent = pre.join(" · ") + ". " + base;
})();

// 강사 프로필 (instructors.js)
(function(){
  var L = window.SEOUL_INSTRUCTORS, ul = document.getElementById("team-list"), um = document.getElementById("team-masters"); if(!L || !ul) return;
  ul.innerHTML = ""; if(um) um.innerHTML = "";
  function esc(t){ var d = document.createElement("div"); d.textContent = t; return d.innerHTML; }
  L.forEach(function(p){
    var isM = um && /Master/.test(p.role);
    var li = document.createElement("li"); li.className = "member" + (isM ? " is-master" : "");
    var body = "";
    if(p.intro) body += '<p class="m-intro">' + esc(p.intro) + '</p>';
    if(p.forWhom && p.forWhom.length) body += '<p class="m-h">이런 분께 권합니다</p><ul class="m-list">' + p.forWhom.map(function(x){ return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
    if(p.certs && p.certs.length) body += '<p class="m-h">자격·이력</p><ul class="m-list m-certs">' + p.certs.map(function(x){ return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
    if(p.link) body += '<p class="m-link"><a href="' + p.link.href + '" target="_blank" rel="noopener">' + esc(p.link.label) + ' <span aria-hidden="true">↗</span></a></p>';
    li.innerHTML =
      '<details><summary>' +
        (isM ? '<img src="' + p.photo + '" alt="' + esc(p.name) + ' 강사 사진" width="480" height="600" loading="lazy">'
             : '<img class="m-face" src="' + p.photo.replace("img/staff/", "img/staff/face/") + '" alt="' + esc(p.name) + ' 강사 사진" width="240" height="240" loading="lazy">') +
        '<span class="m-txt">' +
        '<span class="m-name">' + esc(p.name) + (p.en ? ' <span class="m-en">' + esc(p.en) + '</span>' : '') + '</span>' +
        '<span class="m-role">' + esc(p.role) + '</span>' +
        '<span class="m-more">자세히</span></span>' +
      '</summary><div class="m-body">' + body + '</div></details>';
    (isM ? um : ul).appendChild(li);
  });
})();
