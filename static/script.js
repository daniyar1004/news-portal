// Конфигурация
const API_BASE_URL = '';
const AUTO_UPDATE_INTERVAL = 10000; // 10 секунд
const FLASH_DURATION = 1000;

// Глобальные переменные
let newsData = [];
let autoUpdateInterval;
let isAutoUpdateActive = true;
let currentFilter = 'all';
let lastUpdateTime = null;

// DOM элементы
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const newsList = document.getElementById('newsList');
const emptyState = document.getElementById('emptyState');
const errorState = document.getElementById('errorState');
const totalNewsElement = document.getElementById('totalNews');
const lastUpdateElement = document.getElementById('lastUpdate');
const autoUpdateText = document.getElementById('autoUpdateText');
const generateText = document.getElementById('generateText');
const createNewsModal = document.getElementById('createNewsModal');
const newsForm = document.getElementById('newsForm');

// Утилиты
function formatTimeAgo(timestamp) {
    const now = new Date();
    const date = new Date(timestamp);
    const diff = Math.floor((now - date) / 1000);
    
    if (diff < 60) return `${diff} сек. назад`;
    if (diff < 3600) return `${Math.floor(diff / 60)} мин. назад`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} ч. назад`;
    return `${Math.floor(diff / 86400)} дн. назад`;
}

function formatTime(timestamp) {
    return new Date(timestamp).toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit'
    });
}

function showStatus(message, type = 'success') {
    statusText.textContent = message;
    statusDot.className = 'status-dot';
    
    if (type === 'error') {
        statusDot.classList.add('error');
    } else if (type === 'warning') {
        statusDot.classList.add('warning');
    }
}

function showLoading(element, text = 'Загрузка...') {
    element.innerHTML = `<span class="loading-spinner"></span>${text}`;
}

// API функции
async function apiRequest(endpoint, options = {}) {
    try {
        const response = await fetch(`${API_BASE_URL}/api${endpoint}`, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error('API request failed:', error);
        throw error;
    }
}

async function loadNews() {
    try {
        showStatus('Загрузка новостей...', 'warning');
        const data = await apiRequest('/news');
        
        // Определяем новые новости
        const existingIds = newsData.map(news => news.id);
        const newNews = data.filter(news => !existingIds.includes(news.id));
        
        newsData = data;
        
        // Отмечаем новые новости для анимации
        newNews.forEach(news => {
            news.isNew = true;
        });
        
        renderNews();
        updateStats();
        
        if (newNews.length > 0) {
            showStatus(`Загружено ${newNews.length} новых новостей`, 'success');
        } else {
            showStatus('Автообновление активно', 'success');
        }
        
        // Убираем флаг новых новостей через некоторое время
        setTimeout(() => {
            newNews.forEach(news => {
                news.isNew = false;
            });
            renderNews();
        }, FLASH_DURATION);
        
        errorState.style.display = 'none';
        lastUpdateTime = new Date();
        
    } catch (error) {
        console.error('Failed to load news:', error);
        showStatus('Ошибка загрузки', 'error');
        showErrorState();
    }
}

async function generateNews() {
    const button = generateText.parentElement;
    const originalText = generateText.textContent;
    
    try {
        button.disabled = true;
        showLoading(generateText, 'Генерация...');
        
        const news = await apiRequest('/news/generate', {
            method: 'POST'
        });
        
        // Добавляем новость в начало списка с анимацией
        news.isNew = true;
        newsData.unshift(news);
        
        renderNews();
        updateStats();
        
        showStatus('Новость создана!', 'success');
        
        // Убираем анимацию через некоторое время
        setTimeout(() => {
            news.isNew = false;
            renderNews();
        }, FLASH_DURATION);
        
    } catch (error) {
        console.error('Failed to generate news:', error);
        showStatus('Ошибка генерации', 'error');
    } finally {
        button.disabled = false;
        generateText.textContent = originalText;
    }
}

async function createCustomNews(newsData) {
    try {
        const news = await apiRequest('/news', {
            method: 'POST',
            body: JSON.stringify(newsData)
        });
        
        // Добавляем новость в начало списка с анимацией
        news.isNew = true;
        newsData.unshift(news);
        
        renderNews();
        updateStats();
        showStatus('Новость создана!', 'success');
        
        // Убираем анимацию через некоторое время
        setTimeout(() => {
            news.isNew = false;
            renderNews();
        }, FLASH_DURATION);
        
        return news;
    } catch (error) {
        console.error('Failed to create news:', error);
        showStatus('Ошибка создания новости', 'error');
        throw error;
    }
}

async function clearNews() {
    if (!confirm('Вы уверены, что хотите удалить все новости?')) {
        return;
    }
    
    try {
        await apiRequest('/news', {
            method: 'DELETE'
        });
        
        newsData = [];
        renderNews();
        updateStats();
        showStatus('Все новости удалены', 'success');
        
    } catch (error) {
        console.error('Failed to clear news:', error);
        showStatus('Ошибка удаления', 'error');
    }
}

async function getStats() {
    try {
        return await apiRequest('/stats');
    } catch (error) {
        console.error('Failed to get stats:', error);
        return { total: 0, by_category: {}, latest: null };
    }
}

// Отображение
function renderNews() {
    if (newsData.length === 0) {
        emptyState.style.display = 'block';
        newsList.style.display = 'none';
        return;
    }
    
    emptyState.style.display = 'none';
    newsList.style.display = 'grid';
    
    // Фильтрация новостей
    const filteredNews = currentFilter === 'all' 
        ? newsData 
        : newsData.filter(news => news.category === currentFilter);
    
    newsList.innerHTML = filteredNews.map(news => {
        const timeAgo = formatTimeAgo(news.timestamp);
        const author = news.author || 'Редакция NewsHub';
        
        return `
            <div class="news-item ${news.isNew ? 'new' : ''}" data-id="${news.id}">
                <h3 class="news-title">${escapeHtml(news.title)}</h3>
                <p class="news-content">${escapeHtml(news.content)}</p>
                <div class="news-meta">
                    <div>
                        <span class="news-time">${timeAgo}</span>
                        <div class="news-author">Автор: ${escapeHtml(author)}</div>
                    </div>
                    <span class="news-category ${news.category}">${news.category}</span>
                </div>
            </div>
        `;
    }).join('');
}

function updateStats() {
    if (totalNewsElement) {
        totalNewsElement.textContent = newsData.length;
    }
    
    if (lastUpdateElement && lastUpdateTime) {
        lastUpdateElement.textContent = formatTime(lastUpdateTime);
    }
}

function showErrorState() {
    emptyState.style.display = 'none';
    newsList.style.display = 'none';
    errorState.style.display = 'block';
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Фильтрация по категориям
function setupCategoryFilters() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    
    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            // Обновляем активную кнопку
            filterButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            
            // Устанавливаем фильтр
            currentFilter = button.dataset.category;
            
            // Перерисовываем новости
            renderNews();
        });
    });
}

// Автообновление
function startAutoUpdate() {
    if (autoUpdateInterval) {
        clearInterval(autoUpdateInterval);
    }
    
    autoUpdateInterval = setInterval(() => {
        if (isAutoUpdateActive) {
            loadNews();
        }
    }, AUTO_UPDATE_INTERVAL);
}

function toggleAutoUpdate() {
    if (isAutoUpdateActive) {
        clearInterval(autoUpdateInterval);
        isAutoUpdateActive = false;
        autoUpdateText.textContent = 'Включить автообновление';
        showStatus('Автообновление отключено', 'warning');
    } else {
        startAutoUpdate();
        isAutoUpdateActive = true;
        autoUpdateText.textContent = 'Остановить автообновление';
        showStatus('Автообновление активно', 'success');
    }
}

// Модальное окно
function openModal() {
    createNewsModal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    createNewsModal.style.display = 'none';
    document.body.style.overflow = 'auto';
    newsForm.reset();
}

// Обработка формы создания новости
function setupNewsForm() {
    newsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = new FormData(newsForm);
        const newsData = {
            title: formData.get('title'),
            content: formData.get('content'),
            category: formData.get('category')
        };
        
        try {
            const submitButton = newsForm.querySelector('button[type="submit"]');
            const originalText = submitButton.textContent;
            
            submitButton.disabled = true;
            showLoading(submitButton, 'Создание...');
            
            await createCustomNews(newsData);
            closeModal();
            
            submitButton.disabled = false;
            submitButton.textContent = originalText;
            
        } catch (error) {
            const submitButton = newsForm.querySelector('button[type="submit"]');
            submitButton.disabled = false;
            submitButton.textContent = 'Создать';
        }
    });
}

// Обработка клика вне модального окна
function setupModalHandlers() {
    window.addEventListener('click', (e) => {
        if (e.target === createNewsModal) {
            closeModal();
        }
    });
    
    // Закрытие по Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && createNewsModal.style.display === 'block') {
            closeModal();
        }
    });
}

// Обновление времени для существующих новостей
function updateTimeStamps() {
    const timeElements = document.querySelectorAll('.news-time');
    timeElements.forEach((element, index) => {
        if (newsData[index]) {
            element.textContent = formatTimeAgo(newsData[index].timestamp);
        }
    });
}

// Инициализация
document.addEventListener('DOMContentLoaded', async () => {
    showStatus('Подключение к серверу...', 'warning');
    
    // Настройка обработчиков
    setupCategoryFilters();
    setupNewsForm();
    setupModalHandlers();
    
    // Загрузка начальных данных
    await loadNews();
    
    // Запуск автообновления
    startAutoUpdate();
    
    // Обновление временных меток каждую минуту
    setInterval(updateTimeStamps, 60000);
    
    // Обновление статистики каждые 30 секунд
    setInterval(updateStats, 30000);
});

// Обработка ошибок сети
window.addEventListener('online', () => {
    showStatus('Соединение восстановлено', 'success');
    if (isAutoUpdateActive) {
        loadNews();
    }
});

window.addEventListener('offline', () => {
    showStatus('Нет соединения с интернетом', 'error');
});

// Экспорт функций для использования в HTML
window.generateNews = generateNews;
window.clearNews = clearNews;
window.toggleAutoUpdate = toggleAutoUpdate;
window.loadNews = loadNews;
window.openModal = openModal;
window.closeModal = closeModal;