// 연결 값
window.SEOUL_CONFIG = {
  // 카카오톡 "바디녹스 서울역센터"(ID bodynox) QR 링크 — 2026-12-01 대표 지시로 교체.
  // 이전 값(카카오톡 채널 채팅): http://pf.kakao.com/_xexjbUT/chat
  kakaoChat: "http://qr.kakao.com/talk/THeywf1_guibviKuTQJQ_v.iK3M-",
  naverMap: "https://map.naver.com/p/entry/place/2037896117",
  // 네이버 지도: 바디녹스필라테스 서울역점(2037896117). 이전 값 1398430038은 광화문점이었음 — 2026-12-02 수정
  // 네이버 예약(상담 예약 버튼 전부): 서울역점 "무료 방문상담" 상품 예약 화면으로 바로 연결 — 2026-12-02
  naverBooking: "https://booking.naver.com/booking/6/bizes/1664825/items/7719243",
  phone: "010-8869-3238",                       // 대표 연락처
  instagram: "https://www.instagram.com/bodynox/", // @bodynox
  // 분석 도구 (2026-12-05 대표 승인): 광화문 홈페이지와 같은 GA4·메타 픽셀을 씀. GA4에서는 호스트 이름(seoul.bodynox.co.kr)으로 구분.
  // 영업시간 (2026-12-05 대표 제공) — 오시는 길·구조화 데이터·llms.txt에 함께 쓰임
  hours: [
    { label: "평일", days: ["Monday","Tuesday","Wednesday","Thursday","Friday"], open: "07:00", close: "21:00" },
    { label: "토요일", days: ["Saturday"], open: "09:00", close: "15:00" },
    { label: "일요일", days: ["Sunday"], open: "09:00", close: "12:00" }
  ],
  // 휴관일·무료 분석 상담 시간 (2026-12-30 대표 제공)
  closed: "휴관 (1월 1일 포함)",
  consultHours: "평일 09:00–20:00 (공휴일 제외)",
  // 지도 좌표: OpenStreetMap '트윈시티남산'(한강대로 366) 건물 위치, 2026-12-05
  geo: { lat: 37.55068, lng: 126.97267 },
  postalCode: "04323",
  ga4Id: "G-MQ97ETPTJG",
  metaPixelId: "2153611785585911"
};
