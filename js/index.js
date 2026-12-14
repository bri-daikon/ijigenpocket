const searchInput = document.getElementById('toolSearch');
const toolSections = document.querySelectorAll('.tool-section');
const noResults = document.getElementById('noResults');
const favoritesSection = document.getElementById('favoritesSection');
const favoritesGrid = document.getElementById('favoritesGrid');
const favoritesCount = document.getElementById('favoritesCount');
const clearFavoritesBtn = document.getElementById('clearFavoritesBtn');

const FAVORITES_STORAGE_KEY = 'ijigenpocket_favorites';

// 各セクションの元カード一覧（hrefをキーに管理）
const originalCards = Array.from(document.querySelectorAll('.tool-section .tool-card'));
const cardMap = new Map();

function loadFavorites() {
    try {
        const saved = localStorage.getItem(FAVORITES_STORAGE_KEY);
        const parsed = saved ? JSON.parse(saved) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function saveFavorites(list) {
    try {
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(list));
    } catch {
        // localStorageが使用できない環境ではメモリ上のみで動作
    }
}

let favorites = loadFavorites();

function createFavButton(toolId, isFav) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fav-btn' + (isFav ? ' is-favorite' : '');
    btn.dataset.toolId = toolId;
    btn.title = isFav ? 'お気に入りから解除' : 'お気に入りに追加';
    btn.setAttribute('aria-label', btn.title);
    btn.setAttribute('aria-pressed', String(isFav));
    btn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
        </svg>
    `;
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavorite(toolId);
    });
    return btn;
}

function updateButtonState(btn, isFav, animate = false) {
    btn.classList.toggle('is-favorite', isFav);
    btn.title = isFav ? 'お気に入りから解除' : 'お気に入りに追加';
    btn.setAttribute('aria-label', btn.title);
    btn.setAttribute('aria-pressed', String(isFav));
    if (animate && isFav) {
        btn.classList.remove('pop');
        void btn.offsetWidth;
        btn.classList.add('pop');
    }
}

function renderFavorites() {
    if (!favoritesSection || !favoritesGrid) return;

    // 存在するカードのみに正規化
    const validFavorites = favorites.filter(id => cardMap.has(id));
    if (validFavorites.length !== favorites.length) {
        favorites = validFavorites;
        saveFavorites(favorites);
    }

    favoritesGrid.innerHTML = '';

    favorites.forEach(toolId => {
        const original = cardMap.get(toolId);
        if (!original) return;

        const clone = original.cloneNode(true);
        clone.classList.remove('card-hidden');

        // クローン内の星ボタンにイベントを再設定
        const existingBtn = clone.querySelector('.fav-btn');
        if (existingBtn) {
            existingBtn.remove();
        }
        clone.appendChild(createFavButton(toolId, true));
        favoritesGrid.appendChild(clone);
    });

    if (favoritesCount) {
        favoritesCount.textContent = String(favorites.length);
    }

    // 検索中は重複を防ぐためお気に入りセクションを隠す
    const isSearching = searchInput && searchInput.value.trim().length > 0;
    if (favorites.length > 0 && !isSearching) {
        favoritesSection.classList.remove('hidden');
    } else {
        favoritesSection.classList.add('hidden');
    }
}

function toggleFavorite(toolId) {
    const idx = favorites.indexOf(toolId);
    const willBeFav = idx === -1;

    if (willBeFav) {
        favorites.push(toolId);
    } else {
        favorites.splice(idx, 1);
    }
    saveFavorites(favorites);

    const original = cardMap.get(toolId);
    if (original) {
        const origBtn = original.querySelector('.fav-btn');
        if (origBtn) {
            updateButtonState(origBtn, willBeFav, true);
        }
    }

    renderFavorites();
}

// 初期化：全カードにお気に入りボタンを付与
originalCards.forEach(card => {
    const toolId = card.getAttribute('href');
    if (!toolId) return;
    cardMap.set(toolId, card);

    const isFav = favorites.includes(toolId);
    card.appendChild(createFavButton(toolId, isFav));
});

renderFavorites();

if (clearFavoritesBtn) {
    clearFavoritesBtn.addEventListener('click', () => {
        if (favorites.length === 0) return;
        if (!confirm('お気に入りをすべて解除しますか？')) return;

        favorites = [];
        saveFavorites(favorites);

        originalCards.forEach(card => {
            const btn = card.querySelector('.fav-btn');
            if (btn) updateButtonState(btn, false, false);
        });
        renderFavorites();
    });
}

// 検索機能のロジック
searchInput.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    let totalVisible = 0;

    toolSections.forEach(section => {
        let sectionHasVisibleCard = false;
        const cards = section.querySelectorAll('.tool-card');

        cards.forEach(card => {
            const title = (card.querySelector('h3')?.textContent || '').toLowerCase();
            const desc = (card.querySelector('p')?.textContent || '').toLowerCase();
            const filename = (card.querySelector('.font-mono')?.textContent || card.querySelector('span')?.textContent || '').toLowerCase();

            if (title.includes(query) || desc.includes(query) || filename.includes(query)) {
                card.classList.remove('card-hidden');
                sectionHasVisibleCard = true;
                totalVisible++;
            } else {
                card.classList.add('card-hidden');
            }
        });

        // セクション内に表示するカードが1つもなければセクションごと隠す
        if (sectionHasVisibleCard) {
            section.classList.remove('card-hidden');
        } else {
            section.classList.add('card-hidden');
        }
    });

    // 検索中は重複表示を避けるためお気に入りセクションを非表示
    if (favoritesSection) {
        if (query.trim().length > 0 || favorites.length === 0) {
            favoritesSection.classList.add('hidden');
        } else {
            favoritesSection.classList.remove('hidden');
        }
    }

    // 全て非表示の場合はメッセージを出す
    if (totalVisible === 0) {
        noResults.classList.remove('hidden');
    } else {
        noResults.classList.add('hidden');
    }
});

function clearSearch() {
    searchInput.value = '';
    searchInput.dispatchEvent(new Event('input'));
    searchInput.focus();
}
