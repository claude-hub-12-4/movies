function toggleTheme() {
    document.body.classList.toggle('dark-theme');
    const isDark = document.body.classList.contains('dark-theme');
    document.getElementById('theme-btn').textContent = isDark ? '○ ДНЕВНОЙ СВЕТ' : '● НОЧНОЙ СЕАНС';
    try { localStorage.setItem('theme', isDark ? 'dark' : 'light'); } catch (e) {}
}
try {
    if (localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark-theme');
        document.getElementById('theme-btn').textContent = '○ ДНЕВНОЙ СВЕТ';
    }
} catch (e) {}

const fallbackImg = "data:image/svg+xml,%3Csvg xmlns='http://w3.org' width='400' height='530' viewBox='0 0 400 530'%3E%3Crect width='400' height='530' fill='%231c1e22'/%3E%3Crect x='24' y='24' width='352' height='482' fill='none' stroke='%234FD1C5' stroke-width='1.5' stroke-dasharray='8 6' opacity='0.5'/%3E%3Ctext x='200' y='255' fill='%238E9297' font-family='monospace' font-size='16' text-anchor='middle'%3E35MM ARCHIVE%3C/text%3E%3Ctext x='200' y='285' fill='%234FD1C5' font-family='serif' font-style='italic' font-size='18' text-anchor='middle'%3EНет постера%3C/text%3E%3C/svg%3E";

const defaultMovies = [
    { id: '1', title: 'Интерстеллар', dir: 'Кристофер Нолан', year: 2014, score: '8.6', genre: 'Фантастика, Космос', img: fallbackImg, desc: 'Масштабная притча о времени, гравитации и связи между людьми сквозь световые годы.', quote: '«Любовь — это единственное, что способно преодолеть время и пространство».' },
    { id: '2', title: 'Начало', dir: 'Кристофер Нолан', year: 2010, score: '8.7', genre: 'Триллер, Фантастика', img: fallbackImg, desc: 'Архитектура подсознания, где одна внедрённая идея способна изменить судьбу целой империи.', quote: '«Самый живучий паразит — это идея. Она способна построить города и изменить мир».' },
    { id: '3', title: 'Дюна: Часть вторая', dir: 'Дени Вильнёв', year: 2024, score: '8.1', genre: 'Фантастика, Эпос', img: fallbackImg, desc: 'Визуальная поэма о мести, пророчествах и цене абсолютной власти среди бескрайних песков.', quote: '«Тот, кто способен уничтожить вещь, полностью её контролирует».' },
    { id: '4', title: 'Джентльмены', dir: 'Гай Ричи', year: 2019, score: '8.5', genre: 'Криминал, Комедия', img: fallbackImg, desc: 'Британский стиль, острые диалоги и запутанная шахматная партия за контроль над Лондоном.', quote: '«Чтобы стать царём зверей, мало вести себя по-царски — надо быть царём».' }
];

let movies = defaultMovies;
let savedMovies = [];
let currentGenre = 'all';

try {
    const stored = JSON.parse(localStorage.getItem('userMovies'));
    if (stored !== null) movies = stored;
    savedMovies = JSON.parse(localStorage.getItem('savedMovies')) || [];
} catch (e) {}

let uploadedBase64 = '';
function handleFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        const img = new Image();
        img.onload = function() {
            const canvas = document.createElement('canvas');
            const maxW = 450;
            const scale = maxW / img.width;
            canvas.width = maxW;
            canvas.height = img.height * scale;
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            uploadedBase64 = canvas.toDataURL('image/jpeg', 0.8);
            const prev = document.getElementById('f-preview');
            prev.src = uploadedBase64;
            prev.style.display = 'block';
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function previewUrl(url) {
    uploadedBase64 = '';
    const prev = document.getElementById('f-preview');
    if (url.trim()) {
        prev.src = url.trim();
        prev.style.display = 'block';
        prev.onerror = () => { prev.style.display = 'none'; };
    } else { prev.style.display = 'none'; }
}
// Автогенерация кнопок жанров и подсчёт статистики
function updateStatsAndFilters() {
    document.getElementById('stat-total').textContent = movies.length;
    document.getElementById('stat-saved').textContent = savedMovies.length;

    const avg = movies.length
        ? (movies.reduce((sum, m) => sum + (parseFloat(m.score) || 0), 0) / movies.length).toFixed(1)
        : '0.0';
    document.getElementById('stat-avg').textContent = avg;

    // Собираем уникальные жанры из всех карточек
    const genreSet = new Set();
    movies.forEach(m => {
        m.genre.split(',').forEach(g => {
            const clean = g.trim();
            if (clean) genreSet.add(clean);
        });
    });

    if (currentGenre !== 'all' && currentGenre !== 'saved' && !genreSet.has(currentGenre)) {
        currentGenre = 'all';
    }

    const container = document.getElementById('filters-container');
    container.innerHTML = `
        <button class="filter-btn ${currentGenre === 'all' ? 'active' : ''}" onclick="setGenre('all', this)">Все фильмы</button>
        <button class="filter-btn ${currentGenre === 'saved' ? 'active' : ''}" onclick="setGenre('saved', this)">★ Буду смотреть (${savedMovies.length})</button>
    `;

    genreSet.forEach(g => {
        const btn = document.createElement('button');
        btn.className = `filter-btn ${currentGenre === g ? 'active' : ''}`;
        btn.textContent = g;
        btn.onclick = () => setGenre(g, btn);
        container.appendChild(btn);
    });
}

// Случайный выбор фильма
function pickRandomMovie() {
    const pool = savedMovies.length > 0
        ? movies.filter(m => savedMovies.includes(m.id))
        : movies;
    if (!pool.length) return alert('В архиве пока нет фильмов!');
    const randomMovie = pool[Math.floor(Math.random() * pool.length)];
    openMovieModal(randomMovie);
}

function renderMovies() {
    updateStatsAndFilters();
    const grid = document.getElementById('movies-grid');
    grid.innerHTML = '';
    const sortType = document.getElementById('sort-select').value;
    let list = [...movies];

    if (sortType === 'score-desc') list.sort((a, b) => parseFloat(b.score) - parseFloat(a.score));
    else if (sortType === 'year-desc') list.sort((a, b) => Number(b.year) - Number(a.year));
    else if (sortType === 'year-asc') list.sort((a, b) => Number(a.year) - Number(b.year));

    list.forEach((m, index) => {
        const isSaved = savedMovies.includes(m.id);
        const num = String(index + 1).padStart(2, '0');
        const tagsHtml = m.genre.split(',').map(g => g.trim()).filter(Boolean)
            .map(g => `<span class="tag">${g}</span>`).join('');

        const card = document.createElement('article');
        card.className = 'card';
        card.setAttribute('data-id', m.id);
        card.setAttribute('data-genre', m.genre.toLowerCase());
        card.onclick = () => openMovieModal(m);

        card.innerHTML = `
            <div class="top-bar"><span>№ ${num} // ${m.year}</span><span class="score">★ ${m.score}</span></div>
            <div class="poster">
                <div class="card-left-btns">
                    <button class="del-btn" title="Удалить" onclick="deleteMovie(event, '${m.id}')">✕</button>
                    <button class="edit-card-btn" title="Редактировать" onclick="editMovie(event, '${m.id}')">✎</button>
                </div>
                <button class="bookmark-btn ${isSaved ? 'saved' : ''}" onclick="toggleSave(event, '${m.id}')">${isSaved ? '★ В списке' : '+ В список'}</button>
                <img src="${m.img || fallbackImg}" alt="${m.title}" onerror="this.src=fallbackImg">
            </div>
            <div class="dir">РЕЖ. ${m.dir.toUpperCase()}</div>
            <h2>${m.title}</h2>
            <div class="tags">${tagsHtml}</div>
            <p class="desc">${m.desc}</p>
        `;
        grid.appendChild(card);
    });
    filterMovies();
}

function openFormModal(m = null) {
    closeModal('movie-modal');
    document.querySelector('#form-modal form').reset();
    uploadedBase64 = '';
    const prev = document.getElementById('f-preview');

    if (m) {
        document.getElementById('form-heading').textContent = 'Редактировать фильм';
        document.getElementById('form-submit-btn').textContent = '✓ СОХРАНИТЬ ИЗМЕНЕНИЯ';
        document.getElementById('f-id').value = m.id;
        document.getElementById('f-title').value = m.title;
        document.getElementById('f-dir').value = m.dir;
        document.getElementById('f-year').value = m.year;
        document.getElementById('f-genre').value = m.genre;
        document.getElementById('f-score').value = m.score;
        document.getElementById('f-quote').value = m.quote ? m.quote.replace(/^[«"]|[»"]$/g, '') : '';
        document.getElementById('f-desc').value = m.desc;

        if (m.img && m.img !== fallbackImg) {
            if (m.img.startsWith('data:image')) uploadedBase64 = m.img;
            else document.getElementById('f-img').value = m.img;
            prev.src = m.img;
            prev.style.display = 'block';
        } else { prev.style.display = 'none'; }
    } else {
        document.getElementById('form-heading').textContent = 'Новая картина в архив';
        document.getElementById('form-submit-btn').textContent = '+ СОХРАНИТЬ В АРХИВ';
        document.getElementById('f-id').value = '';
        prev.style.display = 'none';
    }
    document.getElementById('form-modal').classList.add('open');
}

function editMovie(e, id) {
    if (e) e.stopPropagation();
    const m = movies.find(item => item.id === id);
    if (m) openFormModal(m);
}

function closeModal(id) { document.getElementById(id).classList.remove('open'); }

function saveMovieForm(e) {
    e.preventDefault();
    const editId = document.getElementById('f-id').value;
    const rawQuote = document.getElementById('f-quote').value.trim();
    const data = {
        id: editId || String(Date.now()),
        title: document.getElementById('f-title').value.trim(),
        dir: document.getElementById('f-dir').value.trim(),
        year: document.getElementById('f-year').value,
        score: document.getElementById('f-score').value,
        genre: document.getElementById('f-genre').value.trim(),
        img: uploadedBase64 || document.getElementById('f-img').value.trim() || fallbackImg,
        desc: document.getElementById('f-desc').value.trim(),
        quote: rawQuote ? `«${rawQuote.replace(/^[«"]|[»"]$/g, '')}»` : ''
    };

    if (editId) {
        const idx = movies.findIndex(m => m.id === editId);
        if (idx !== -1) movies[idx] = data;
    } else { movies.unshift(data); }
    saveData();
    closeModal('form-modal');
    renderMovies();
}

function deleteMovie(e, id) {
    if (e) e.stopPropagation();
    const m = movies.find(item => item.id === id);
    if (m && confirm(`Удалить «${m.title}» из архива?`)) {
        movies = movies.filter(item => item.id !== id);
        savedMovies = savedMovies.filter(sId => sId !== id);
        saveData();
        closeModal('movie-modal');
        renderMovies();
    }
}

function saveData() {
    try {
        localStorage.setItem('userMovies', JSON.stringify(movies));
        localStorage.setItem('savedMovies', JSON.stringify(savedMovies));
    } catch (e) { alert('Память браузера переполнена.'); }
}

function toggleSave(e, id) {
    e.stopPropagation();
    savedMovies = savedMovies.includes(id) ? savedMovies.filter(i => i !== id) : [...savedMovies, id];
    saveData();
    renderMovies();
}

function setGenre(genre, btn) {
    currentGenre = genre;
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    filterMovies();
}

function filterMovies() {
    const q = document.getElementById('search-input').value.toLowerCase().trim();
    let count = 0;
    document.querySelectorAll('.card').forEach(card => {
        const id = card.getAttribute('data-id');
        const genres = card.getAttribute('data-genre').split(',').map(g => g.trim());
        const title = card.querySelector('h2').textContent.toLowerCase();
        const dir = card.querySelector('.dir').textContent.toLowerCase();

        const matchGenre = currentGenre === 'all' ||
                           (currentGenre === 'saved' && savedMovies.includes(id)) ||
                           genres.includes(currentGenre.toLowerCase());
        const matchSearch = title.includes(q) || dir.includes(q);

        card.style.display = (matchGenre && matchSearch) ? 'flex' : 'none';
        if (matchGenre && matchSearch) count++;
    });
    document.getElementById('empty-msg').style.display = count === 0 ? 'block' : 'none';
}

function openMovieModal(m) {
    document.getElementById('m-img').src = m.img || fallbackImg;
    document.getElementById('m-dir').textContent = 'РЕЖ. ' + m.dir.toUpperCase() + ' (' + m.year + ')';
    document.getElementById('m-title').textContent = m.title;
    const qEl = document.getElementById('m-quote');
    qEl.textContent = m.quote || '';
    qEl.style.display = m.quote ? 'block' : 'none';
    document.getElementById('m-desc').textContent = m.desc;
    document.getElementById('m-edit-btn').onclick = () => openFormModal(m);
    document.getElementById('m-delete-btn').onclick = () => deleteMovie(null, m.id);
    document.getElementById('movie-modal').classList.add('open');
}

renderMovies();// Экспорт архива в JSON-файл
function exportArchive() {
    const backupData = {
        version: 1,
        date: new Date().toISOString().slice(0, 10),
        movies: movies,
        savedMovies: savedMovies
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kadr-archive-${backupData.date}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

// Импорт архива из JSON-файла
function importArchive(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const parsed = JSON.parse(e.target.result);
            if (Array.isArray(parsed.movies)) {
                if (confirm(`Загрузить архив от ${parsed.date || 'неизвестной даты'} (${parsed.movies.length} фильмов)? Текущий список будет заменён.`)) {
                    movies = parsed.movies;
                    savedMovies = Array.isArray(parsed.savedMovies) ? parsed.savedMovies : [];
                    saveData();
                    renderMovies();
                    alert('Архив успешно восстановлен!');
                }
            } else {
                alert('Ошибка: выбран неподходящий файл.');
            }
        } catch (err) {
            alert('Не удалось прочитать файл. Убедитесь, что это резервная копия в формате .json');
        }
        event.target.value = '';
    };
    reader.readAsText(file);
}
