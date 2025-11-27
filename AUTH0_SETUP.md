# Налаштування Auth0 для OIDC Demo

## Крок 1: Створення Application в Auth0

1. Перейдіть на [Auth0 Dashboard](https://manage.auth0.com/)
2. Увійдіть в свій обліковий запис Auth0
3. В лівому меню виберіть **Applications** → **Applications**
4. Натисніть кнопку **Create Application**

## Крок 2: Налаштування Application

1. Введіть назву application (наприклад, "OIDC Demo")
2. Виберіть тип: **Regular Web Applications**
3. Натисніть **Create**

## Крок 3: Конфігурація Settings

В розділі **Settings** вашого Application налаштуйте наступні параметри:

### Allowed Callback URLs
Додайте:
```
http://localhost:8080/login/oauth2/code/auth0
```

### Allowed Logout URLs
Додайте:
```
http://localhost:5173
```

### Allowed Web Origins
Додайте:
```
http://localhost:5173
```

### Allowed Origins (CORS)
Додайте:
```
http://localhost:5173
```

## Крок 4: Отримання credentials

В розділі **Settings** знайдіть:

- **Domain** (наприклад: `dev-d0lxp5xe6dokpb0o.eu.auth0.com`)
- **Client ID** (наприклад: `cR0laK2jKUuiaLKDHocrVer3RLQR5ZlL`)
- **Client Secret** (натисніть щоб показати)

## Крок 5: Оновлення .env файлу

Створіть або оновіть файл `backend/.env` з вашими даними:

```env
OIDC_PROVIDER=ваш_auth0_domain
CLIENT_ID=ваш_client_id
CLIENT_SECRET=ваш_client_secret
```

**Важливо:**
- В `OIDC_PROVIDER` вказуйте тільки domain без `https://` та без `/` в кінці
- Приклад: `dev-d0lxp5xe6dokpb0o.eu.auth0.com`

## Крок 6: Збереження змін

Натисніть **Save Changes** в Auth0 Dashboard

## Крок 7: (Опціонально) Створення тестового користувача

Якщо у вас немає користувачів:

1. Перейдіть в **User Management** → **Users**
2. Натисніть **Create User**
3. Введіть email та password
4. Натисніть **Create**

## Перевірка конфігурації

Після налаштування:

1. Запустіть backend: `cd backend && mvn spring-boot:run`
2. Запустіть frontend: `cd frontend && npm run dev`
3. Відкрийте `http://localhost:5173`
4. Натисніть "Login with Auth0"
5. Ви повинні побачити форму входу Auth0

## Типові помилки

### "Callback URL mismatch"
- Перевірте що в Auth0 додано точний URL: `http://localhost:8080/login/oauth2/code/auth0`
- Переконайтесь що немає зайвих пробілів

### "Origin not allowed"
- Додайте `http://localhost:5173` в Allowed Web Origins та Allowed Origins (CORS)

### "Unauthorized"
- Перевірте CLIENT_ID та CLIENT_SECRET в .env файлі
- Переконайтесь що Application в Auth0 активний

## Додаткові ресурси

- [Auth0 Documentation](https://auth0.com/docs)
- [Spring Security OAuth2 Client](https://docs.spring.io/spring-security/reference/servlet/oauth2/client/index.html)
- [OIDC Specification](https://openid.net/connect/)
