# 혼살랩 · 1인 가구 핫딜 모아보기

혼살랩이 직접 확인한 1인 가구 자취템·핫딜을 **할인율 구간별**로 모아 보여 주는 정적 웹사이트입니다.
HTML/CSS/JS + `deals.json` 만으로 동작하고, GitHub Pages에서 바로 열립니다.

- 탭: 🔥 40%↑ 초특가 핫딜 / 30%대 / 20%대 / 10%대
- 모든 카드에 **확인 시각 · 평소가 근거 · 배송 조건** 표기
- 상단 고정 대가성 문구: "이 페이지의 링크를 통해 구매가 이루어질 경우 제휴 활동(쿠팡 파트너스, 캐치셀 등)의 일환으로 일정액의 수수료를 제공받을 수 있습니다."
- 하단 공통 안내: "가격과 재고는 작성 시점 기준이며 판매처 사정에 따라 바뀔 수 있습니다."

## 파일

| 파일 | 역할 |
| --- | --- |
| `index.html` | 화면 뼈대(헤더·대가성 문구·탭·푸터) |
| `style.css` | 스타일 (모바일·PC 반응형) |
| `app.js` | `deals.json`을 읽어 구간별로 카드 렌더링 |
| `deals.json` | **상품 데이터 (여기만 고치면 사이트가 바뀝니다)** |

## 로컬에서 보기

`index.html`을 파일로 바로 열면 브라우저 보안 설정 때문에 `deals.json`을 읽지 못합니다. 폴더에서 간단한 서버를 띄워 주세요.

```bash
cd honsal-lab-site
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000
```

## 딜 추가하는 법

`deals.json`의 `deals` 배열에 항목을 하나 더 넣고 `updatedAt`을 고칩니다.

```json
{
  "id": "고유-아이디",
  "title": "상품명",
  "image": "img/파일명.jpg",
  "imageAlt": "상품 사진 설명",
  "options": ["옵션1", "옵션2"],
  "summary": "한 줄 설명 (선택)",
  "price": 10900,
  "normalPrice": 13639,
  "discountPercent": 20.1,
  "tier": "20",
  "seller": "캐치셀",
  "linkType": "제휴 링크",
  "shipping": "무료배송",
  "conditions": "쿠폰·회원 조건 없음 · 1회 최대 10개",
  "stock": "판매 중",
  "priceBasis": "평소가 근거 (예: 쿠팡 최근 3주 평균 13,639원 대비 약 20.1% 할인)",
  "checkedAt": "2026-12-13 12:44 KST",
  "checkedMethod": "확인 방법",
  "verifiedBy": "혼살랩 가격 검증(피클)",
  "caution": "구매 전 확인할 점 (선택)",
  "url": "https://link.catchsell.co.kr/...",
  "badge": "20%대"
}
```

- `tier`는 `"40up" | "30" | "20" | "10"` 중 하나입니다. 비워 두면 `discountPercent`로 자동 분류합니다(40↑ / 30~40 / 20~30 / 10~20).
- `image`는 저장소 안의 사진 경로(예: `img/narangd-cider-350-20.jpg`)입니다. 비우면 카드에 사진 없이 글만 나옵니다.
- 사진은 세로로 긴 상품컷도 잘리지 않게 `object-fit: contain`으로 카드 왼쪽에 보여 줍니다.
- `discountPercent`는 **최근 가격 이력이나 다른 판매처 최저가를 근거로 계산한 값**만 넣습니다. 판매자 표시 정가는 근거로 쓰지 않습니다.
- 10% 미만이거나 근거가 없는 항목은 이 사이트(핫딜)에 넣지 않습니다.
- `tiers[].empty` 문구를 바꾸면 빈 구간 안내 문구가 바뀝니다.

## 표기 원칙
- 숫자는 확인한 값만 씁니다. 확인 시각(날짜·시각·KST)을 함께 적습니다.
- 건강기능식품·의료기기는 싣지 않습니다.
- 제휴 판매처: 쿠팡 파트너스, 네이버 브랜드 커넥트, 토스쇼핑 쉐어링크 (그 외는 캐치셀 등 제휴 링크 경유 시 명시).
- 카드의 구매 버튼에는 `rel="noopener sponsored"`가 붙어 있습니다.

## 공개 (GitHub Pages)

GitHub의 `honsal-lab` 조직에 빈 공개 저장소(`honsal-lab/honsal-lab`)를 만든 뒤:

```bash
bash ../handoffs/🌐-혼살랩-웹사이트-구축-및-팀-협업/deploy.sh
# 또는
git remote add origin https://github.com/honsal-lab/honsal-lab.git
git push -u origin main
```

그다음 저장소 **Settings → Pages → Source: Deploy from a branch → main / (root) → Save**.
1~2분 뒤 `https://honsal-lab.github.io/honsal-lab/` 에서 열립니다.

