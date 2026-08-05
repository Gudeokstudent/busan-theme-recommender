import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  collection,
  getDocs,
  getFirestore,
  limit,
  query
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

// badaya-nolja 프로젝트의 웹 앱 설정입니다.
const firebaseConfig = {
  apiKey: 'AIzaSyCI8iei-gL3kUIEhPlcoOjAVjvWRJ6dezQ',
  authDomain: 'badaya-nolja-de9e3.firebaseapp.com',
  projectId: 'badaya-nolja-de9e3',
  storageBucket: 'badaya-nolja-de9e3.firebasestorage.app',
  messagingSenderId: '656188796031',
  appId: '1:656188796031:web:4bef368a6bdbcef4dba34a'
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const fallbackTheme = '풍경';
const statusEl = document.querySelector('#theme-status');
const gridEl = document.querySelector('#places-grid');
const emptyEl = document.querySelector('#empty-message');

const escapeHtml = (value = '') => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

function normalisePlace(place = {}) {
  const name = place.name || place.title || place.placeName || place.MAIN_TITLE || place.mainTitle || '부산 추천 장소';
  const description = place.description || place.desc || place.content || place.ITEMCNTNTS || place.itemcntnts || '부산에서 즐기기 좋은 추천 장소입니다.';
  const imageUrl = place.imageUrl || place.image || place.photo || place.imageData || place.imageUrlNormal || place.MAIN_IMG_NORMAL || place.mainImgNormal || '';
  const address = place.address || place.addr || place.ADDR1 || place.addr1 || '';
  const googleUrl = place.googleUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address} 부산`)}`;
  return { name, description, imageUrl, address, googleUrl };
}

function drawPlaces(rawPlaces) {
  const places = rawPlaces.map(normalisePlace).filter((place) => place.name);
  gridEl.innerHTML = places.map((place, index) => `
    <article class="place-card">
      <div class="place-image">
        ${place.imageUrl
          ? `<img src="${escapeHtml(place.imageUrl)}" alt="${escapeHtml(place.name)} 사진" loading="lazy" />`
          : `<span class="place-placeholder">${['🌊', '🌿', '📷'][index % 3]}</span>`}
      </div>
      <div class="place-info">
        <h3>${escapeHtml(place.name)}</h3>
        <p>${escapeHtml(place.description)}</p>
        ${place.address ? `<small>${escapeHtml(place.address)}</small>` : ''}
        <a class="place-link" href="${escapeHtml(place.googleUrl)}" target="_blank" rel="noreferrer">지도에서 보기 ↗</a>
      </div>
    </article>`).join('');
}

function themeNameFromDocument(data = {}) {
  return data.name || data.theme || data.themeName || data.selectedTheme || data.category || '';
}

function placesFromDocument(data = {}) {
  const candidates = [data.places, data.recommendations, data.items, data.touristSpots, data.destinations];
  return candidates.find(Array.isArray) || [];
}

async function loadThemeData() {
  const themesSnapshot = await getDocs(query(collection(db, 'themes'), limit(50)));
  const documents = themesSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  const first = documents[0] || {};
  const theme = themeNameFromDocument(first) || fallbackTheme;
  const embeddedPlaces = documents.flatMap(placesFromDocument);
  return { theme, places: embeddedPlaces };
}

async function loadRecommendations() {
  statusEl.textContent = '테마와 추천 장소를 불러오는 중이에요...';
  emptyEl.classList.add('hidden');
  gridEl.innerHTML = '';

  try {
    const { theme, places } = await loadThemeData();
    statusEl.textContent = `# ${theme}`;

    // 현재 프로젝트의 themes 문서에 places 배열이 있으면 우선 사용합니다.
    if (places.length) {
      drawPlaces(places);
      return;
    }

    // 추천 장소가 별도 컬렉션에 저장된 경우를 위한 읽기 전용 연결입니다.
    const placeCollections = ['places', 'touristSpots', 'recommendations', 'community_posts'];
    for (const collectionName of placeCollections) {
      const snapshot = await getDocs(query(collection(db, collectionName), limit(50)));
      const allPlaces = snapshot.docs.map((doc) => doc.data());
      const keywords = {
        '스릴': ['스릴', '모험', '번지', '레저', '익스트림'],
        '풍경': ['바다', '해변', '전망', '공원', '풍경', '산', '노을'],
        '액티비티': ['체험', '축제', '공연', '스포츠', '활동'],
        '역사 문화': ['역사', '문화', '박물관', '유적', '전시'],
        '가족여행': ['가족', '아이', '어린이', '체험'],
        '맛집': ['맛집', '음식', '먹거리', '시장', '식당'],
        '휴양': ['휴양', '힐링', '공원', '온천', '해변'],
        '카페': ['카페', '커피', '디저트'],
        '사진명소': ['사진', '포토', '전망', '노을', '야경'],
        '친구여행': ['축제', '공연', '체험', '맛집', '카페']
      };
      const themeKeywords = keywords[theme] || [theme];
      const matchingPlaces = allPlaces.filter((place) => {
        const text = JSON.stringify(place).toLowerCase();
        return themeKeywords.some((keyword) => text.includes(keyword.toLowerCase()));
      });
      if (matchingPlaces.length) {
        drawPlaces(matchingPlaces);
        return;
      }
    }

    emptyEl.textContent = `“${theme}” 테마에 연결된 관광지 데이터가 아직 없습니다.`;
    emptyEl.classList.remove('hidden');
  } catch (error) {
    console.error(error);
    statusEl.textContent = `# ${fallbackTheme}`;
    emptyEl.textContent = 'Firebase 데이터를 읽지 못했습니다. Firestore 읽기 권한과 컬렉션 이름을 확인해 주세요.';
    emptyEl.classList.remove('hidden');
  }
}

document.querySelector('#refresh-button').addEventListener('click', loadRecommendations);
loadRecommendations();
