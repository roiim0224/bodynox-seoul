// 방문 분석 — GA4와 메타 픽셀 (2026-12-05 대표 승인). ID는 config.js에서만 고칩니다.
// 처리방침 7번(자동 수집 장치)에 고지되어 있습니다.
(function(){
  var C = window.SEOUL_CONFIG || {};

  // GA4
  if(C.ga4Id){
    var s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + C.ga4Id;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){ dataLayer.push(arguments); };
    gtag("js", new Date());
    gtag("config", C.ga4Id);
  }

  // 메타 픽셀
  if(C.metaPixelId){
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq("init", C.metaPixelId);
    fbq("track", "PageView");
  }

  function ga(name, params){ if(window.gtag) gtag("event", name, params || {}); }
  function fb(name, params){ if(window.fbq) fbq("track", name, params || {}); }

  // 버튼 클릭 기록: 상담 예약(네이버) · 카카오톡 · 전화 · 지도
  document.addEventListener("click", function(e){
    var a = e.target.closest && e.target.closest("a"); if(!a) return;
    var place = a.getAttribute("data-book");
    if(place !== null){
      ga("booking_click", { location: place, branch: "seoul" });
      fb("Lead", { content_name: "naver_booking", content_category: "seoul", placement: place });
    } else if(a.hasAttribute("data-kakao")){
      ga("kakao_click", { branch: "seoul" }); fb("Contact", { content_name: "kakao", content_category: "seoul" });
    } else if(a.hasAttribute("data-tel")){
      ga("phone_click", { branch: "seoul" }); fb("Contact", { content_name: "phone", content_category: "seoul" });
    } else if(a.hasAttribute("data-map")){
      ga("map_click", { branch: "seoul" });
    }
  }, true);
})();
