# Project Map

## Назначение проекта

`Atelier Marea` - учебный сайт галереи с каталогом картин, кабинетом покупателя и внутренней панелью управления.

## Корневые файлы

- `index.html` - точка входа публичной витрины.
- `backoffice.html` - точка входа панели галереи.
- `boot.ps1` - локальный сервер и API для записи данных.
- `README.md` - запуск и обзор проекта.
- `PROJECT_MAP.md` - описание структуры.
- `CHECKLIST.md` - ручная проверка сценариев.

## Данные

- `data/gallery.json` - контент галереи и список картин.
- `data/accounts.json` - покупатели и администратор.
- `data/orders.json` - брони и статусы заказов.

## Графика и стили

- `studio/media/paintings/*.svg` - локальные изображения картин.
- `studio/css/gallery.css` - общие стили витрины и базовых компонентов.
- `studio/css/console.css` - общие стили панели галереи.

## Модули

- `modules/flash/flash.js` - уведомления.
- `modules/flash/flash.css` - стили уведомлений.

## Ядро

- `core/helpers/ui.js` - форматирование, html-safe рендер и мелкие хелперы.
- `core/content/source.js` - загрузка стартовых данных галереи.
- `core/storage/vault.js` - локальное состояние и сохранение через API.
- `core/session/session.js` - авторизация, регистрация и текущая сессия.

## Экраны

- `screens/showroom/showroom.js` - витрина, фильтры, бронь, кабинет покупателя.
- `screens/showroom/showroom.css` - точечные стили витрины.
- `screens/backoffice/backoffice.js` - панель администратора.
- `screens/backoffice/backoffice.css` - точечные стили панели.
