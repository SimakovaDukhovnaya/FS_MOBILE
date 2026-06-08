# FSMobile

Мобильные E2E-тесты Fun&Sun на **Appium + WebdriverIO** с архитектурой **Page Object**.

Отдельный проект в группе GitLab `fun-sun/autotests` (рядом с `js_autotests`).

**Репозиторий:** `git@gitlab.fstravel.com:fun-sun/autotests/FSMobile.git`

## Структура

```
FSMobile/
  artifacts/              # APK (не коммитится)
  config/                 # WebdriverIO и capabilities
  page-objects/           # Screen Object (локаторы + действия)
  api/                    # Проверки бронирования на бэкенде
  tests/                  # Сценарии
  helpers/
  scripts/                # UI/CI запуск, Android SDK
```

## Требования

- Node.js 20+
- Android SDK + эмулятор (или физическое устройство)
- Java 11+
- Переменные окружения (в `~/.zshrc` или перед запуском):

```bash
export ANDROID_HOME="$HOME/Library/Android/sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator"
```

## Быстрый старт

### 1. Установка зависимостей

```bash
cd FSMobile
npm install
npx appium driver install uiautomator2
npm run setup:android   # один раз: SDK + эмулятор mobile_ui
```

### UI-режим (видеть клики в окне эмулятора)

Аналог Playwright `--headed` — открытое окно эмулятора + замедление действий:

```bash
npm run test:ui
# или только smoke:
npm run test:ui:smoke
```

Скрипт сам поднимет эмулятор `mobile_ui`, дождётся загрузки Android и запустит тест.
Смотрите окно эмулятора на экране — там видно нажатие «Продолжить».

**Важно:** в этом APK React Native не отдаёт тексты в accessibility tree,
поэтому «Продолжить» нажимается по координатам экрана (после ожидания загрузки).

Паузы настраиваются в `.env`:

```env
SLOW_MO=1500        # пауза после каждого клика (мс)
ACTION_PAUSE=800    # пауза перед действием (мс)
```

### 2. Настройка окружения

```bash
cp .env.example .env
```

APK: `artifacts/app.apk` (Fun&Sun `com.tui.fstravel`).

```env
APP_PATH=artifacts/app.apk
APP_PACKAGE=com.tui.fstravel
APP_ACTIVITY=com.tui.fstravel.MainActivity
```

Первый тест: `tests/smoke/app-launch.spec.js` — открытие приложения и нажатие «Продолжить» на экране выбора локали.

### 3. Запуск эмулятора

```bash
emulator -list-avds
emulator -avd <имя_avd>
```

### 4. Запуск тестов

**На физическом устройстве** (serial в `.env` → `ANDROID_DEVICE_NAME`):

```bash
npm run test:smoke          # онбординг → поиск туров → выдача
npm run test:auth           # только авторизация в профиле
npm run test:search:guest   # выдача без авторизации
npm run test:search:auth    # авторизация → выдача
npm test                    # все spec-файлы
```

**На эмуляторе с UI-режимом** (медленно, видно каждый шаг в окне эмулятора):

```bash
npm run test:ui             # smoke на эмуляторе (по умолчанию)
npm run test:ui:smoke       # то же явно

# любой другой spec:
bash scripts/run-ui.sh ./tests/search/search-results-auth.spec.js
```

Appium стартует автоматически через `@wdio/appium-service`.

### Сценарии (spec-файлы)

| Команда | Файл | Что проверяет |
|---------|------|----------------|
| `npm run test:smoke` | `tests/smoke/app-launch.spec.js` | Онбординг, поиск туров, выдача (гость) |
| `npm run test:auth` | `tests/auth/auth-profile.spec.js` | Вход в профиль по email/паролю |
| `npm run test:search:guest` | `tests/search/search-results-guest.spec.js` | **Заготовка:** выдача без авторизации |
| `npm run test:search:auth` | `tests/search/search-results-auth.spec.js` | **Заготовка:** выдача после авторизации |
| `npm run test:stories` | `tests/stories/stories-carousel.spec.js` | **TC-2897:** сторис на главном экране |
| `npm test` | все из `config/wdio.conf.js` | Полный прогон |

`tests/booking/booking-happy-path.spec.js` — шаблон бронирования, пока `describe.skip`.

### Учётные данные для auth-тестов

В `.env` (не коммитится):

```env
TEST_USER_EMAIL=testfs9090@yandex.ru
TEST_USER_PASSWORD=44Zazahi
```

Используются в `test:auth` и `test:search:auth`.

## Сбор локаторов

1. `npm run appium` (если нужен отдельный сервер для Inspector)
2. Откройте **Appium Inspector**
3. Подключитесь к запущенному приложению
4. Скопируйте селекторы в `page-objects/screens/`

Приоритет локаторов:

1. `accessibility id` → `~login_button`
2. `resource-id` → `id:com.app:id/login`
3. `text` / `content-desc` — осторожно с локализацией
4. `xpath` — последний вариант

## Добавление экрана

1. Создайте `page-objects/screens/my.screen.js`, extends `BaseScreen`
2. Опишите `elements` и методы действий
3. Экспортируйте из `page-objects/index.js`
4. Напишите spec в `tests/`

## Бронирование + API

Шаблон: `tests/booking/booking-happy-path.spec.js` (пока `describe.skip`).

Заполните в `.env`:

```env
API_BASE_URL=https://staging.example.com/api
API_TOKEN=...
```

И адаптируйте `api/booking.api.js` под ваш API.

## Telegram (Appium results)

Токены и `chat_id` — в `helpers/telegram.constants.js`.

Все уведомления (отчёт и скриншоты при падении) идут **только** в канал **Appium results**.

В `.env`:

```env
TELEGRAM_ENABLED=true
TELEGRAM_SEND_PHOTOS=true
```

Проверка связи: `npm run telegram:test`

## Скрипты

| Команда | Описание |
|---------|----------|
| `npm test` | Все тесты |
| `npm run test:smoke` | Smoke: онбординг → поиск → выдача |
| `npm run test:auth` | Авторизация в профиле |
| `npm run test:search:guest` | Выдача без авторизации |
| `npm run test:search:auth` | Выдача с авторизацией |
| `npm run test:stories` | TC-2897: сторис (карусель, открытие, лайки) |
| `npm run test:ui` | UI-режим на эмуляторе (smoke по умолчанию) |
| `npm run test:ui:smoke` | UI-режим, только smoke |
| `npm run setup:android` | Установка SDK и AVD |
| `npm run emulator` | Запуск эмулятора |
| `npm run appium` | Appium Server вручную |
| `npm run appium:doctor` | Проверка драйвера uiautomator2 |
| `npm run telegram:test` | Тестовая отправка в Telegram |
