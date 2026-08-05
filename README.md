# 부산 취향 여행

다른 웹사이트에서 선택한 테마를 Firebase Firestore에서 읽어 부산 관광지를 추천하는 웹사이트입니다.

## 현재 연결된 Firebase 프로젝트

- 프로젝트: `badaya-nolja`
- 프로젝트 ID: `badaya-nolja-de9e3`
- 웹 앱: `badaya-nolja-web`

기존 Firebase 프로젝트의 데이터를 삭제하거나 수정하지 않고, `themes` 컬렉션과 추천 장소 컬렉션을 읽기만 합니다.

## 데이터 연결 방식

사이트는 우선 `themes` 컬렉션을 읽습니다. 테마 문서에 다음과 같은 필드가 있으면 바로 카드로 표시합니다.

```json
{
  "name": "풍경",
  "places": [
    {
      "name": "광안리해수욕장",
      "description": "바다 풍경을 즐기기 좋은 부산 명소입니다.",
      "imageUrl": "https://example.com/photo.jpg",
      "address": "부산 수영구 광안해변로",
      "googleUrl": "https://www.google.com/maps/search/?api=1&query=광안리해수욕장"
    }
  ]
}
```

`themes` 문서에 장소 배열이 없으면 `places`, `touristSpots`, `recommendations` 컬렉션도 읽어 현재 테마와 일치하는 자료를 찾습니다.

## 실행

브라우저에서 `file://`로 직접 열기보다 Live Server 같은 로컬 서버를 사용하세요.

```bash
npx serve .
```

## 공공데이터 API

`functions/index.js`에는 부산 공공데이터 API 연동 코드가 포함되어 있습니다. API 키는 코드에 넣지 말고 Firebase Secret으로 저장하세요.

```bash
firebase functions:secrets:set DATA_GO_KR_SERVICE_KEY
cd functions
npm install
firebase deploy --only functions
```

API 상세 페이지: https://www.data.go.kr/data/15063506/openapi.do

## 배포

```bash
firebase login
firebase use badaya-nolja-de9e3
firebase deploy --only hosting
```
