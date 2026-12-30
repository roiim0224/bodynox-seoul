(function(){
  var CFG = window.SEOUL_CONFIG || {};

  // 유입 경로 기록은 2026-12-02 대표 결정으로 쓰지 않음 — 경로는 네이버 예약 후 보내는 구글 폼의 "어떻게 알게 되셨나요?" 질문으로 집계.

  // 연락처 남기기 신청서는 2026-12-02 대표 지시로 없앰 — 상담 예약은 네이버 예약 하나로 받습니다.

  // 회원 후기 (reviews.js)
  var RV = window.SEOUL_REVIEWS, rvList = document.getElementById("rv-list");
  if(RV && rvList){
    rvList.innerHTML = RV.items.map(function(r){
      var meta = "네이버 예약 리뷰" + (RV.branch ? " · " + RV.branch : "") + (r.date ? " · " + r.date : "");
      return '<figure class="rv"><div class="rv-star" aria-label="별점 5점">★★★★★</div><blockquote>' +
        r.text.replace(/&/g,"&amp;").replace(/</g,"&lt;") + '</blockquote><figcaption>' + meta + '</figcaption></figure>';
    }).join("");
    var more = document.getElementById("rv-more"); if(more && RV.more) more.href = RV.more;
  }

  // 영업시간 (config.js hours)
  var hb = document.getElementById("hours");
  if(hb && CFG.hours) hb.innerHTML = CFG.hours.map(function(h){ return '<li><span>' + h.label + '</span> <span class="num">' + h.open + '–' + h.close + '</span></li>'; }).join("") +
    (CFG.closed ? '<li><span>공휴일</span> <span>' + CFG.closed + '</span></li>' : "");

  // 링크 주소 채우기
  [].forEach.call(document.querySelectorAll("[data-kakao]"), function(a){ a.href = CFG.kakaoChat; });
  [].forEach.call(document.querySelectorAll("[data-map]"), function(a){ a.href = CFG.naverMap; });

  // 네이버 예약 버튼(상담 예약 버튼 전부)
  [].forEach.call(document.querySelectorAll("[data-book]"), function(a){ if(CFG.naverBooking) a.href = CFG.naverBooking; });
  if(CFG.phone){
    [].forEach.call(document.querySelectorAll("[data-tel]"), function(a){ a.href = "tel:" + CFG.phone; });
    [].forEach.call(document.querySelectorAll("[data-tel-text]"), function(el){ el.textContent = CFG.phone; });
  }
  if(CFG.instagram) [].forEach.call(document.querySelectorAll("[data-insta]"), function(a){ a.href = CFG.instagram; });
})();
