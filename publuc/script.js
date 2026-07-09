const API_URL = 'http://localhost:3000/api';

// Состояние игры (данные героя)
let hero = { level: 1, exp: 0, gold: 100, weapon: 'Кулаки' };
let currentDmg = 5;
let monsterMaxHp = 50;
let monsterHp = 50;

// Список случайных эпических квестов
const epicQuests = [
    { title: "🧪 Сварить зелье бодрости (Выпить стакан чистой воды)", rewardGold: 30, rewardExp: 25 },
    { title: "🏋️‍♂️ Размять суставы титана (Сделать зарядку 5 минут)", rewardGold: 50, rewardExp: 40 },
    { title: "📚 Прочесть свиток знаний (Почитать книгу или статью 15 минут)", rewardGold: 60, rewardExp: 50 },
    { title: "🧹 Очистить покои от скверны (Убраться на рабочем столе)", rewardGold: 40, rewardExp: 30 }
];
let activeQuest = null;

// DOM Элементы Авторизации
const authScreen = document.getElementById('auth-screen');
const appScreen = document.getElementById('app-screen');
const usernameInp = document.getElementById('username');
const passwordInp = document.getElementById('password');

// Функция запросов с авторизацией
async function request(url, options = {}) {
    const token = localStorage.getItem('rpg_token');
    const headers = { 'Content-Type': 'application/json', ...options.headers };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(API_URL + url, { ...options, headers });
    if (res.status === 401 || res.status === 403) logout();
    return res.json();
}

// Авторизация / Регистрация
document.getElementById('register-btn').addEventListener('click', async () => {
    const data = await request('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ username: usernameInp.value, password: passwordInp.value })
    });
    alert(data.success ? 'Герой зарегистрирован! Нажмите Войти.' : data.message);
});

document.getElementById('login-btn').addEventListener('click', async () => {
    const data = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: usernameInp.value, password: passwordInp.value })
    });
    if (data.token) {
        localStorage.setItem('rpg_token', data.token);
        loadGame();
    } else alert(data.message);
});

function logout() {
    localStorage.removeItem('rpg_token');
    authScreen.style.display = 'block';
    appScreen.style.display = 'none';
}
document.getElementById('logout-btn').addEventListener('click', logout);

// Загрузка игры
async function loadGame() {
    const data = await request('/hero');
    if (data) {
        hero = data;
        authScreen.style.display = 'none';
        appScreen.style.display = 'block';
        updateDmgValue();
        updateUI();
    }
}

// Сохранение игры на сервер
async function saveGame() {
    await request('/hero/save', { method: 'POST', body: JSON.stringify(hero) });
}

// Рассчет урона от оружия
function updateDmgValue() {
    if (hero.weapon === '🔮 Посох Мага') currentDmg = 20;
    else if (hero.weapon === '🗡️ Стальной Меч') currentDmg = 10;
    else currentDmg = 5;
}

// Обновление интерфейса
function updateUI() {
    document.getElementById('hero-name').textContent = hero.username;
    document.getElementById('hero-lvl').textContent = hero.level;
    document.getElementById('hero-exp').textContent = hero.exp;
    document.getElementById('hero-gold').textContent = hero.gold;
    document.getElementById('hero-weapon').textContent = hero.weapon;
    
    document.getElementById('exp-bar').style.width = `${hero.exp}%`;
    document.getElementById('hp-bar').style.width = `${(monsterHp / monsterMaxHp) * 100}%`;
    document.getElementById('monster-hp').textContent = monsterHp;
}

// КЛИКЕР ПО МОНСТРУ
const monster = document.getElementById('monster');
monster.addEventListener('click', (e) => {
    monsterHp -= currentDmg;
    
    // Анимация удара
    monster.classList.remove('animate-idle');
    monster.classList.add('animate-hit');
    setTimeout(() => {
        monster.classList.remove('animate-hit');
        monster.classList.add('animate-idle');
    }, 150);

    // Всплывающий урон
    const popup = document.getElementById('damage-text');
    popup.textContent = `-${currentDmg}`;
    popup.classList.add('animate-damage');
    setTimeout(() => popup.classList.remove('animate-damage'), 400);

    // Если монстр повержен
    if (monsterHp <= 0) {
        monsterHp = monsterMaxHp;
        gainRewards(12, 15); // Золото, Опыт
        // Визуальная смена смайлика монстра рандомно
        const monsters = ['👹', '🐲', '💀', '🎃', '👾'];
        monster.textContent = monsters[Math.floor(Math.random() * monsters.length)];
    }
    updateUI();
});

// Начисление наград и Левелап
function gainRewards(gold, exp) {
    hero.gold += gold;
    hero.exp += exp;
    if (hero.exp >= 100) {
        hero.level += 1;
        hero.exp -= 100;
        monsterMaxHp += 25; // Монстры становятся сильнее
        monsterHp = monsterMaxHp;
        alert(`🎉 ЛЕФЕЛАП! Вы достигли ${hero.level} уровня!`);
    }
    saveGame();
}

// МАГАЗИН ОРУЖИЯ
document.getElementById('buy-sword-btn').addEventListener('click', () => {
    if (hero.gold >= 50 && hero.weapon !== '🗡️ Стальной Меч' && hero.weapon !== '🔮 Посох Мага') {
        hero.gold -= 50;
        hero.weapon = '🗡️ Стальной Меч';
        updateDmgValue();
        updateUI();
        saveGame();
    } else alert('Недостаточно золота или у вас уже есть лучшее оружие!');
});

document.getElementById('buy-staff-btn').addEventListener('click', () => {
    if (hero.gold >= 150 && hero.weapon !== '🔮 Посох Мага') {
        hero.gold -= 150;
        hero.weapon = '🔮 Посох Мага';
        updateDmgValue();
        updateUI();
        saveGame();
    } else alert('Недостаточно золота!');
});

// СИСТЕМА КВЕСТОВ
const takeQuestBtn = document.getElementById('take-quest-btn');
const completeQuestBtn = document.getElementById('complete-quest-btn');
const questTitle = document.getElementById('quest-title');
const questReward = document.getElementById('quest-reward');

takeQuestBtn.addEventListener('click', () => {
    activeQuest = epicQuests[Math.floor(Math.random() * epicQuests.length)];
    questTitle.textContent = activeQuest.title;
    questReward.textContent = `Награда: 💰 ${activeQuest.rewardGold} | 🔮 EXP ${activeQuest.rewardExp}`;
    takeQuestBtn.style.display = 'none';
    completeQuestBtn.style.display = 'inline-block';
});

completeQuestBtn.addEventListener('click', () => {
    gainRewards(activeQuest.rewardGold, activeQuest.rewardExp);
    questTitle.textContent = "Задание успешно завершено! Возьмите следующее квест.";
    questReward.textContent = "";
    takeQuestBtn.style.display = 'inline-block';
    completeQuestBtn.style.display = 'none';
    activeQuest = null;
    updateUI();
});

// Проверка сессии при старте
if (localStorage.getItem('rpg_token')) loadGame();
