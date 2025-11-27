# OIDC Demo - Auth0 Authentication

Демонстраційний проект для OIDC авторизації з використанням Auth0, Spring Boot та React.

## Структура проекту

```
auth-demo/
├── backend/          # Spring Boot backend (Java 17, Spring Boot 3.1.0)
└── frontend/         # React frontend (Vite)
```

## Технології

### Backend
- Java 17
- Spring Boot 3.1.0
- Spring Security OAuth2 Client
- Maven

### Frontend
- React 18
- Vite
- React Router DOM

## Налаштування Auth0

Перед запуском проекту необхідно створити Application в Auth0:

1. Зайдіть в [Auth0 Dashboard](https://manage.auth0.com/)
2. Створіть новий Application типу "Regular Web Application"
3. В налаштуваннях Application додайте:
   - **Allowed Callback URLs**: `http://localhost:8080/login/oauth2/code/auth0`
   - **Allowed Logout URLs**: `http://localhost:5173`
   - **Allowed Web Origins**: `http://localhost:5173`

4. Скопіюйте дані з файлу `.env` в корені проекту в `backend/.env`:
   ```
   OIDC_PROVIDER=dev-d0lxp5xe6dokpb0o.eu.auth0.com
   CLIENT_ID=ваш_client_id
   CLIENT_SECRET=ваш_client_secret
   ```

## Встановлення та запуск

### Backend

1. Перейдіть в папку backend:
   ```bash
   cd auth-demo/backend
   ```

2. Переконайтесь, що встановлено Java 17:
   ```bash
   java -version
   ```

3. Запустіть backend (Maven wrapper):
   ```bash
   # Windows
   mvnw.cmd spring-boot:run

   # Linux/Mac
   ./mvnw spring-boot:run
   ```

   Або з встановленим Maven:
   ```bash
   mvn spring-boot:run
   ```

Backend запуститься на `http://localhost:8080`

### Frontend

1. Перейдіть в папку frontend:
   ```bash
   cd auth-demo/frontend
   ```

2. Встановіть залежності:
   ```bash
   npm install
   ```

3. Запустіть development сервер:
   ```bash
   npm run dev
   ```

Frontend запуститься на `http://localhost:5173`

## Використання

1. Відкрийте браузер і перейдіть на `http://localhost:5173`
2. Натисніть "Login with Auth0"
3. Авторизуйтесь через Auth0
4. Після успішної авторизації ви побачите сторінку профілю з вашими даними
5. Натисніть "Fetch Protected Data" щоб отримати дані із захищеного API endpoint
6. Натисніть "Logout" щоб вийти з системи

## API Endpoints

### Backend (http://localhost:8080)

- `GET /api/user` - Отримати дані поточного користувача (захищений)
- `GET /api/protected` - Отримати захищені дані (захищений)
- `GET /oauth2/authorization/auth0` - Початок OIDC flow
- `GET /login/oauth2/code/auth0` - Callback endpoint для Auth0
- `POST /logout` - Вихід з системи

## Функціонал

- ✅ Авторизація через Auth0 (OIDC)
- ✅ Відображення профілю користувача
- ✅ Захищені API endpoints
- ✅ Logout функціонал
- ✅ CORS налаштування для frontend-backend взаємодії

## Примітки

- Backend використовує session-based аутентифікацію
- Frontend проксує запити до backend через Vite proxy
- Дані користувача зберігаються в session на стороні backend
- CORS налаштовано для роботи між `localhost:5173` та `localhost:8080`

---

## 📚 Документація

### 🌟 Почніть тут:

**[PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md)** - 📋 Повний огляд проекту, структури файлів та призначення кожного компонента

### Детальні гайди:

1. **[SUMMARY.md](SUMMARY.md)** - 📖 Загальний підсумок всіх концепцій OAuth2/OIDC
2. **[OAUTH2_FLOW_ANALYSIS.md](OAUTH2_FLOW_ANALYSIS.md)** - 🔍 Детальний аналіз OAuth2 flow з всіма HTTP запитами
3. **[SEQUENCE_DIAGRAM.md](SEQUENCE_DIAGRAM.md)** - 📊 Візуальна sequence діаграма взаємодії компонентів
4. **[COMPARISON_WITH_NODEJS.md](COMPARISON_WITH_NODEJS.md)** - ⚖️ Порівняння з Node.js + Passport підходом
5. **[AUTH0_SETUP.md](AUTH0_SETUP.md)** - ⚙️ Покрокова інструкція налаштування Auth0
6. **[QUICK_START.md](QUICK_START.md)** - 🚀 Швидкий старт для нетерплячих

### Що ви дізнаєтесь:

- ✅ Повний OAuth2/OIDC Authorization Code Flow
- ✅ Всі HTTP запити з параметрами та відповідями
- ✅ Як працює обмін Authorization Code на токени
- ✅ Чому токени зберігаються на backend (безпека!)
- ✅ Як працює session-based authentication
- ✅ CORS, CSRF, XSS захист
- ✅ Порівняння з монолітним Node.js підходом
- ✅ Best practices для production

### Рекомендована послідовність:

```
1. SUMMARY.md          → Загальне розуміння
2. QUICK_START.md      → Запустити проект
3. OAUTH2_FLOW_ANALYSIS.md → Детальний flow
4. SEQUENCE_DIAGRAM.md → Візуалізація
5. COMPARISON_WITH_NODEJS.md → Порівняння підходів
```

---

## 🎯 Освітня цінність проекту

Цей проект створено як **навчальний матеріал** для розуміння:

- OAuth2/OIDC протоколів
- Session vs Token authentication
- Separated frontend/backend архітектури
- Spring Security OAuth2 Client
- React SPA з захищеними API

**Ідеально підходить для:**
- Вивчення OAuth2/OIDC
- Розуміння різниці між SSR та CSR
- Порівняння з існуючими Node.js проектами
- Підготовки до production implementation
