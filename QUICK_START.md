# Швидкий старт OIDC Demo

## Передумови

- Java 17
- Node.js та npm
- Auth0 акаунт

## Крок 1: Налаштування Auth0

1. Створіть Application в [Auth0 Dashboard](https://manage.auth0.com/)
2. Тип: **Regular Web Application**
3. Додайте в Settings:
   - **Allowed Callback URLs**: `http://localhost:8080/login/oauth2/code/auth0`
   - **Allowed Logout URLs**: `http://localhost:5173`
   - **Allowed Web Origins**: `http://localhost:5173`
4. Збережіть Domain, Client ID, Client Secret

Детальна інструкція: [AUTH0_SETUP.md](AUTH0_SETUP.md)

## Крок 2: Налаштування Backend

```bash
cd auth-demo/backend
```

Створіть файл `.env` (або скопіюйте з кореня проекту):
```env
OIDC_PROVIDER=ваш_auth0_domain
CLIENT_ID=ваш_client_id
CLIENT_SECRET=ваш_client_secret
```

## Крок 3: Запуск

### Термінал 1 - Backend
```bash
cd auth-demo/backend

# Windows
mvnw.cmd spring-boot:run

# Linux/Mac або з встановленим Maven
mvn spring-boot:run
```

### Термінал 2 - Frontend
```bash
cd auth-demo/frontend
npm install
npm run dev
```

## Крок 4: Тестування

1. Відкрийте http://localhost:5173
2. Натисніть "Login with Auth0"
3. Авторизуйтесь
4. Перегляньте профіль
5. Отримайте захищені дані
6. Вийдіть з системи

## Порти

- Backend: http://localhost:8080
- Frontend: http://localhost:5173

## Що працює?

✅ OIDC авторизація через Auth0
✅ Відображення профілю користувача
✅ Захищений API endpoint
✅ Login/Logout
✅ Session-based authentication
✅ CORS між frontend та backend

## Проблеми?

Перевірте:
1. Java 17 встановлена (`java -version`)
2. .env файл створений з правильними даними
3. Auth0 Application налаштований (callback URLs)
4. Обидва сервери запущені
5. Порти 8080 та 5173 вільні
