# UTM 작성 규칙 · 채널 분류표 (메타 · 네이버 파워링크)

사이트가 광고 클릭을 채널·캠페인별로 구분하려면 **광고 링크에 UTM 이 붙어 있어야** 합니다.
분류 코드는 `lib/attribution.ts` 입니다. 이 문서와 코드가 어긋나면 코드가 기준이니, 규칙을 바꾸면 둘 다 고치세요.

## 1. 공통 규칙
- 파라미터 이름·값은 **영문 소문자 + 숫자 + 하이픈(-)** 으로 씁니다. 공백·대문자·한글은 피합니다 (표기가 갈리면 같은 캠페인이 둘로 집계됩니다).
- `utm_source` = 어디서(매체), `utm_medium` = 어떤 방식(광고 유형), `utm_campaign` = 캠페인 이름. 이 3개는 **항상** 넣습니다.
- `utm_content` = 소재(이미지·영상·문구 이름), `utm_term` = 키워드(검색광고) 또는 타겟 그룹. 가능하면 넣습니다.
- 캠페인 이름 형식: `{YYMM}_{서비스}_{목표}` — 예: `2701_startup_lead`, `2701_outsourcing_lead`, `2701_diagnosis_lead`
- 소재 이름 형식: `{유형}-{번호}` — 예: `video-01`, `img-03`, `carousel-02`
- 광고 링크의 목적지는 해당 서비스 랜딩 주소입니다 (예: `https://www.thegrowcompany.kr/consulting/startup`).
- 같은 링크를 오가는 다른 곳(블로그·카카오 채널·문자·이메일)에도 같은 규칙을 씁니다 (아래 5번).

## 2. 메타(인스타그램·페이스북) 광고
광고 설정의 **URL 매개변수** 칸에 아래를 그대로 붙여 넣습니다. `{{ }}` 는 메타가 광고마다 자동으로 채웁니다.

```
utm_source=meta&utm_medium=paid_social&utm_campaign={{campaign.name}}&utm_content={{ad.name}}&utm_term={{adset.name}}
```

- 광고 캠페인 이름, 광고 세트 이름, 광고 이름을 위 형식(소문자·하이픈)으로 지어 두면 그대로 보고서에 나옵니다.
- 메타는 클릭에 `fbclid` 도 자동으로 붙입니다. 사이트가 같이 저장합니다.
- 주의: 이름에 한글·공백이 있으면 보고서에 `%EC...` 처럼 깨져 보일 수 있습니다.

## 3. 네이버 검색광고(파워링크)
네이버는 클릭 때 `NaPm=...` 을 자동으로 붙이고, 사이트는 이것만으로도 "네이버 파워링크"로 분류합니다.
다만 **캠페인·키워드별 구분**을 하려면 광고그룹의 **추적 URL(URL 파라미터)** 칸에 UTM 을 넣어야 합니다.

```
utm_source=naver&utm_medium=cpc&utm_campaign=2701_startup_lead&utm_content={광고그룹명}&utm_term={키워드}
```

- `utm_campaign` 은 광고그룹(또는 캠페인)마다 직접 적습니다. `{광고그룹명}` · `{키워드}` 같은 자동 치환 변수의 정확한 표기는
  네이버 검색광고 관리자의 "추적 URL 치환 변수 도움말"에서 확인하세요. (표기가 다르면 그 도움말 표기를 따릅니다.)
- `utm_medium=cpc` 가 있으면 파워링크로 분류됩니다 (`naver` + `cpc`/`paid`/`powerlink`).

## 4. 사이트가 자동으로 나누는 채널
| 채널 | 분류 조건 | 보이는 이름(관리자) |
|---|---|---|
| paid_meta | `fbclid` / `utm_source=meta·instagram·facebook` + 유료 매체 | 메타 광고 |
| paid_naver | `NaPm`·`n_media` / `utm_source=naver` + `cpc`·`paid`·`powerlink` | 네이버 파워링크 |
| paid_google | `gclid` / `utm_source=google` + 유료 매체 | 구글 광고 |
| organic_naver · organic_google · organic_other | 검색 사이트에서 UTM 없이 유입 | 네이버·구글·기타 검색 |
| naver_blog | 네이버 블로그 링크 / `utm_source=naver-blog` | 네이버 블로그 |
| social | 광고 아닌 인스타·페이스북·유튜브·스레드 링크 (`utm_medium=social` 등) | SNS |
| kakao | 카카오 링크 / `utm_source=kakao` | 카카오 |
| ai | ChatGPT·Perplexity·Gemini 등에서 유입 | AI 검색 |
| referral | 그 밖의 외부 사이트, UTM 만 있는 유입 | 기타 유입 |
| direct | 주소 직접 입력·즐겨찾기·알 수 없음 | 직접 |

## 5. 광고가 아닌 링크 (광고비를 안 쓰는 곳)
| 곳 | 링크 뒤에 붙일 값 |
|---|---|
| 네이버 블로그 글 | `utm_source=naver-blog&utm_medium=organic&utm_campaign={글 주제}` |
| 인스타 프로필·게시물 링크 | `utm_source=instagram&utm_medium=social&utm_campaign=bio` |
| 카카오 채널 메시지 | `utm_source=kakao&utm_medium=message&utm_campaign={발송 이름}` |
| 문자 | `utm_source=sms&utm_medium=message&utm_campaign={발송 이름}` |

## 6. 유입 보존 규칙 (참고)
- **최초 유입**: 방문자의 첫 방문 정보. 90일 동안 바뀌지 않습니다. 90일이 지나면 새로 시작합니다.
- **마지막 유입**: UTM·광고 클릭 ID·외부 사이트에서 온 마지막 방문. 30일 보존. 주소 직접 입력, 사이트 안 이동, 결제·로그인 뒤 돌아온 방문은 덮어쓰지 않습니다.
- 상담 신청 때 위 두 가지가 자동으로 함께 저장됩니다. 고객이 따로 고르지 않습니다.
- 한계: 저장은 브라우저 안에서 합니다. 사파리·인앱 브라우저는 저장소가 더 짧게 지워지거나 일반 브라우저와 따로 쓰여서,
  인스타 앱 안에서 본 뒤 나중에 사파리로 다시 온 고객은 최초·마지막 유입이 "직접"으로 남을 수 있습니다.
