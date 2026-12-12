# Эхо-петля (Echo Loop) — Telegram Mini App

Минималистичная аркадная игра для **Telegram Mini Apps** на чистом HTML5 Canvas, CSS3 и нативных ES6-модулях без сборщиков и внешних зависимостей (Zero-Build).

## Структура проекта

```text
.
├── index.html
├── style.css
├── README.md
└── js/
    ├── config.js
    ├── rng.js
    ├── telegram.js
    ├── storage.js
    ├── audio.js
    ├── input.js
    ├── physics.js
    ├── renderer.js
    └── main.js
```

## 1. Деплой на GitHub Pages

1. Создайте новый публичный репозиторий на GitHub (например, `echo-loop-tma`).
2. Распакуйте архив и загрузите все файлы (`index.html`, `style.css`, `README.md` и папку `js/`) в корень ветки `main`.
3. Перейдите в **Settings → Pages** вашего репозитория.
4. В разделе **Build and deployment**:
   - **Source**: выберите `Deploy from a branch`.
   - **Branch**: выберите `main` и папку `/ (root)`, нажмите **Save**.
5. Через 1–2 минуты игра будет доступна по HTTPS-ссылке вида:
   `https://<ваш-логин>.github.io/echo-loop-tma/`

## 2. Привязка к Telegram-боту через @BotFather

1. Откройте чат с официальным ботом [@BotFather](https://t.me/BotFather) в Telegram.
2. Создайте нового бота командой `/newbot` (или используйте существующего).
3. Чтобы запускать игру прямо из кнопки меню бота:
   - Отправьте `/mybots` → выберите вашего бота → **Bot Settings → Menu Button → Configure menu button**.
   - Укажите URL вашей страницы на GitHub Pages (`https://<ваш-логин>.github.io/echo-loop-tma/`) и название кнопки, например `Играть`.
4. Чтобы создать прямую ссылку на Mini App (формата `https://t.me/<bot_username>/<app_name>`):
   - Отправьте команду `/newapp` в `@BotFather` и выберите вашего бота.
   - Заполните название, описание, загрузите обложку `640x360` и укажите Web App URL с GitHub Pages.
   - Укажите короткое имя приложения (например, `echoloop`).

## Локальный запуск для разработки

Из-за использования ES6-модулей (`type="module"`) открывайте проект через любой локальный HTTP-сервер, например:

```bash
python3 -m http.server 8080
```

После этого откройте `http://localhost:8080` в браузере. Все функции Telegram SDK (`CloudStorage`, `HapticFeedback`, `SafeArea`) автоматически переключаются на безопасные браузерные fallback-реализации.
