# 2026 공무원 계산기 — 정적 웹사이트 시안

공무원 봉급·실수령액, 연가보상비, 국내 출장 여비를 계산하는 **서버 없는 정적 웹사이트**입니다.
HTML/CSS/JS 파일만으로 동작하므로 Cloudflare Pages, Vercel, Netlify, GitHub Pages 어디에나
**0원으로 배포**할 수 있습니다. 데이터베이스·백엔드·빌드 도구가 필요 없습니다.

## 현재 배포 주소

- 사이트: <https://nannanii.github.io/gongmuwon-calc/>
- 저장소: <https://github.com/NanNaNii/gongmuwon-calc> (GitHub Pages, `main` 브랜치 루트)
- 수정 후 `git push` 하면 1~2분 안에 자동으로 다시 배포됩니다.

---

## 1. 폴더 구조

```
tools/gongmuwon-calc/
├── index.html            메인 페이지 (3개 탭 계산기 + 계산 근거 + FAQ)
├── privacy.html          개인정보처리방침·쿠키 안내 (애드센스 심사 필수)
├── about.html            사이트 소개·계산 기준·면책공고
├── robots.txt            검색 로봇·애드센스 크롤러 허용
├── sitemap.xml           사이트맵 (3개 URL)
├── assets/
│   ├── style.css         전체 스타일 (반응형, 다크테마 없음)
│   └── app.js            계산 엔진 + 화면 연결 (외부 라이브러리 0개)
└── tests/
    ├── calc.test.js      계산 검증 (Node용)
    ├── run_tests.py      계산 검증 (Python + QuickJS 실행기)
    ├── check_html.py     HTML 태그·id·메타태그·링크 정적 점검
    ├── dom_shim.js       검증용 최소 DOM 흉내
    ├── dom_smoke.js      화면 연결 스모크 테스트 (118개 항목)
    └── run_dom_test.py   스모크 테스트 실행기 (Python + QuickJS)
```

`index.html` 하나만 열어도 계산기가 동작합니다. CSS·JS를 인라인으로 합치고 싶다면
`assets/style.css`와 `assets/app.js` 내용을 각각 `<style>`, `<script>`로 붙여 넣으면 됩니다.

---

## 1-1. 3단계로 배포하기 (요약)

1. **도메인 값 치환** — 3장 표의 `https://gongmuwon-calc.pages.dev/`를 실제 주소로 바꿉니다.
2. **업로드** — `tools/gongmuwon-calc` 폴더 **안의 내용물**을 Cloudflare Pages에 올립니다.
3. **확인** — `https://주소/`, `/privacy.html`, `/about.html`, `/sitemap.xml`, `/robots.txt`가 모두 열리는지 봅니다.

애드센스는 그다음 단계입니다 (6장). 승인 전에는 광고 코드를 넣지 마세요.

> `tests/` 폴더는 검증용이므로 배포에서 빼도 됩니다. 빼면 사이트 용량이 약 12KB 줄어듭니다.
> `assets/` 폴더는 반드시 함께 올려야 합니다(빼면 스타일과 계산이 동작하지 않습니다).

---

## 2. 로컬에서 미리 보기

파일을 더블클릭해도 되지만, 배포 환경과 동일하게 확인하려면 로컬 서버를 띄우는 편이 좋습니다.

```bash
cd tools/gongmuwon-calc
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000 접속
```

---

## 3. 배포 전에 반드시 바꿀 값

| 파일 | 위치 | 현재 값(예시) | 바꿀 값 |
|---|---|---|---|
| `index.html` | `<link rel="canonical">`, `og:url`, JSON-LD 3곳 | `https://gongmuwon-calc.pages.dev/` | 실제 도메인 |
| `privacy.html` | `canonical`, `og:url` | 위와 같음 | 실제 도메인 |
| `about.html` | `canonical`, `og:url` | 위와 같음 | 실제 도메인 |
| `sitemap.xml` | `<loc>` 3곳 | 위와 같음 | 실제 도메인 |
| `robots.txt` | `Sitemap:` | 위와 같음 | 실제 도메인 |
| `privacy.html`, `about.html` | 문의 이메일 | `gongmuwon.calc.help@gmail.com` (문의 전용 · 교체 완료) | (필요 시 변경) |
| `index.html` | `[광고 슬롯 ①~⑤]` 주석 | `ca-pub-XXXXXXXXXXXXXXXX` | 애드센스 승인 후 본인 ID |

> 도메인을 정하지 않았다면 Cloudflare Pages가 주는 `프로젝트이름.pages.dev` 주소를
> 그대로 써도 됩니다. 나중에 도메인을 붙이면 위 값만 일괄 치환하면 됩니다.

---

## 4. Cloudflare Pages 무료 배포

Cloudflare Pages 무료 플랜은 **정적 요청·대역폭 무제한**이라 이 사이트에 적합합니다.

### 방법 A — 파일 직접 업로드 (가장 빠름, Git 필요 없음)

1. <https://dash.cloudflare.com> 가입 → 좌측 **Workers & Pages** → **Create** → **Pages** → **Upload assets**
2. 프로젝트 이름 입력 (예: `gongmuwon-calc`) → **Create project**
3. `tools/gongmuwon-calc` 폴더 **안의 내용물**(index.html, privacy.html, about.html, robots.txt,
   sitemap.xml, assets/ 폴더)을 통째로 드래그해 업로드
   - ⚠️ `tools/` 상위 폴더가 아니라 **`gongmuwon-calc` 폴더 안의 파일들**을 올려야
     `https://프로젝트.pages.dev/index.html`이 루트에서 열립니다.
4. **Deploy site** → `https://프로젝트이름.pages.dev` 접속 확인

### 방법 B — GitHub 연동 (수정할 때 자동 배포)

1. 이 폴더를 GitHub 저장소에 올립니다.
   ```bash
   cd tools/gongmuwon-calc
   git init
   git add .
   git commit -m "2026 공무원 계산기 초기 배포"
   git branch -M main
   git remote add origin https://github.com/<사용자>/gongmuwon-calc.git
   git push -u origin main
   ```
2. Cloudflare 대시보드 → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**
3. 저장소 선택 → 빌드 설정은 아래처럼 **비워 둡니다** (빌드 과정이 없음).
   - Framework preset: `None`
   - Build command: (비움)
   - Build output directory: `/` (또는 저장소 루트에 파일을 올린 경우 `/`)
   - 저장소 루트가 `tools/gongmuwon-calc`라면 output directory를 `.`으로
4. **Save and Deploy** → 이후 `git push`마다 자동 재배포

### 대체 호스팅

| 서비스 | 무료 조건 | 배포 방법 |
|---|---|---|
| **Vercel** | 개인 프로젝트 무료, 대역폭 100GB/월 | `vercel` CLI 또는 Git 연동, Framework `Other` |
| **Netlify** | 대역폭 100GB/월 | 폴더 드래그 앤 드롭 |
| **GitHub Pages** | 공개 저장소 무료 | 저장소 Settings → Pages → Branch `main` / root |

---

## 5. 도메인 연결 (선택)

1. **도메인 준비** — Cloudflare Registrar(원가 판매), 가비아, 후이즈 등에서 구입.
   `.com`은 연 1만~2만 원대, `.kr`은 연 2만 원 안팎입니다.
2. **Cloudflare Pages** → 프로젝트 → **Custom domains** → **Set up a custom domain** → 도메인 입력
3. 도메인이 Cloudflare에 없다면 안내되는 **CNAME 레코드**를 등록기관 DNS에 추가
   (예: `www` → `프로젝트이름.pages.dev`)
4. 인증서(HTTPS)는 자동 발급되며 보통 수 분 내 적용됩니다.
5. 연결 후 3장의 표에 있는 도메인 값을 새 도메인으로 모두 교체하고 다시 배포하세요.

---

## 6. 구글 애드센스 신청 체크리스트

### 6-1. 신청 전 준비 (심사 통과율을 좌우)

- [ ] 사이트가 **HTTPS**로 열린다 (Cloudflare Pages는 기본 제공)
- [ ] `index.html`이 정상 동작하고 모바일에서도 깨지지 않는다
- [ ] **개인정보처리방침**(`privacy.html`)과 **사이트 소개·면책공고**(`about.html`)가 있다
- [ ] 본문 콘텐츠가 충분하다 — 이 시안은 탭별 계산 공식·법령 근거·FAQ를 포함해
      **본문 텍스트만 약 8,300자**(소개 2,500자·개인정보 2,700자 별도)입니다. 여기에 다음을 더하면 더 안전합니다.
  - 실제 사용 후기·사례(예: "9급 1호봉 1년차 실제 수령 내역")
  - 2025년 대비 2026년 인상률 비교 글
  - 지방공무원·경찰·소방·교원 등 직종별 차이 설명
- [ ] `robots.txt`에서 크롤링을 막지 않는다 (이 시안은 전체 허용)
- [x] `sitemap.xml`의 도메인이 실제 도메인과 같다
- [x] 문의 이메일이 실제로 수신된다 (`gongmuwon.calc.help@gmail.com`)

### 6-2. 신청 절차

1. <https://adsense.google.com> → Google 계정으로 로그인 → **시작하기**
2. 사이트 URL 입력 (예: `https://gongmuwon-calc.pages.dev`)
3. **국가·결제 수령 정보** 입력 (본인 확인, 세금 정보 — 한국은 사업자 없이 개인으로 가능)
4. **사이트 소유 확인** — 아래 중 하나
   - `ads.txt` 파일을 루트에 추가 (권장, 6-3 참고)
   - `<head>`에 메타태그 삽입: `<meta name="google-adsense-account" content="ca-pub-XXXXXXXXXXXXXXXX">`
   - Cloudflare Pages에 애드센스가 주는 HTML 파일 업로드
5. **검토 요청** → 보통 **2주~4주** 소요 (콘텐츠가 적으면 더 오래 걸리거나 거절)

### 6-3. ads.txt 파일 만들기 (승인 후)

루트에 `ads.txt` 파일을 만들고 아래 한 줄을 넣습니다. `ca-pub-` 뒤 16자리 숫자를
애드센스 화면의 **계정 → 설정 → 계정 정보**에서 확인한 값으로 바꿉니다.

```
google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
```

배포 후 `https://도메인/ads.txt` 로 접속해 내용이 보이면 정상입니다.

### 6-4. 광고 슬롯 넣기

`index.html` 안에 `[광고 슬롯 ①]` ~ `[광고 슬롯 ⑤]` 주석이 5곳 있습니다.
(상단 1곳, 본문 중간 3곳, 하단 1곳)

1. `</head>` 앞에 승인 스크립트를 넣습니다.
   ```html
   <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX" crossorigin="anonymous"></script>
   ```
2. 각 슬롯 주석 안의 `<ins class="adsbygoogle" ...>` 코드에서
   `data-ad-client`(계정 ID)와 `data-ad-slot`(광고 단위 ID)을 본인 값으로 바꿉니다.
3. 그 코드의 주석 기호를 지우고, 바로 아래 안내용 `<div class="ad-slot">광고 영역 · …</div>`는 삭제합니다.
4. 애드센스에서 광고 단위를 만들 때 형식은 **반응형 디스플레이**를 권장합니다.

### 6-5. 자주 나오는 거절 사유와 대응

| 거절 사유 | 대응 |
|---|---|
| 콘텐츠 부족 / 가치가 낮은 콘텐츠 | 탭별 글을 늘리고, 실제 사례·비교 글을 2~3편 추가. 계산기만 있는 페이지는 반려되기 쉽습니다. |
| 개인정보처리방침 없음 | `privacy.html` 링크가 모든 페이지 하단에 있는지 확인 (이 시안은 있음) |
| 사이트에 접속할 수 없음 | 도메인 오타, HTTPS 미적용, 배포 실패 여부 확인 |
| 크롤링 차단 | `robots.txt`의 `Disallow: /` 삭제, 로그인 벽 제거 |
| 저작권 침해 | 타 사이트 표·이미지 무단 복제 금지. 이 시안의 봉급표는 법령 별표를 직접 입력한 것입니다. |
| 광고 과다 | 승인 전에는 광고 코드를 넣지 말고, 빈 슬롯 자리(`div.ad-slot`)만 두는 것이 안전합니다. |

> 승인 전에는 `div.ad-slot`(점선 안내 박스)을 그대로 두거나 `display:none` 처리하세요.
> 승인 후 광고 코드로 교체하면 됩니다.

---

## 7. 2027년 이후 자료 갱신

매년 1월 초에 봉급표와 보험료율이 바뀝니다. 아래만 고치면 됩니다.

| 항목 | 파일 | 위치 |
|---|---|---|
| 봉급표(계급·호봉별) | `assets/app.js` | `PAY_TABLE_2026` 객체 (9급~5급 배열, 1호봉부터 순서대로) |
| 정액급식비·직급보조비 | `assets/app.js` | `RATES.mealAllowance`, `POSITION_ALLOWANCE` |
| 건강보험료율·장기요양 | `assets/app.js` | `RATES.healthRate`(본인부담률), `RATES.ltcRate` |
| 공무원연금 기여금 | `assets/app.js` | `RATES.pensionRate` |
| 출장 여비 단가 | `assets/app.js` | `RATES.travelPerDay`, `RATES.localTravelLong/Short`, `LODGING_CAP` |
| 화면에 보이는 표·문구 | `index.html` | 1~10호봉 표, 수당 표, 공제 표, 연도 표기 |
| 연도 표기 | `index.html`, `about.html`, `privacy.html` | 제목·푸터의 "2026" |

갱신 후 반드시 아래 검증을 다시 돌리세요. 봉급표를 고치면 검증 스크립트의 기대값도 함께 고쳐야 합니다.

```bash
node tests/calc.test.js          # Node가 있을 때 (계산 126개 항목)
python3 tests/run_tests.py       # Node가 없을 때 (pip install quickjs 필요)
python3 tests/check_html.py      # HTML 구조·링크·메타태그 점검
python3 tests/run_dom_test.py    # 화면 연결 스모크 테스트 118개 항목
```

> Node가 없는 환경에서는 `python3 -m pip install quickjs`로 자바스크립트 엔진을 설치하면 됩니다.
> 세 스크립트 모두 외부 라이브러리 없이 돌아갑니다.

---

## 8. 계산 기준 요약 (2026년)

| 항목 | 값 | 근거 |
|---|---|---|
| 9급 1호봉 봉급 | 2,133,000원 | 공무원보수규정 별표 3 |
| 7급 1호봉 봉급 | 2,317,100원 | 위와 같음 |
| 정액급식비 | 160,000원 (비과세) | 공무원수당규정 제18조 |
| 직급보조비 | 9·8급 175,000 / 7급 180,000 / 6급 185,000 / 5급 250,000 | 같은 규정 별표 15 |
| 정근수당 가산금 | 5년 미만 30,000 ~ 25년 이상 130,000 (매월) | 같은 규정 별표 2 |
| 정근수당 | 월봉급액의 10~50% (1·7월) | 같은 규정 제7조 |
| 명절휴가비 | 월봉급액의 60% (설·추석) | 같은 규정 제18조의3 |
| 시간외근무수당 단가 | 9급 10,949 / 8급 12,113 / 7급 12,368 / 6급 13,692 / 5급 16,053원 | 같은 규정 제15조·별표 12 |
| 대우공무원수당 | 월봉급액 × 4.1% | 같은 규정(대우공무원) |
| 연가보상비(급여 포함분) | 월봉급액 × 86% ÷ 30 × 일수 | 같은 규정 제18조의5 |
| 원 단위 표기 | 시간외근무수당·대우공무원수당·연가보상비·지방소득세·장기요양보험료는 10원 미만 절사 | 급여명세서 표기 방식 |
| 원천징수 세금적용률 | 80% / 100% / 120% (기본 100%) | 소득세법 시행령 제194조 |
| 연금 기여금 | 과세 월보수 × 9% | 공무원연금법 |
| 건강보험료 | 보수월액 × 3.595% | 2026년 보험료율 7.19%의 1/2 |
| 장기요양보험료 | 건강보험료 × 13.14% | 2026년 보험료율 0.9448% |
| 연가보상비 1일 단가 | 월봉급액 × 86% ÷ 30 (최대 20일) | 공무원수당규정 제18조의5 |
| 관내 출장 | 4시간 이상 20,000원 / 미만 10,000원 | 공무원 여비 규정 제18조 |
| 관외 출장 | 일비·식비 각 25,000원, 숙박비 서울 100,000·광역시 80,000·그 밖 70,000원 | 같은 규정 별표 2 |

---

## 9. 실제 보수지급명세서 샘플 (검증 기준)

`assets/app.js` 의 `SAMPLE_PRESETS['7-9-real']` 은 2026년 12월 보수지급명세서
(행정주사보 09호봉 = 7급 9호봉, 세금적용률 80%)의 값을 그대로 옮긴 것이고,
계산기가 이 값들을 **1원 단위까지** 재현하는지 테스트가 확인합니다.

| 구분 | 금액 |
|---|---|
| 보수계 (봉급 3,027,100 · 시간외 197,880 · 가족 40,000 · 정근가산 60,000 · 대우 124,110 · 직급보조 180,000 · 급식 160,000 · 연가보상 347,100 · 특수직무 30,000) | 4,166,190 |
| 일반공제계 (소득세 181,570 · 지방소득세 18,150 · 일반기여금 400,150 · 건강보험 144,020 · 장기요양 18,920) | 762,810 |
| 기타공제계 (상조회비 8,000 · 공제회 상환금 16,230 · 출자금 50,000) | 74,230 |
| 공제계 | 837,040 |
| 실수령액 | 3,329,150 |

프리셋에는 명세서에 찍힌 일반기여금·건강보험료·소득세(400,150 / 144,020 / 181,570)에서
역산한 `pensionBase` 4,446,110원, `healthBase` 4,006,120원과 `incomeTaxOverride` 181,570원이
함께 들어 있습니다. 소득세를 자동 추정으로 두면 이 값과 차이가 나므로(추정식은 간이세액표를
단순화한 근사식), 화면의 '세금·공제 상세'에서 직접 입력할 수 있게 했습니다.

```bash
python3 tests/run_tests.py | tail -30     # [13] 실제 명세서 샘플 검증 항목 확인
```

---

## 10. 참고 링크

- 인사혁신처 2026년 봉급표: <https://www.mpm.go.kr/mpm/info/resultPay/bizSalary/2026/>
- 국가법령정보센터(공무원보수규정): <https://www.law.go.kr>
- 국가법령정보센터(공무원수당 등에 관한 규정): <https://www.law.go.kr>
- 국가법령정보센터(공무원 여비 규정): <https://www.law.go.kr>

---

## 11. 라이선스·면책

- 이 사이트의 코드는 자유롭게 수정·배포할 수 있습니다.
- 봉급표·수당 금액은 법령 별표를 옮긴 것으로, 법령 원문의 저작권은 국가에 있습니다.
- 계산 결과는 **참고용**이며, 정본은 소속 기관의 급여명세서와 국가법령정보센터 원문입니다.
- 이 사이트는 정부·공공기관과 무관한 개인 운영 사이트입니다. 운영자 정보와 문의처를
  `about.html`, `privacy.html`에 실제 값으로 채운 뒤 공개하세요.
