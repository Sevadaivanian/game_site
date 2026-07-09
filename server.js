const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const PORT = 3000;
const JWT_SECRET = 'rpg_epic_secret_key_999';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Подключение к БД
const db = new sqlite3.Database(path.join(__dirname, 'rpg_dashboard.db'), (err) => {
    if (err) console.error(err.message);
    else console.log('База данных RPG подключена.');
});

// Создание таблиц (Пользователь теперь хранит параметры RPG)
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE,
        password TEXT,
        level INTEGER DEFAULT 1,
        exp INTEGER DEFAULT 0,
        gold INTEGER DEFAULT 100,
        weapon TEXT DEFAULT 'Деревянный меч'
    )`);
});

// Мидлвар авторизации
function auth(req, res, next) {
    const token = req.headers['authorization']?.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'Нет доступа' });
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ message: 'Сессия истекла' });
        req.user = user;
        next();
    });
}

// Регистрация
app.post('/api/auth/register', async (req, res) => {
    const { username, password } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        db.run(`INSERT INTO users (username, password) VALUES (?, ?)`, [username, hashedPassword], function(err) {
            if (err) return res.status(400).json({ message: 'Имя уже занято' });
            res.status(201).json({ success: true });
        });
    } catch { res.status(500).json({ message: 'Ошибка сервера' }); }
});

// Логин
app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;
    db.get(`SELECT * FROM users WHERE username = ?`, [username], async (err, user) => {
        if (err || !user) return res.status(400).json({ message: 'Неверное имя' });
        const valid = await bcrypt.compare(password, user.password);
        if (!valid) return res.status(400).json({ message: 'Неверный пароль' });
        const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ token });
    });
});

// Получить данные персонажа
app.get('/api/hero', auth, (req, res) => {
    db.get(`SELECT username, level, exp, gold, weapon FROM users WHERE id = ?`, [req.user.id], (err, hero) => {
        res.json(hero);
    });
});

// Сохранить прогресс (когда кликаем монстра или сдаем квест)
app.post('/api/hero/save', auth, (req, res) => {
    const { level, exp, gold, weapon } = req.body;
    db.run(`UPDATE users SET level = ?, exp = ?, gold = ?, weapon = ? WHERE id = ?`, 
        [level, exp, gold, weapon, req.user.id], (err) => {
            if (err) return res.status(500).json({ message: 'Ошибка сохранения' });
            res.json({ success: true });
        });
});

app.listen(PORT, () => console.log(`Эпический сайт запущен на http://localhost:${PORT}`));
