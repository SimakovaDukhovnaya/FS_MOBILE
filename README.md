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
- Переменные окружения (в `~/.zshrc`, системных переменных Windows или `.env`):

**macOS / Linux:**

```bash
export ANDROID_HOME="$HOME/Library/Android/sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator"
```

**Windows (PowerShell / CMD):**

```text
ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk
ANDROID_SDK_ROOT=%LOCALAPPDATA%\Android\Sdk
```

Добавьте в PATH: `%ANDROID_HOME%\platform-tools` и `%ANDROID_HOME%\emulator`.

Скрипты `npm run test*` сами подхватывают SDK из стандартных путей, если переменные не заданы.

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
npm run test:ui        # выдача без авторизации (эмулятор)
npm run test:ui:auth   # выдача с авторизацией (эмулятор)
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

Основные тесты: `tests/search/search-results-guest.spec.js` и `tests/search/search-results-auth.spec.js` — переход на выдачу туров.

### 3. Запуск эмулятора

```bash
emulator -list-avds
emulator -avd <имя_avd>
```

### 4. Запуск тестов

**На физическом устройстве** (serial в `.env` → `ANDROID_DEVICE_NAME`):

```bash
npm run device:list   # узнать serial подключённого телефона
npm run test:guest   # выдача туров без авторизации
npm run test:auth    # авторизация → выдача туров
npm run test:hotels  # выдача отелей: гость + авторизация
npm run test:hotels:guest  # только отели без авторизации
npm run test:hotels:auth   # отели после входа через профиль
npm test             # оба сценария туров подряд
```

**На эмуляторе с UI-режимом** (медленно, видно каждый шаг в окне эмулятора):

```bash
npm run test:ui
npm run test:ui:auth
```

Appium стартует автоматически через `@wdio/appium-service`.

**Windows:** команды `npm run test*` работают из CMD/PowerShell — без `bash -c` и без лишних кавычек в путях к spec-файлам. Для `npm run setup:android` / `npm run emulator` нужен Git Bash или WSL (это bash-скрипты).

**Несколько разработчиков / телефонов:** `.env` не коммитится — у каждого свой serial в `ANDROID_DEVICE_NAME`. Версию Android можно не указывать: `ANDROID_PLATFORM_VERSION=auto`. Личные переопределения — в `.env.local` (тоже в gitignore).

**Физический телефон:**

```env
DEVICE_TARGET=phone
ANDROID_DEVICE_NAME=R83XB0QFJEM
ANDROID_PLATFORM_VERSION=auto
APP_LAUNCH=installed
```

**Эмулятор Android Studio (Pixel 4 XL, API 33 / Android 13):**

1. Android Studio → Device Manager → Create Device → Pixel 4 XL → API 33
2. Узнать точное имя AVD: `npm run emulator:list`
3. В `.env`:

```env
DEVICE_TARGET=emulator
AVD_NAME=Pixel_4_XL_API_33
ANDROID_PLATFORM_VERSION=13.0
APP_LAUNCH=apk
```

Запуск только эмулятора: `npm run emulator`  
Тест на эмуляторе с UI: `npm run test:ui` или `npm run test:tk657:ui`

### Сценарии (spec-файлы)

| Команда | Файл | Что проверяет |
|---------|------|----------------|
| `npm run test:guest` | `tests/search/search-results-guest.spec.js` | Онбординг → поиск **туров** → выдача (гость) |
| `npm run test:auth` | `tests/search/search-results-auth.spec.js` | Онбординг → вход → поиск **туров** → выдача |
| `npm run test:hotels` | `search-results-hotels-guest.spec.js` + `search-results-hotels-auth.spec.js` | **Отели** → календарь → гости → выдача (гость и auth) |
| `npm run test:hotels:guest` | `tests/search/search-results-hotels-guest.spec.js` | Отели без авторизации |
| `npm run test:hotels:auth` | `tests/search/search-results-hotels-auth.spec.js` | Отели после входа через профиль |
| `npm test` | guest + auth (туры) | Полный прогон двух основных сценариев туров |

Дополнительные spec-файлы (`smoke`, `stories`, `booking`) — без npm-команд, пока не понадобятся в CI.

### Учётные данные для auth-тестов

В `.env` (не коммитится):

```env
TEST_USER_EMAIL=testfs9090@yandex.ru
TEST_USER_PASSWORD=44Zazahi
```

Используются в `npm run test:auth`.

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
| `npm test` | Оба сценария: guest + auth |
| `npm run test:guest` | Выдача туров без авторизации |
| `npm run test:auth` | Выдача туров с авторизацией |
| `npm run test:hotels` | Оба сценария отелей: guest + auth |
| `npm run test:hotels:guest` | Отели без авторизации |
| `npm run test:hotels:auth` | Отели с авторизацией через профиль |
| `npm run test:ui` | UI-режим: guest на эмуляторе |
| `npm run test:ui:auth` | UI-режим: auth на эмуляторе |
| `npm run setup:android` | Установка SDK и AVD |
| `npm run emulator` | Запуск эмулятора |
| `npm run appium` | Appium Server вручную |
| `npm run appium:doctor` | Проверка драйвера uiautomator2 |
| `npm run telegram:test` | Тестовая отправка в Telegram |
