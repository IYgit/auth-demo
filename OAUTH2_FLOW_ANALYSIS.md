# Детальний аналіз OAuth2/OIDC Flow в Demo проекті

## Архітектура системи

```
┌─────────────────┐         ┌─────────────────┐         ┌─────────────────┐
│   Frontend      │         │    Backend      │         │   Auth0 Server  │
│   (React)       │         │  (Spring Boot)  │         │  (OIDC Provider)│
│ localhost:5173  │         │ localhost:8080  │         │  Auth0.com      │
└─────────────────┘         └─────────────────┘         └─────────────────┘
```

---

## 🔐 ПовнийFlow OAuth2/OIDC Authorization Code Flow

### **Фаза 1: Ініціація авторизації (Login)**

#### Крок 1: Користувач натискає "Login"
**Файл:** `frontend/src/pages/Home.jsx:4-6`

```javascript
const handleLogin = () => {
  window.location.href = 'http://localhost:8080/oauth2/authorization/auth0'
}
```

**Запит:**
```http
GET http://localhost:8080/oauth2/authorization/auth0
Host: localhost:8080
```

**Що відбувається:**
- Браузер робить перехід (не fetch!) на backend endpoint
- Cookie браузера автоматично додаються до запиту

---

#### Крок 2: Spring Security перехоплює запит
**Файл:** `backend/src/main/java/com/example/oidcdemo/config/SecurityConfig.java:30-32`

```java
.oauth2Login(oauth2 -> oauth2
    .defaultSuccessUrl("http://localhost:5173/profile", true)
)
```

**Конфігурація:** `backend/src/main/resources/application.properties:4-8`

```properties
spring.security.oauth2.client.registration.auth0.client-id=${CLIENT_ID}
spring.security.oauth2.client.registration.auth0.client-secret=${CLIENT_SECRET}
spring.security.oauth2.client.registration.auth0.scope=openid,profile,email
spring.security.oauth2.client.registration.auth0.authorization-grant-type=authorization_code
spring.security.oauth2.client.registration.auth0.redirect-uri=http://localhost:8080/login/oauth2/code/auth0
```

**Що відбувається:**
- Spring Security OAuth2 Client автоматично обробляє `/oauth2/authorization/auth0`
- Генерує Authorization Request
- Створює і зберігає **state** параметр (CSRF захист)
- Створює і зберігає **code_verifier** (PKCE, якщо увімкнено)

---

#### Крок 3: Backend редиректить на Auth0
**Автоматично генерується Spring Security**

**Відповідь Backend → Браузер:**
```http
HTTP/1.1 302 Found
Location: https://dev-d0lxp5xe6dokpb0o.eu.auth0.com/authorize?
    response_type=code&
    client_id=cR0laK2jKUuiaLKDHocrVer3RLQR5ZlL&
    scope=openid%20profile%20email&
    state=abc123random&
    redirect_uri=http://localhost:8080/login/oauth2/code/auth0&
    nonce=xyz789random
Set-Cookie: JSESSIONID=xxxxx; Path=/; HttpOnly
```

**Параметри запиту:**
- `response_type=code` - тип OAuth2 flow (Authorization Code)
- `client_id` - ідентифікатор вашого application в Auth0
- `scope=openid profile email` - запитувані дані користувача
- `state` - випадкове значення для захисту від CSRF атак
- `redirect_uri` - куди Auth0 поверне користувача після авторизації
- `nonce` - захист від replay атак (для ID Token)

**Конфігурація endpoints:** `application.properties:11-15`

```properties
spring.security.oauth2.client.provider.auth0.authorization-uri=https://${OIDC_PROVIDER}/authorize
spring.security.oauth2.client.provider.auth0.token-uri=https://${OIDC_PROVIDER}/oauth/token
spring.security.oauth2.client.provider.auth0.user-info-uri=https://${OIDC_PROVIDER}/userinfo
spring.security.oauth2.client.provider.auth0.jwk-set-uri=https://${OIDC_PROVIDER}/.well-known/jwks.json
```

---

#### Крок 4: Браузер переходить на Auth0
**Запит Браузер → Auth0:**
```http
GET https://dev-d0lxp5xe6dokpb0o.eu.auth0.com/authorize?
    response_type=code&
    client_id=cR0laK2jKUuiaLKDHocrVer3RLQR5ZlL&
    scope=openid%20profile%20email&
    state=abc123random&
    redirect_uri=http://localhost:8080/login/oauth2/code/auth0&
    nonce=xyz789random
```

**Що відбувається:**
- Auth0 перевіряє чи користувач вже авторизований (перевіряє cookie Auth0)
- Якщо НІ - показує форму логіну
- Якщо ТАК - одразу переходить до кроку 6

---

#### Крок 5: Користувач вводить credentials
Auth0 показує форму:
```
┌─────────────────────────────────┐
│   Log in to OIDC Demo           │
│                                 │
│   Email: [____________]         │
│   Password: [____________]      │
│                                 │
│   [   Continue   ]              │
└─────────────────────────────────┘
```

**Запит Браузер → Auth0:**
```http
POST https://dev-d0lxp5xe6dokpb0o.eu.auth0.com/usernamepassword/login
Content-Type: application/json

{
  "client_id": "cR0laK2jKUuiaLKDHocrVer3RLQR5ZlL",
  "username": "user@example.com",
  "password": "password123",
  "credential_type": "password"
}
```

**Відповідь Auth0:**
```http
HTTP/1.1 200 OK
Set-Cookie: auth0=session_token; Domain=.auth0.com; HttpOnly; Secure
```

---

#### Крок 6: Auth0 редиректить назад з Authorization Code
**Відповідь Auth0 → Браузер:**
```http
HTTP/1.1 302 Found
Location: http://localhost:8080/login/oauth2/code/auth0?
    code=AUTH_CODE_HERE_VERY_LONG_STRING&
    state=abc123random
```

**Параметри:**
- `code` - **Authorization Code** (одноразовий код, живе ~10 хвилин)
- `state` - той самий state, що був відправлений (для перевірки)

**Що відбувається:**
- Браузер автоматично переходить на backend callback URL
- Authorization Code передається backend

---

### **Фаза 2: Обмін Authorization Code на токени**

#### Крок 7: Браузер робить запит до Backend callback
**Запит Браузер → Backend:**
```http
GET http://localhost:8080/login/oauth2/code/auth0?
    code=AUTH_CODE_HERE&
    state=abc123random
Cookie: JSESSIONID=xxxxx
```

**Endpoint:** Автоматично обробляється Spring Security OAuth2 Client

---

#### Крок 8: Backend обмінює code на токени
**Конфігурація:** `application.properties:8, 12`

Spring Security автоматично робить:

**Запит Backend → Auth0:**
```http
POST https://dev-d0lxp5xe6dokpb0o.eu.auth0.com/oauth/token
Content-Type: application/x-www-form-urlencoded

grant_type=authorization_code&
code=AUTH_CODE_HERE&
redirect_uri=http://localhost:8080/login/oauth2/code/auth0&
client_id=cR0laK2jKUuiaLKDHocrVer3RLQR5ZlL&
client_secret=B9WokXr--wMO7tFx6vcbEKUK3d4GL3uZGuGcB_dHkvupaX_OVsZpYrj8UISR-3SJ
```

**Параметри:**
- `grant_type=authorization_code` - тип grant
- `code` - Authorization Code з кроку 6
- `redirect_uri` - той самий redirect_uri (для перевірки)
- `client_id` + `client_secret` - аутентифікація backend application

**Відповідь Auth0 → Backend:**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "access_token": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
  "id_token": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "v1.MRr...",
  "token_type": "Bearer",
  "expires_in": 86400
}
```

**Токени:**
- **Access Token** - JWT токен для доступу до API
- **ID Token** - JWT токен з інформацією про користувача (OIDC)
- **Refresh Token** - для отримання нових токенів (опційно)

---

#### Крок 9: Backend отримує User Info
**Конфігурація:** `application.properties:13`

Spring Security автоматично робить:

**Запит Backend → Auth0:**
```http
GET https://dev-d0lxp5xe6dokpb0o.eu.auth0.com/userinfo
Authorization: Bearer eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Відповідь Auth0 → Backend:**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "sub": "auth0|507f1f77bcf86cd799439011",
  "name": "John Doe",
  "email": "john@example.com",
  "email_verified": true,
  "picture": "https://s.gravatar.com/avatar/xxx.png"
}
```

**Що відбувається:**
- Spring Security парсить ID Token та UserInfo
- Створює об'єкт `OidcUser` з даними користувача
- Зберігає в session (в пам'яті або Redis)

---

#### Крок 10: Backend створює session і редиректить
**Код:** `SecurityConfig.java:31`

**Відповідь Backend → Браузер:**
```http
HTTP/1.1 302 Found
Location: http://localhost:5173/profile
Set-Cookie: JSESSIONID=new_session_id; Path=/; HttpOnly; SameSite=Lax
```

**Що зберігається в session:**
```java
HttpSession {
  SPRING_SECURITY_CONTEXT: {
    Authentication: {
      principal: OidcUser {
        sub: "auth0|507f1f77bcf86cd799439011",
        name: "John Doe",
        email: "john@example.com",
        picture: "https://...",
        idToken: JWT,
        accessToken: JWT,
        attributes: {...}
      },
      authenticated: true
    }
  }
}
```

---

### **Фаза 3: Використання захищених ресурсів**

#### Крок 11: Браузер переходить на /profile
**Запит Браузер → Frontend:**
```http
GET http://localhost:5173/profile
```

**Що відбувається:**
- React Router рендерить компонент `Profile.jsx`
- `useEffect` викликає `fetchUserData()`

---

#### Крок 12: Frontend запитує дані користувача
**Код:** `Profile.jsx:15-23`

**Запит Frontend → Backend:**
```http
GET http://localhost:8080/api/user
Cookie: JSESSIONID=new_session_id
Credentials: include
```

**Важливо:** `credentials: 'include'` - браузер додає cookies до запиту

---

#### Крок 13: Backend повертає дані користувача
**Код:** `UserController.java:14-29`

Spring Security:
1. Перевіряє `JSESSIONID` cookie
2. Шукає session в пам'яті
3. Витягує `OidcUser` з session
4. Передає в контролер через `@AuthenticationPrincipal`

**Відповідь Backend → Frontend:**
```http
HTTP/1.1 200 OK
Content-Type: application/json
Access-Control-Allow-Origin: http://localhost:5173
Access-Control-Allow-Credentials: true

{
  "name": "John Doe",
  "email": "john@example.com",
  "picture": "https://s.gravatar.com/avatar/xxx.png",
  "sub": "auth0|507f1f77bcf86cd799439011",
  "authenticated": true
}
```

**CORS headers** додаються через `SecurityConfig.java:44-54`

---

#### Крок 14: Користувач запитує захищені дані
**Код:** `Profile.jsx:41-56`

Користувач натискає "Fetch Protected Data"

**Запит Frontend → Backend:**
```http
GET http://localhost:8080/api/protected
Cookie: JSESSIONID=new_session_id
Credentials: include
```

---

#### Крок 15: Backend повертає захищені дані
**Код:** `UserController.java:31-37`

Spring Security:
1. Перевіряє що запит автентифікований (`.anyRequest().authenticated()`)
2. Якщо session валідна - дозволяє доступ
3. Якщо НІ - повертає 401 Unauthorized

**Відповідь Backend → Frontend:**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "message": "This is protected data! You are authenticated.",
  "timestamp": "1700000000000"
}
```

---

### **Фаза 4: Logout**

#### Крок 16: Користувач натискає Logout
**Код:** `Profile.jsx:58-60`

```javascript
const handleLogout = () => {
  window.location.href = 'http://localhost:8080/logout'
}
```

**Запит Браузер → Backend:**
```http
POST http://localhost:8080/logout
Cookie: JSESSIONID=new_session_id
```

---

#### Крок 17: Backend очищує session
**Конфігурація:** `SecurityConfig.java:33-38`

```java
.logout(logout -> logout
    .logoutSuccessUrl("http://localhost:5173")
    .invalidateHttpSession(true)
    .clearAuthentication(true)
    .deleteCookies("JSESSIONID")
)
```

**Що відбувається:**
1. Видаляє session з пам'яті
2. Очищує SecurityContext
3. Видаляє JSESSIONID cookie

**Відповідь Backend → Браузер:**
```http
HTTP/1.1 302 Found
Location: http://localhost:5173
Set-Cookie: JSESSIONID=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT
```

**Браузер:** Переходить на головну сторінку frontend

---

## 📊 Таблиця всіх HTTP запитів по порядку

| # | Від | До | Метод | URL | Дані | Результат |
|---|-----|-----|-------|-----|------|-----------|
| 1 | Browser | Backend | GET | `/oauth2/authorization/auth0` | - | 302 redirect |
| 2 | Backend | Browser | 302 | - | `Location: Auth0 /authorize` | Browser redirect |
| 3 | Browser | Auth0 | GET | `/authorize?params` | client_id, scope, state, etc | Login form |
| 4 | Browser | Auth0 | POST | `/usernamepassword/login` | username, password | Auth session |
| 5 | Auth0 | Browser | 302 | - | `Location: Backend callback` | Browser redirect |
| 6 | Browser | Backend | GET | `/login/oauth2/code/auth0?code=XXX` | Authorization Code | Spring handles |
| 7 | Backend | Auth0 | POST | `/oauth/token` | code, client_secret | Access Token, ID Token |
| 8 | Backend | Auth0 | GET | `/userinfo` | Authorization header | User info JSON |
| 9 | Backend | Browser | 302 | - | `Location: Frontend /profile` | Session created |
| 10 | Browser | Frontend | GET | `/profile` | - | React page |
| 11 | Frontend | Backend | GET | `/api/user` | Cookie: JSESSIONID | User data JSON |
| 12 | Frontend | Backend | GET | `/api/protected` | Cookie: JSESSIONID | Protected data JSON |
| 13 | Browser | Backend | POST | `/logout` | Cookie: JSESSIONID | Session destroyed |
| 14 | Backend | Browser | 302 | - | `Location: Frontend /` | Logout success |

---

## 🔑 Ключові концепції

### 1. **Authorization Code**
- Одноразовий код
- Живе ~10 хвилин
- Обмінюється на токени **тільки на backend** (з client_secret)
- Захист: навіть якщо перехоплений - неможливо використати без client_secret

### 2. **State параметр**
- CSRF захист
- Генерується backend перед redirect на Auth0
- Auth0 повертає його назад без змін
- Backend перевіряє що state той самий

### 3. **Session (JSESSIONID)**
- Створюється на backend після успішної авторизації
- Зберігає `OidcUser` з токенами
- Передається через HttpOnly cookie (безпечно від XSS)
- Frontend просто передає cookie - не має доступу до токенів

### 4. **ID Token (JWT)**
Структура:
```json
Header: {
  "alg": "RS256",
  "typ": "JWT"
}

Payload: {
  "iss": "https://dev-d0lxp5xe6dokpb0o.eu.auth0.com/",
  "sub": "auth0|507f1f77bcf86cd799439011",
  "aud": "cR0laK2jKUuiaLKDHocrVer3RLQR5ZlL",
  "exp": 1700000000,
  "iat": 1699999000,
  "nonce": "xyz789random",
  "name": "John Doe",
  "email": "john@example.com",
  "picture": "https://..."
}

Signature: RS256(Header + Payload, Auth0_Private_Key)
```

### 5. **Access Token (JWT)**
- Використовується для запитів до `/userinfo`
- Може використовуватись для запитів до інших API Auth0
- В нашому демо: зберігається в session, frontend його не бачить

### 6. **CORS Configuration**
Необхідний для frontend (localhost:5173) → backend (localhost:8080):
- `Access-Control-Allow-Origin: http://localhost:5173`
- `Access-Control-Allow-Credentials: true` (для cookies)

---

## 🛡️ Безпека

### Що захищено:

1. **CSRF атаки** - state параметр
2. **Code interception** - code + client_secret необхідні разом
3. **Token exposure** - токени зберігаються тільки на backend
4. **XSS атаки** - HttpOnly cookies, frontend не має доступу
5. **Replay атаки** - nonce в ID Token
6. **MITM** - HTTPS для Auth0 (production)

### Що можна покращити:

1. **PKCE** (Proof Key for Code Exchange) - додатковий захист для SPA
2. **Refresh Tokens** - автоматичне оновлення токенів
3. **Token Rotation** - зміна токенів при кожному використанні
4. **Logout з Auth0** - повний logout включаючи Auth0 session

---

## 📁 Мапування файлів до кроків

### Frontend:
- `Home.jsx` → Крок 1 (ініціація login)
- `Profile.jsx` → Кроки 11-12, 14-15 (використання API)
- `Profile.jsx` → Крок 16 (logout)

### Backend:
- `SecurityConfig.java` → Кроки 2, 17 (конфігурація OAuth2)
- `application.properties` → Кроки 3, 8, 9 (endpoints Auth0)
- `UserController.java` → Кроки 13, 15 (API endpoints)

### Auth0:
- `/authorize` → Кроки 4, 5 (login form)
- `/oauth/token` → Крок 8 (token exchange)
- `/userinfo` → Крок 9 (user info)

---

## 🎯 Висновок

Цей проект реалізує **класичний OAuth2 Authorization Code Flow** з **OIDC розширеннями**:

1. **Frontend** - тільки ініціює запити та показує дані
2. **Backend** - виконує всю OAuth2 логіку, зберігає токени
3. **Auth0** - Authorization Server (OIDC Provider)
4. **Session-based** - токени зберігаються на backend, frontend працює з cookie

Це **безпечний підхід** для web applications, де backend є довіреним компонентом.
