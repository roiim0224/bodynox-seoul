// 검색·AI용 빌드 — 가격·시간표·강사·후기를 바꾼 뒤 한 번 실행하세요.
//   node tools/build.mjs
// 하는 일
//  1) index.html을 크롬(헤드리스)으로 열어 JS가 그린 가격표·시간표·강사·후기를 원본 HTML에 미리 넣음
//     (검색 로봇·AI는 JS를 실행하지 않는 경우가 많아서. 화면은 그대로, 열면 JS가 다시 그림)
//  2) 구조화 데이터(JSON-LD)를 prices.js·timetable.js·instructors.js·FAQ에서 만들어 <head>에 넣음
//  3) llms.txt, sitemap.xml을 다시 씀
// 빌드 중에는 외부 네트워크를 막아 GA4·픽셀에 기록이 남지 않습니다.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://seoul.bodynox.co.kr";
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const today = new Date().toISOString().slice(0, 10);
const rd = (f) => readFileSync(path.join(ROOT, f), "utf8");

// ---- 데이터 읽기
const ctx = { window: {} }; vm.createContext(ctx);
for (const f of ["config.js", "prices.js", "timetable.js", "instructors.js"]) vm.runInContext(rd(f), ctx);
const { SEOUL_CONFIG: C, SEOUL_PRICES: P, SEOUL_TIMETABLE: T, SEOUL_INSTRUCTORS: I } = ctx.window;

// ---- HTML에서 id 요소의 안쪽 범위 찾기 (같은 태그 중첩 고려)
function inner(html, id) {
  const at = html.indexOf(`id="${id}"`); if (at < 0) return null;
  const open = html.lastIndexOf("<", at), tag = html.slice(open + 1).match(/^[a-z0-9]+/i)[0];
  const start = html.indexOf(">", at) + 1;
  const re = new RegExp(`<${tag}[\\s>]|</${tag}>`, "gi"); re.lastIndex = start;
  let depth = 1, m;
  while ((m = re.exec(html))) { depth += m[0][1] === "/" ? -1 : 1; if (!depth) return [start, m.index]; }
  return null;
}

// ---- 1) 크롬으로 그린 결과 가져오기
let src = rd("index.html");
const dom = execFileSync(CHROME, [
  "--headless=new", "--disable-gpu", "--no-first-run", "--allow-file-access-from-files",
  "--host-resolver-rules=MAP * ~NOTFOUND", "--virtual-time-budget=3000",
  "--dump-dom", pathToFileURL(path.join(ROOT, "index.html")).href
], { encoding: "utf8", maxBuffer: 32 << 20, stdio: ["ignore", "pipe", "ignore"] });

const IDS = ["hours", "rv-list", "p-group", "tt", "tt-note", "p-personal-note", "p-tabs", "p-personal",
  "p-starter-title", "p-starter-note", "p-starter", "p-duet-note", "p-duet", "p-refund", "team-masters", "team-list"];
for (const id of IDS) {
  const d = inner(dom, id), s = inner(src, id);
  if (!d || !s) throw new Error("못 찾음: " + id);
  src = src.slice(0, s[0]) + dom.slice(d[0], d[1]) + src.slice(s[1]);
}

// ---- 2) 구조화 데이터
const strip = (h) => h.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const faq = [...src.slice(src.indexOf('id="faq"')).matchAll(/<details><summary>(.*?)<\/summary><div class="a">(.*?)<\/div><\/details>/g)]
  .map((m) => ({ "@type": "Question", name: strip(m[1]), acceptedAnswer: { "@type": "Answer", text: strip(m[2]) } }));

const offer = (name, price, days, extra = {}) => ({ "@type": "Offer", name, price, priceCurrency: "KRW",
  ...(days ? { description: `이용기간 ${days}일` } : {}), ...extra });
const offers = [offer("첫 분석 상담 (체형·보행·족압 분석 30분 + 개인별 운동 컨설팅)", 0)];
P.group.rows.forEach(([n, w, d]) => offers.push(offer(`그룹수업 ${n}회`, w, d)));
P.personal.levels.forEach((lv) => lv.rows.forEach(([n, w, d]) => offers.push(offer(`개인수업 ${lv.name} 강사 ${n}회`, w, d))));
P.starter.rows.forEach(([, , w, d, name]) => offers.push(offer(name, w, typeof d === "number" ? d : 0, typeof d === "string" ? { description: `이용기간 ${d}` } : {})));
P.duet.rows.forEach(([n, w, d]) => offers.push(offer(`듀엣수업 ${n}회 (1인 가격)`, w, d)));
const per = offers.filter((o) => o.price > 0).map((o) => {
  const n = +(o.name.match(/(\d+)회/) || [0, 2])[1]; return Math.round(o.price / n);
});

const jsonld = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": "https://www.bodynox.co.kr/#org", name: "바디녹스", alternateName: ["BODYNOX", "바디녹스 필라테스", "(주)바디녹스인터내셔널"],
      url: "https://www.bodynox.co.kr/", logo: `${SITE}/img/favicon-512.png`, sameAs: [C.instagram, "https://blog.naver.com/bodynox"] },
    { "@type": "WebSite", "@id": `${SITE}/#website`, url: `${SITE}/`, name: "Bodynox & Garuda 서울역", inLanguage: "ko-KR",
      publisher: { "@id": "https://www.bodynox.co.kr/#org" } },
    { "@type": "ExerciseGym", "@id": `${SITE}/#studio`,
      name: "바디녹스 서울역 (Bodynox & Garuda 서울역)",
      alternateName: ["바디녹스필라테스 서울역점", "Bodynox & Garuda Seoul Station"],
      description: "서울역 남산트윈시티 B동 1층 필라테스·가루다(GARUDA) 스튜디오. 체형·보행·족압 분석(30분)과 개인별 운동 컨설팅으로 시작하며 첫 분석 상담은 무료, 8주 뒤 무료 재측정. 개인·듀엣·그룹수업(정원 " + T.capacity + "명).",
      url: `${SITE}/`, image: [`${SITE}/img/hero-reformer.jpg`, `${SITE}/img/lobby.jpg`, `${SITE}/img/studio/reformer-1.jpg`],
      telephone: "+82-" + C.phone.replace(/^0/, ""),
      address: { "@type": "PostalAddress", streetAddress: "한강대로 366 남산트윈시티 B동 1층", addressLocality: "용산구", addressRegion: "서울특별시", postalCode: C.postalCode, addressCountry: "KR" },
      geo: { "@type": "GeoCoordinates", latitude: C.geo.lat, longitude: C.geo.lng },
      openingHoursSpecification: C.hours.map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: h.days, opens: h.open, closes: h.close })),
      hasMap: C.naverMap, sameAs: [C.instagram, C.naverMap],
      parentOrganization: { "@id": "https://www.bodynox.co.kr/#org" },
      priceRange: `1회당 ${Math.min(...per).toLocaleString("ko-KR")}원~${Math.max(...per).toLocaleString("ko-KR")}원`,
      currenciesAccepted: "KRW",
      knowsAbout: ["필라테스", "GARUDA(가루다) 메소드", "체형분석", "보행분석", "족압분석", "운동 컨설팅"],
      potentialAction: { "@type": "ReserveAction", name: "무료 분석 상담 예약", target: C.naverBooking },
      makesOffer: offers,
      employee: I.filter((p) => /Master/.test(p.role)).map((p) => ({ "@type": "Person", name: p.name, alternateName: p.en, jobTitle: p.role,
        ...(p.link ? { sameAs: [p.link.href] } : {}) })) },
    { "@type": "FAQPage", "@id": `${SITE}/#faq`, mainEntity: faq }
  ]
};
src = src.replace(/<!--jsonld-->[\s\S]*?<!--\/jsonld-->/,
  `<!--jsonld--><script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, "\\u003c")}</script><!--/jsonld-->`);
// 캐시 갱신용 버전 표시: 파일 내용이 바뀌면 ?v= 값이 바뀌어 방문자 브라우저가 새 파일을 받음
const { createHash } = await import("node:crypto");
src = src.replace(/(src|href)="([a-z0-9-]+\.(?:js|css))(?:\?v=[\w-]+)?"/g, (m, a, f) => {
  try { return `${a}="${f}?v=${createHash("md5").update(rd(f)).digest("hex").slice(0, 8)}"`; } catch { return m; }
});
writeFileSync(path.join(ROOT, "index.html"), src);

// ---- 3) llms.txt
const won = (n) => n.toLocaleString("ko-KR") + "원";
const rows = (rs) => rs.map(([n, w, d]) => `- ${n}회 ${won(w)} (이용기간 ${d}일, 1회당 ${won(Math.round(w / n))})`).join("\n");
const groups = []; T.days.forEach((d) => { const k = JSON.stringify(d.times), g = groups.at(-1);
  if (g && g.k === k) { g.last = d.day; g.n++; } else groups.push({ k, first: d.day, last: d.day, n: 1, times: d.times }); });
const tt = groups.map((g) => `- ${g.n === 1 ? g.first : g.first + (g.n === 2 ? "·" : "~") + g.last}: ${g.times.join(", ")}`).join("\n");
const llms = `# Bodynox & Garuda 서울역 (바디녹스 서울역)

> 서울역 남산트윈시티 B동 1층에 있는 필라테스·가루다(GARUDA) 스튜디오입니다. 처음 오시면 체형·보행·족압 분석(30분)을 하고, 결과를 바탕으로 개인별 운동 컨설팅을 합니다. 첫 분석 상담은 무료이고, 8주 뒤 재측정도 무료입니다.

## 기본 정보
- 주소: 서울 용산구 한강대로 366 남산트윈시티 B동 1층 (서울역 인근)
- 예약: 네이버 예약 "무료 방문상담" ${C.naverBooking}
- 문의: 카카오톡 ${C.kakaoChat} · 전화 ${C.phone}
- 운영시간: ${C.hours.map((h) => `${h.label} ${h.open}–${h.close}`).join(" · ")} · 공휴일 ${C.closed}
- 무료 분석 상담 시간: ${C.consultHours}
- 인스타그램: @bodynox ${C.instagram}
- 운영: (주)바디녹스인터내셔널 (바디녹스, 2006년부터 필라테스). 같은 브랜드의 광화문 센터는 https://www.bodynox.co.kr

## 첫 방문 순서
1. 분석과 컨설팅 (무료): 체형분석(서 있는 자세의 정렬과 좌우 균형), 보행분석(걸을 때의 움직임), 족압분석(발바닥 압력 분포). 세 가지 합쳐 30분, 결과지 출력.
2. 수업 참여: 개인수업·듀엣수업·그룹수업
3. 8주 뒤 재측정 (무료): 처음 결과와 비교
- 측정 결과는 운동 방향을 정하기 위한 참고 자료이며 의학적 진단이나 치료가 아닙니다.

## 가루다(GARUDA)
- 필라테스의 원리, 요가의 호흡, 무용의 움직임을 아우르는 운동 방법입니다.
- 임용호 대표는 가루다 공식 홈페이지에 한국 마스터 트레이너(Master trainer for South Korea)로 등록되어 있습니다: https://www.thegaruda.net/teachers/yong-ho-lim/
- 강사진: 가루다 마스터 2명(임용호 대표, 홍지영 원장)과 필라테스 강사 ${I.length - 2}명

## 그룹수업 (정원 ${T.capacity}명, 그룹실 ${T.rooms}곳, ${T.updated})
${rows(P.group.rows)}

시간대
${tt}

## 개인수업 (강사 등급별)
${P.personal.levels.map((lv) => `### ${lv.name} (${lv.desc})\n${rows(lv.rows)}`).join("\n")}

## ${P.starter.title}
${P.starter.rows.map(([, , w, d, name]) => `- ${name} ${won(w)}${` (이용기간 ${typeof d === "number" ? d + "일" : d})`}`).join("\n")}

## 듀엣수업 (1인 가격)
${rows(P.duet.rows)}

## 환불 규칙
- ${P.refund.formula}

## 자주 묻는 질문
${faq.map((q) => `- ${q.name} ${q.acceptedAnswer.text}`).join("\n")}

## 페이지
- 홈: ${SITE}/
- 개인정보 처리방침: ${SITE}/privacy.html

(가격·시간표는 ${today} 기준이며 바뀔 수 있습니다.)
`;
writeFileSync(path.join(ROOT, "llms.txt"), llms);

// ---- sitemap.xml
writeFileSync(path.join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}/</loc><lastmod>${today}</lastmod></url>
  <!-- privacy.html 은 noindex 라 사이트맵에 넣지 않는다 (2026-12-05) -->
</urlset>
`);
console.log("완료: index.html(미리 그린 HTML·JSON-LD), llms.txt, sitemap.xml —", offers.length, "개 상품,", faq.length, "개 FAQ");
