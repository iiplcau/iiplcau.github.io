# IIPL 홈페이지

중앙대학교 지능형 정보처리 연구실(IIPL) 홈페이지입니다. GitHub Pages로 배포되며, 주소는 https://iiplcau.github.io 입니다.

## 내용 업데이트

HTML을 고칠 필요 없이 아래 데이터 파일만 수정하면 됩니다. GitHub에서 파일을 열고 연필 아이콘으로 편집한 뒤 Commit하면 1~2분 안에 사이트에 반영됩니다.

| 파일 | 내용 |
| --- | --- |
| `publications.json` | 논문 목록. 위에 있을수록 최신으로 표시됩니다 |
| `news.json` | 홈 화면의 소식. 위에서 8개가 먼저 보입니다 |
| `people.json` | 멤버 목록 (그룹별) |
| `projects.json` | 연구 과제 목록. 홈 화면의 진행 과제 수도 여기서 계산됩니다 |
| `gallery.json` | Gallery 페이지의 행사별 사진 목록. 사진 파일은 `gallery/` 폴더에 있습니다 |

### 논문 추가 예시

`publications.json` 맨 앞(`[` 바로 다음)에 아래 형식으로 추가하고, 항목 사이에 쉼표를 넣어 주세요.

```json
{
  "title": "Paper Title",
  "authors": "First Author, Second Author, YoungBin Kim",
  "venue": "The 2027 Conference on ... (ACL 2027)",
  "badge": "ACL 2027",
  "type": "conference",
  "year": 2027,
  "tags": ["Findings"],
  "links": [{ "label": "Paper", "url": "https://aclanthology.org/..." }],
  "photo": "gallery/2027-07-acl-2.jpg"
},
```

- `type`: `conference`, `journal`, `workshop` 중 하나
- `tags`: `Findings`, `Oral`, `Spotlight`, `Demo`, `Short` 등. 없으면 `[]`
- `links`: 없으면 `[]`
- `photo`: 발표 사진이 `gallery/` 폴더에 있으면 그 경로를 적습니다. 논문 옆에 작은 사진이 붙고, Gallery에서 그 사진을 열면 논문 제목이 함께 나옵니다. 없으면 이 줄을 빼면 됩니다
- 홈 화면의 "Recent acceptances"와 People 페이지의 최근 논문은 이 파일에서 자동으로 계산됩니다. "Recent acceptances"에는 가장 최근 두 해의 학회 논문(`conference`)만 나옵니다.

### 소식 추가 예시

```json
{ "year": "2027", "kind": "Paper", "text": "Three papers accepted to ACL 2027." },
```

`kind`는 `Paper`, `Award`, `Grant`, `Service` 중 하나입니다. `Paper` 소식에 논문의 `badge`와 같은 학회 이름(예: `ACL 2027`)이 들어 있으면 그 논문 목록으로 자동 연결됩니다.

### 멤버 추가 예시

```json
{ "ko": "홍길동", "en": "Gildong Hong", "photo": "", "homepage": "" }
```

사진은 얼굴이 가운데 오도록 정사각형(400×400px 정도)으로 자른 JPG를 `people/` 폴더에 올리고 `"photo": "people/gildong-hong.jpg"`처럼 적으면 됩니다. 사진이 없으면 `""`로 두면 이름을 크게 쓴 타일이 나옵니다. 홈 화면 맨 아래 명단도 이 파일에서 만들어집니다.

### 과제 추가 예시

```json
{ "title": "과제명", "funder": "한국연구재단 중견연구", "period": "2026~2029", "role": "연구책임자", "status": "ongoing" },
```

- `role`: `연구책임자` 또는 `공동연구원`
- `status`: 진행 중이면 `ongoing`, 끝나면 `completed`로 바꾸면 됩니다

### 사진 추가 예시

1. 사진을 가로 1200px 정도의 JPG로 줄여 `gallery/` 폴더에 올립니다 (예: `gallery/2026-11-emnlp-1.jpg`)
2. `gallery.json` 맨 앞에 행사를 추가합니다

```json
{
  "date": "2026.11",
  "title": "EMNLP 2026",
  "place": "City, Country",
  "photos": [
    { "src": "gallery/2026-11-emnlp-1.jpg", "w": 1200, "h": 900 }
  ]
},
```

`w`, `h`는 사진의 가로, 세로 픽셀 크기입니다. 사진을 자르지 않고 줄을 맞추는 데 쓰이니 실제 비율과 같게 적어 주세요. 각 행사의 첫 번째 사진은 홈 화면 "At conferences, together"에도 나옵니다.

GitHub 웹 화면에서는 한 번에 100개까지만 올릴 수 있으니 사진이 많으면 나눠서 올려 주세요.

## 홈 화면 사진

사진은 `stills/` 폴더에 있고, 어떤 사진을 쓰는지는 `index.html`에 적혀 있습니다.

- 첫 화면 단체 사진: `opening.jpg` (1600×775), 휴대폰과 세로 화면용 `opening-tall.jpg` (960×720). 사진을 바꾸면 `index.html`에 있는 사진 설명(학회와 도시)도 같이 고쳐 주세요
- 연구 분야 사진: 880×550. 논문 이름과 링크도 `index.html`에 있습니다

## 주의

- JSON은 쉼표 하나만 빠져도 해당 섹션이 표시되지 않습니다. 수정 후 사이트에서 확인하고, 문제가 있으면 직전 커밋으로 되돌리면 됩니다.
- 연구 주제, 교수 소개, 모집 안내 같은 고정 문구는 `index.html`과 `people.html`에 있습니다.
