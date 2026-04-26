// ===== API ФУНКЦИИ =====

const API_BASE = 'http://localhost:8888/backend/api';

// Получить все объекты недвижимости
async function getProperties(filters = {}) {
    try {
        let url = `${API_BASE}/get_properties.php`;
        
        // Добавляем параметры фильтрации
        const params = new URLSearchParams();
        if (filters.type) params.append('type', filters.type);
        if (filters.min_price) params.append('min_price', filters.min_price);
        if (filters.max_price) params.append('max_price', filters.max_price);
        if (filters.rooms) params.append('rooms', filters.rooms);
        if (filters.district) params.append('district', filters.district);
        
        if (params.toString()) {
            url += '?' + params.toString();
        }
        
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.success) {
            return data.data;
        }
        
        return [];
    } catch (error) {
        console.error('Ошибка при получении объектов:', error);
        return [];
    }
}

// Получить деталь объекта
async function getPropertyDetail(propertyId) {
    try {
        const response = await fetch(`${API_BASE}/get_property_detail.php?id=${propertyId}`);
        const data = await response.json();
        
        if (data.success) {
            return data.data;
        }
        
        return null;
    } catch (error) {
        console.error('Ошибка при получении деталей объекта:', error);
        return null;
    }
}

// Создать запрос на просмотр
async function createViewingRequest(requestData) {
    try {
        const response = await fetch(`${API_BASE}/create_request.php`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestData)
        });
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Ошибка при создании запроса:', error);
        return { success: false, error: 'Ошибка при отправке запроса' };
    }
}

// ===== ФУНКЦИИ ОТРИСОВКИ КАРТОЧЕК =====

// Отрисовать каталог карточек
async function renderCatalog() {
    const catalogGrid = document.querySelector('.catalog__grid');
    
    if (!catalogGrid) return;
    
    const properties = await getProperties();
    
    if (!properties || properties.length === 0) {
        catalogGrid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 20px;">Объектов не найдено</p>';
        return;
    }
    
    catalogGrid.innerHTML = '';
    
    properties.forEach(property => {
        const card = document.createElement('div');
        card.className = 'catalog-card';
        
        // Форматируем цену
        const price = parseInt(property.price).toLocaleString('ru-RU');
        
        card.innerHTML = `
            <img class="catalog-card__image" src="${property.image_path || 'img/ол.png'}" alt="">
            <div class="catalog-card__info">
                <h3>${property.title}</h3>
                <p class="address">${property.address}</p>
                <p class="catalog-card__price">${price} ₽</p>
                <div class="catalog-card__details">
                    <span>${property.rooms ? property.rooms + ' комнаты' : 'Студия'}</span>
                    <span>${property.area} м²</span>
                    <span>${property.district}</span>
                </div>
                <p class="catalog-card__description">${property.description || 'Красивая недвижимость в центре города'}</p>
                <div class="catalog-card__actions">
                    <button class="button button--primary" onclick="openCard(${property.id})">Подробнее</button>
                    <button class="button button--secondary" onclick="toggleFavorite(this, ${property.id})">🤍 В избранное</button>
                </div>
            </div>
        `;
        
        catalogGrid.appendChild(card);
    });
}

// Отрисовать карусель популярных объектов
async function renderPopularCarousel() {
    const carousel = document.querySelector('.popular-objects .carousel__inner');
    
    if (!carousel) return;
    
    const properties = await getProperties();
    
    carousel.innerHTML = '';
    
    // Берем первые 5 объектов для карусели
    properties.slice(0, 5).forEach(property => {
        const price = parseInt(property.price).toLocaleString('ru-RU');
        
        const card = document.createElement('div');
        card.className = 'object-card';
        card.innerHTML = `
            <img src="${property.image_path || 'img/ол.png'}" alt="" class="object-card__image">
            <div class="object-card__info">
                <h3>${property.title}</h3>
                <p class="address">${property.address}</p>
                <p class="price">${price} ₽</p>
                <p class="details">${property.rooms ? property.rooms + ' комнаты' : 'Студия'} • ${property.area} м²</p>
                <button class="button button--small" onclick="toggleFavorite(this, ${property.id})">В избранное</button>
            </div>
        `;
        
        carousel.appendChild(card);
    });
}

// ===== ФУНКЦИИ РАБОТЫ С КАРТОЧКАМИ =====

// Открыть модальное окно с деталями объекта
async function openCard(cardId) {
    const modal = document.getElementById('cardModal');
    const property = await getPropertyDetail(cardId);
    
    if (!property) {
        alert('Ошибка при загрузке информации об объекте');
        return;
    }
    
    modal.classList.add('active');
    
    // Устанавливаем данные в модальное окно
    document.getElementById('cardTitle').textContent = property.title;
    document.getElementById('cardAddress').textContent = property.address;
    document.getElementById('cardPrice').textContent = parseInt(property.price).toLocaleString('ru-RU') + ' ₽';
    document.getElementById('cardRooms').textContent = property.rooms || 'Студия';
    document.getElementById('cardArea').textContent = property.area;
    document.getElementById('cardFloor').textContent = property.district;
    document.getElementById('cardType').textContent = property.type;
    document.getElementById('cardDescription').textContent = property.description;
    
    // Сохраняем ID для отправки запроса
    document.getElementById('cardModal').dataset.propertyId = cardId;
    
    // Устанавливаем значение ипотеки
    const mortgageInput = document.getElementById('mortgageAmount');
    if (mortgageInput) {
        mortgageInput.value = Math.round(parseInt(property.price) / 2);
    }
    
    // Скроллим к модальному окну
    window.scrollTo({top: 0, behavior: 'smooth'});
}

// Закрыть модальное окно
function closeCard() {
    const modal = document.getElementById('cardModal');
    modal.classList.remove('active');
}

// Закрыть модальное окно при клике вне содержимого
window.onclick = function(event) {
    const modal = document.getElementById('cardModal');
    if (event.target == modal) {
        modal.classList.remove('active');
    }
}

// Добавить в избранное
function toggleFavorite(button, propertyId) {
    let favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
    
    if (button.textContent.includes('❤')) {
        // Удаляем из избранного
        favorites = favorites.filter(id => id !== propertyId);
        button.textContent = '🤍 В избранное';
    } else {
        // Добавляем в избранное
        if (!favorites.includes(propertyId)) {
            favorites.push(propertyId);
        }
        button.textContent = '❤ В избранное';
    }
    
    localStorage.setItem('favorites', JSON.stringify(favorites));
}

// ===== ФУНКЦИИ КАЛЬКУЛЯТОРА ИПОТЕКИ =====

function calculateMortgage() {
    const principal = parseFloat(document.getElementById('mortgageAmount').value);
    const annualRate = parseFloat(document.getElementById('mortgageRate').value);
    const years = parseFloat(document.getElementById('mortgageTerm').value);
    
    if (!principal || !annualRate || !years) {
        alert('Заполните все поля калькулятора');
        return;
    }
    
    const monthlyRate = annualRate / 100 / 12;
    const numberOfPayments = years * 12;
    
    if (monthlyRate === 0) {
        var monthlyPayment = principal / numberOfPayments;
    } else {
        var monthlyPayment = principal * 
            (monthlyRate * Math.pow(1 + monthlyRate, numberOfPayments)) / 
            (Math.pow(1 + monthlyRate, numberOfPayments) - 1);
    }
    
    const resultDiv = document.getElementById('mortgageResult');
    const monthlyPaymentElement = document.getElementById('monthlyPayment');
    
    if (monthlyPaymentElement) {
        monthlyPaymentElement.textContent = Math.round(monthlyPayment).toLocaleString('ru-RU');
        resultDiv.style.display = 'block';
    }
}

// ===== ФУНКЦИИ ОТПРАВКИ ФОРМ =====

async function submitRequest(event) {
    event.preventDefault();
    
    const modal = document.getElementById('cardModal');
    const propertyId = modal.dataset.propertyId;
    
    const clientName = document.getElementById('clientName')?.value || '';
    const clientPhone = document.getElementById('clientPhone')?.value || '';
    const clientEmail = document.getElementById('clientEmail')?.value || '';
    const message = document.getElementById('requestMessage')?.value || '';
    const viewingDate = document.getElementById('viewingDate')?.value || null;
    
    if (!clientName || !clientPhone) {
        alert('Заполните имя и телефон');
        return;
    }
    
    const result = await createViewingRequest({
        client_name: clientName,
        client_phone: clientPhone,
        client_email: clientEmail,
        property_id: propertyId,
        message: message,
        viewing_date: viewingDate
    });
    
    if (result.success) {
        alert(result.message || 'Спасибо! Ваша заявка отправлена');
        event.target.reset();
        closeCard();
    } else {
        alert('Ошибка: ' + (result.error || 'Не удалось отправить заявку'));
    }
}

// ===== ФУНКЦИИ КАРУСЕЛИ =====

function scrollCarousel(direction, button) {
    const carousel = button?.closest('.carousel')?.querySelector('.carousel__inner');
    if (!carousel) return;
    
    const firstCard = carousel.firstElementChild;
    const styles = window.getComputedStyle(carousel);
    const gap = parseFloat(styles.columnGap || styles.gap || '0');
    const scrollAmount = firstCard
        ? firstCard.getBoundingClientRect().width + gap
        : 300;

    carousel.scrollBy({
        left: direction > 0 ? scrollAmount : -scrollAmount,
        behavior: 'smooth'
    });
}

// ===== ФУНКЦИИ ПРОКРУТКИ СТРАНИЦЫ =====

function scrollToSearch() {
    const searchSection = document.querySelector('.quick-search');
    searchSection.scrollIntoView({behavior: 'smooth'});
}

function scrollToCatalog() {
    const catalogSection = document.getElementById('catalog');
    catalogSection.scrollIntoView({behavior: 'smooth'});
}

// ===== ФУНКЦИИ ФИЛЬТРАЦИИ =====

async function applyFilters() {
    const type = document.querySelector('.catalog__filter-group select')?.value || null;
    const filters = {};
    
    if (type && type !== '') {
        filters.type = type;
    }
    
    const properties = await getProperties(filters);
    const catalogGrid = document.querySelector('.catalog__grid');
    
    if (!properties || properties.length === 0) {
        catalogGrid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 20px;">Объектов не найдено</p>';
        return;
    }
    
    catalogGrid.innerHTML = '';
    
    properties.forEach(property => {
        const card = document.createElement('div');
        card.className = 'catalog-card';
        
        const price = parseInt(property.price).toLocaleString('ru-RU');
        
        card.innerHTML = `
            <img class="catalog-card__image" src="${property.image_path || 'img/ол.png'}" alt="">
            <div class="catalog-card__info">
                <h3>${property.title}</h3>
                <p class="address">${property.address}</p>
                <p class="catalog-card__price">${price} ₽</p>
                <div class="catalog-card__details">
                    <span>${property.rooms ? property.rooms + ' комнаты' : 'Студия'}</span>
                    <span>${property.area} м²</span>
                    <span>${property.district}</span>
                </div>
                <p class="catalog-card__description">${property.description || ''}</p>
                <div class="catalog-card__actions">
                    <button class="button button--primary" onclick="openCard(${property.id})">Подробнее</button>
                    <button class="button button--secondary" onclick="toggleFavorite(this, ${property.id})">🤍 В избранное</button>
                </div>
            </div>
        `;
        
        catalogGrid.appendChild(card);
    });
}

// Функция для поиска по адресу
function searchByAddress(query) {
    const cards = document.querySelectorAll('.catalog-card');
    let found = 0;
    
    cards.forEach(card => {
        const address = card.querySelector('.address').textContent.toLowerCase();
        if (address.includes(query.toLowerCase())) {
            card.style.display = 'block';
            found++;
        } else {
            card.style.display = 'none';
        }
    });
    
    return found;
}

// ===== ИНИЦИАЛИЗАЦИЯ =====

function resetCarouselPositions() {
    document.querySelectorAll('.carousel__inner').forEach(carousel => {
        carousel.scrollLeft = 0;
    });
}

document.addEventListener('DOMContentLoaded', async function() {
    resetCarouselPositions();
    
    // Загружаем каталог и карусель
    await renderCatalog();
    await renderPopularCarousel();
    
    // Добавляем обработчики клавиш для закрытия модального окна
    document.addEventListener('keydown', function(event) {
        if (event.key === 'Escape') {
            closeCard();
        }
    });
    
    // Обработчик для поля поиска в каталоге
    const searchInput = document.querySelector('.catalog__search input');
    if (searchInput) {
        searchInput.addEventListener('keyup', function() {
            const found = searchByAddress(this.value);
            if (this.value && found === 0) {
                console.log('Объектов не найдено');
            }
        });
    }
    
    // Добавляем плавные переходы при загрузке страницы
    document.body.style.opacity = '0';
    setTimeout(() => {
        document.body.style.opacity = '1';
        document.body.style.transition = 'opacity 0.5s ease';
    }, 100);
});

window.addEventListener('load', resetCarouselPositions);
window.addEventListener('pageshow', resetCarouselPositions);
