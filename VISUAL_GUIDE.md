# Візуальний гайд OAuth2/OIDC Flow

## 🎨 Повна картина системи

```
┌─────────────────────────────────────────────────────────────────────┐
│                         OAUTH2/OIDC ECOSYSTEM                       │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────┐         ┌─────────────────┐         ┌─────────────────┐
│   👤 Browser    │         │  ⚛️ React       │         │  ☕ Spring Boot │
│                 │         │  Frontend       │         │  Backend        │
│  localhost:5173 │◄───────►│  (Vite)         │◄───────►│  (Maven)        │
│                 │         │                 │         │                 │
│  - Відображає   │         │  - SPA          │         │  - REST API     │
│  - Зберігає     │         │  - UI Logic     │         │  - OAuth2 Client│
│    cookies      │         │  - Routing      │         │  - Sessions     │
└────────┬────────┘         └─────────────────┘         └────────┬────────┘
         │                                                        │
         │                                                        │
         │                  ┌──────────────────┐                 │
         │                  │   🔐 Auth0       │                 │
         └─────────────────►│   OIDC Provider  │◄────────────────┘
                            │                  │
                            │  - Authentication│
                            │  - Authorization │
                            │  - Token Issuer  │
                            └──────────────────┘
```

---

## 📊 Повний Flow з деталями

### Фаза 1: 🔓 Початок авторизації

```
┌─────────┐
│ Browser │  Користувач відкриває http://localhost:5173
└────┬────┘
     │
     │ 1. GET /
     ▼
┌─────────────┐
│   React     │  Рендерить Home.jsx з кнопкою "Login"
│   Frontend  │
└─────────────┘


     User натискає "Login with Auth0"

┌─────────────┐
│   React     │  handleLogin() → window.location.href = ...
│   Home.jsx  │
└──────┬──────┘
       │
       │ 2. GET /oauth2/authorization/auth0
       │    Host: localhost:8080
       ▼
┌─────────────────┐
│  Spring Boot    │  Spring Security перехоплює запит
│  SecurityConfig │
└────────┬────────┘
         │
         │ 3. Генерує OAuth2 запит:
         │    - state = random_abc123
         │    - nonce = random_xyz789
         │    - redirect_uri = http://localhost:8080/login/oauth2/code/auth0
         │
         │ 4. 302 Redirect
         │    Location: https://auth0.com/authorize?
         │      client_id=XXX&
         │      state=abc123&
         │      nonce=xyz789&
         │      scope=openid profile email&
         │      redirect_uri=...
         ▼
┌─────────────┐
│   Browser   │  Переходить на Auth0
└──────┬──────┘
       │
       │ 5. GET /authorize?params
       ▼
┌─────────────┐
│    Auth0    │  Показує login form
└─────────────┘

    ╔════════════════════════════╗
    ║   Auth0 Login Form         ║
    ║                            ║
    ║  Email:    [__________]    ║
    ║  Password: [__________]    ║
    ║                            ║
    ║  [     Continue      ]     ║
    ╚════════════════════════════╝

       User вводить credentials

       │ 6. POST /usernamepassword/login
       │    Body: { username, password }
       ▼
┌─────────────┐
│    Auth0    │  Перевіряє credentials
│             │  Створює Auth0 session
└──────┬──────┘
       │
       │ 7. 302 Redirect
       │    Location: http://localhost:8080/login/oauth2/code/auth0?
       │      code=AUTHORIZATION_CODE_LONG_STRING&
       │      state=abc123
       ▼
┌─────────────┐
│   Browser   │  Переходить на backend callback
└─────────────┘
```

---

### Фаза 2: 🔄 Обмін токенами (Backend ↔ Auth0)

```
┌─────────────┐
│   Browser   │  GET /login/oauth2/code/auth0?code=XXX&state=abc123
│             │  Cookie: JSESSIONID=old_session
└──────┬──────┘
       │
       │ 8. Надсилає callback запит
       ▼
┌─────────────────────┐
│   Spring Security   │  OAuth2LoginAuthenticationFilter
│   Filter Chain      │
└──────────┬──────────┘
           │
           │ 9. Перевіряє state (CSRF protection)
           │    ✓ state з запиту == state з session
           │
           │ 10. Готує Token Request
           │
           ▼

    ╔═══════════════════════════════════════════════════════════╗
    ║          Backend → Auth0 (ПРИВАТНА КОМУНІКАЦІЯ!)        ║
    ╚═══════════════════════════════════════════════════════════╝

┌─────────────────────┐         11. POST /oauth/token          ┌──────────┐
│   Spring Boot       │────────────────────────────────────────►│  Auth0   │
│   Backend           │                                         │          │
│                     │   Body:                                 │          │
│                     │     grant_type=authorization_code       │          │
│                     │     code=AUTHORIZATION_CODE             │          │
│                     │     client_id=cR0laK2j...               │          │
│                     │     client_secret=B9WokXr--wMO... ◄──┐  │          │
│                     │     redirect_uri=http://...          │  │          │
│                     │                                      │  │          │
│                     │   ◄─────────────────────────────────┼──┤          │
│                     │                                      │  │          │
│                     │   12. Response:                      │  │          │
│                     │   {                                  │  │          │
│                     │     "access_token": "eyJhbG...",     │  │          │
│                     │     "id_token": "eyJhbGc...",  ◄─────┘  │          │
│                     │     "token_type": "Bearer",     SECRET! │          │
│                     │     "expires_in": 86400         тільки  │          │
│                     │   }                             backend │          │
│                     │                                 знає!   │          │
└─────────────────────┘                                         └──────────┘
           │
           │ 13. Декодує ID Token:
           │     {
           │       "sub": "auth0|507f1f77...",
           │       "name": "John Doe",
           │       "email": "john@example.com",
           │       "picture": "https://...",
           │       ...
           │     }
           │
           │ 14. GET /userinfo (з access_token)
           │
           ▼
┌─────────────────────┐                                         ┌──────────┐
│   Spring Boot       │────────────────────────────────────────►│  Auth0   │
│                     │   Header:                               │          │
│                     │     Authorization: Bearer eyJhbG...     │          │
│                     │                                         │          │
│                     │   15. Response:                         │          │
│                     │   {                                     │          │
│                     │     "sub": "auth0|507f1f77...",         │          │
│                     │     "name": "John Doe",                 │          │
│                     │     "email": "john@example.com",        │          │
│                     │     "email_verified": true,             │          │
│                     │     "picture": "https://..."            │          │
│                     │   }                                     │          │
│                     │◄────────────────────────────────────────┤          │
└─────────────────────┘                                         └──────────┘
           │
           │ 16. Створює OidcUser object:
           │     OidcUser {
           │       attributes: { sub, name, email, picture, ... }
           │       idToken: JWT,
           │       accessToken: JWT,
           │       authorities: [ROLE_USER, SCOPE_openid, ...]
           │     }
           │
           │ 17. Зберігає в Session:
           │
           ▼

    ╔════════════════════════════════════════════════╗
    ║         Session Store (In-Memory)              ║
    ╠════════════════════════════════════════════════╣
    ║  JSESSIONID: new_session_123                   ║
    ║    └── SPRING_SECURITY_CONTEXT:                ║
    ║          └── Authentication:                   ║
    ║                └── principal: OidcUser {       ║
    ║                      sub: "auth0|507f...",     ║
    ║                      name: "John Doe",         ║
    ║                      email: "john@...",        ║
    ║                      tokens: {                 ║
    ║                        idToken: JWT,           ║
    ║                        accessToken: JWT        ║
    ║                      }                         ║
    ║                    }                           ║
    ╚════════════════════════════════════════════════╝

           │
           │ 18. Відповідає браузеру:
           │     302 Redirect
           │     Location: http://localhost:5173/profile
           │     Set-Cookie: JSESSIONID=new_session_123; HttpOnly; SameSite=Lax
           ▼
┌─────────────┐
│   Browser   │  Зберігає cookie та переходить на /profile
└─────────────┘
```

---

### Фаза 3: 📱 Використання Profile Page

```
┌─────────────┐
│   Browser   │  GET /profile
│             │  Host: localhost:5173
└──────┬──────┘
       │
       │ 19. Запит до React app
       ▼
┌─────────────────┐
│   React Router  │  Рендерить Profile.jsx
└────────┬────────┘
         │
         │ 20. useEffect(() => { fetchUserData() })
         ▼
┌─────────────────┐
│  Profile.jsx    │  const response = await fetch('/api/user', {
│                 │    credentials: 'include'  ◄── Важливо!
└────────┬────────┘  })
         │
         │ 21. GET /api/user
         │     Cookie: JSESSIONID=new_session_123
         │     Host: localhost:8080
         ▼
┌─────────────────────────┐
│   Spring Boot Backend   │
│   UserController        │
└────────┬────────────────┘
         │
         │ 22. Spring Security Filter перехоплює:
         │     - Читає JSESSIONID cookie
         │     - Знаходить session в пам'яті
         │     - Витягує OidcUser з session
         │
         │ 23. Викликає контролер:
         │     @GetMapping("/api/user")
         │     public Map getUser(
         │       @AuthenticationPrincipal OidcUser user  ◄── Auto-injected!
         │     ) {
         │       return {
         │         name: user.getFullName(),
         │         email: user.getEmail(),
         │         picture: user.getPicture(),
         │         sub: user.getSubject(),
         │         authenticated: true
         │       }
         │     }
         │
         │ 24. Повертає JSON:
         │     {
         │       "name": "John Doe",
         │       "email": "john@example.com",
         │       "picture": "https://...",
         │       "sub": "auth0|507f...",
         │       "authenticated": true
         │     }
         │
         │     Headers:
         │       Access-Control-Allow-Origin: http://localhost:5173
         │       Access-Control-Allow-Credentials: true
         ▼
┌─────────────────┐
│  Profile.jsx    │  setUser(data)
│                 │
└────────┬────────┘
         │
         │ 25. Рендерить UI:
         ▼

    ╔═══════════════════════════════════════════════════╗
    ║             OIDC Demo - Auth0          [Logout]   ║
    ╠═══════════════════════════════════════════════════╣
    ║                                                   ║
    ║   ┌───┐                                           ║
    ║   │ 👤│  John Doe                                 ║
    ║   └───┘  john@example.com                         ║
    ║          ID: auth0|507f1f77...                    ║
    ║                                                   ║
    ║   User Information                                ║
    ║   ┌─────────────────────────────────────────┐    ║
    ║   │ {                                       │    ║
    ║   │   "name": "John Doe",                   │    ║
    ║   │   "email": "john@example.com",          │    ║
    ║   │   "picture": "https://...",             │    ║
    ║   │   "authenticated": true                 │    ║
    ║   │ }                                       │    ║
    ║   └─────────────────────────────────────────┘    ║
    ║                                                   ║
    ║   Protected API Data                              ║
    ║   [ Fetch Protected Data ]                        ║
    ║                                                   ║
    ╚═══════════════════════════════════════════════════╝
```

---

### Фаза 4: 🔒 Fetch Protected Data

```
    User натискає "Fetch Protected Data"

┌─────────────────┐
│  Profile.jsx    │  fetchProtectedData()
│                 │
└────────┬────────┘
         │
         │ 26. GET /api/protected
         │     Cookie: JSESSIONID=new_session_123
         │     Host: localhost:8080
         ▼
┌─────────────────────────┐
│   Spring Security       │
│   Filter Chain          │
└────────┬────────────────┘
         │
         │ 27. Перевіряє:
         │     - JSESSIONID cookie присутній?  ✓
         │     - Session існує?  ✓
         │     - User authenticated?  ✓
         │     → Дозволити доступ!
         │
         ▼
┌─────────────────────────┐
│   UserController        │
│                         │
│   @GetMapping("/api/protected")
│   public Map getProtectedData() {
│     return {
│       "message": "This is protected data!",
│       "timestamp": System.currentTimeMillis()
│     }
│   }
└────────┬────────────────┘
         │
         │ 28. Повертає:
         │     {
         │       "message": "This is protected data! You are authenticated.",
         │       "timestamp": "1700000000000"
         │     }
         ▼
┌─────────────────┐
│  Profile.jsx    │  setProtectedData(data)
└────────┬────────┘
         │
         │ 29. Відображає дані:
         ▼

    ╔═══════════════════════════════════════════════════╗
    ║   Protected API Data                              ║
    ║   [ Fetch Protected Data ]                        ║
    ║                                                   ║
    ║   ┌─────────────────────────────────────────┐    ║
    ║   │ {                                       │    ║
    ║   │   "message": "This is protected data!",│    ║
    ║   │   "timestamp": "1700000000000"          │    ║
    ║   │ }                                       │    ║
    ║   └─────────────────────────────────────────┘    ║
    ╚═══════════════════════════════════════════════════╝
```

---

### Фаза 5: 🚪 Logout

```
    User натискає "Logout"

┌─────────────────┐
│  Profile.jsx    │  handleLogout()
│                 │  window.location.href = '/logout'
└────────┬────────┘
         │
         │ 30. POST /logout
         │     Cookie: JSESSIONID=new_session_123
         │     Host: localhost:8080
         ▼
┌─────────────────────────┐
│   Spring Security       │
│   Logout Filter         │
└────────┬────────────────┘
         │
         │ 31. Виконує logout logic:
         │
         │     1. Знаходить session за JSESSIONID
         │        ↓
         │     2. invalidateHttpSession(true)
         │        → Видаляє session з пам'яті
         │        ↓
         │     3. clearAuthentication(true)
         │        → Очищує SecurityContext
         │        ↓
         │     4. deleteCookies("JSESSIONID")
         │        → Встановлює Max-Age=0
         │
         │ 32. Повертає:
         │     302 Redirect
         │     Location: http://localhost:5173
         │     Set-Cookie: JSESSIONID=; Max-Age=0; Expires=Thu, 01 Jan 1970
         ▼
┌─────────────┐
│   Browser   │  Cookie видалено!
│             │  Переходить на /
└──────┬──────┘
       │
       │ 33. GET /
       ▼
┌─────────────────┐
│   React Home    │  Рендерить login page
└─────────────────┘

    ╔═══════════════════════════════════════════════════╗
    ║         OIDC Demo - Auth0                         ║
    ╠═══════════════════════════════════════════════════╣
    ║                                                   ║
    ║   Welcome to OIDC Authentication Demo            ║
    ║                                                   ║
    ║   This demo shows how to implement OpenID        ║
    ║   Connect (OIDC) authentication using Auth0,     ║
    ║   Spring Boot, and React.                        ║
    ║                                                   ║
    ║   Click the button below to login with Auth0.    ║
    ║                                                   ║
    ║   [     Login with Auth0     ]                   ║
    ║                                                   ║
    ╚═══════════════════════════════════════════════════╝
```

---

## 🔐 Безпека: Де що зберігається

```
┌─────────────────────────────────────────────────────────────────┐
│                     SECURITY BOUNDARIES                         │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────┐         ┌─────────────────┐         ┌──────────────┐
│    Browser      │         │   Spring Boot   │         │    Auth0     │
│                 │         │     Backend     │         │              │
│  ✅ Має:        │         │  ✅ Має:        │         │  ✅ Має:     │
│    - JSESSIONID │         │    - Sessions   │         │    - User DB │
│      cookie     │         │    - OidcUser   │         │    - Master  │
│    - React UI   │         │    - Tokens     │         │      keys    │
│                 │         │    - client_    │         │              │
│  ❌ НЕ має:     │         │      secret     │         │              │
│    - Tokens     │         │                 │         │              │
│    - User data  │         │  ❌ НЕ має:     │         │              │
│    - Secrets    │         │    - User       │         │              │
│                 │         │      password   │         │              │
└─────────────────┘         └─────────────────┘         └──────────────┘
         │                           │                           │
         │  HttpOnly Cookie          │  HTTPS POST              │
         │  (can't access via JS)    │  (with client_secret)    │
         └──────────►────────────────┴──────────►───────────────┘
```

---

## 🎯 Ключові моменти візуально

### 1. Authorization Code - одноразовий!

```
Auth0 генерує code
         │
         │ code=AUTH_CODE_123
         ▼
Backend отримує code
         │
         │ Використовує ОДИН раз
         ▼
Auth0 видаляє code  ◄── Повторне використання НЕМОЖЛИВЕ!
         │
         │ Повертає tokens
         ▼
Backend отримує tokens
```

### 2. Чому client_secret безпечний?

```
❌ ЯКБИ client_secret був у frontend:

Frontend (JS код)
  └── client_secret = "B9WokXr--wMO..."  ◄── Хакер читає код!
        └── Може отримати tokens для будь-кого! 😱


✅ З client_secret на backend:

Backend (.env файл)
  └── client_secret = "B9WokXr--wMO..."  ◄── Тільки server знає!
        └── Хакер НЕ має доступу до server файлів ✓
```

### 3. Session vs JWT comparison

```
┌─────────────────────────┐     ┌──────────────────────────┐
│   Session-based         │     │   JWT in Frontend        │
│   (наш проект)          │     │   (альтернатива)         │
├─────────────────────────┤     ├──────────────────────────┤
│                         │     │                          │
│  Frontend:              │     │  Frontend:               │
│    Cookie: JSESSIONID   │     │    localStorage.jwt      │
│                         │     │                          │
│  Backend:               │     │  Backend:                │
│    Session {            │     │    Перевіряє signature   │
│      OidcUser,          │     │    Витягує claims        │
│      tokens             │     │    NO storage!           │
│    }                    │     │                          │
│                         │     │                          │
│  ✅ Токени на backend   │     │  ❌ Токени у browser     │
│  ✅ HttpOnly cookie     │     │  ❌ XSS ризик            │
│  ✅ Легко invalidate    │     │  ✅ Stateless            │
│  ❌ Потребує storage    │     │  ✅ Scalable             │
│  ❌ Stateful            │     │  ❌ Важко invalidate     │
│                         │     │                          │
└─────────────────────────┘     └──────────────────────────┘
```

---

## 📈 Performance та Scalability

```
Request Flow Performance:

Frontend                Backend              Auth0
   │                       │                   │
   │ 1ms                   │                   │
   ├──────────────────────►│                   │
   │   GET /api/user       │                   │
   │   Cookie: JSESSIONID  │                   │
   │                       │                   │
   │                       │ 5ms               │
   │                       ├─ Session lookup   │
   │                       │  (in-memory)      │
   │                       │                   │
   │                       │ 2ms               │
   │                       ├─ Extract OidcUser │
   │                       │                   │
   │                       │ 1ms               │
   │                       ├─ Prepare response │
   │                       │                   │
   │ 2ms                   │                   │
   │◄──────────────────────┤                   │
   │   JSON response       │                   │
   │                       │                   │

Total: ~11ms (NO Auth0 call needed!) ✅

---

For comparison, if tokens were in frontend and
verified on each request:

Frontend                Backend              Auth0
   │                       │                   │
   │ 1ms                   │                   │
   ├──────────────────────►│                   │
   │   Bearer: JWT_TOKEN   │                   │
   │                       │ 50-100ms          │
   │                       ├──────────────────►│
   │                       │  Verify token     │
   │                       │◄──────────────────┤
   │                       │                   │
   │ 2ms                   │                   │
   │◄──────────────────────┤                   │

Total: ~55-105ms ❌
```

---

## 🎓 Висновок

Візуально ви можете побачити:

✅ **Розділення відповідальностей:**
- Frontend = UI + user interaction
- Backend = security + business logic
- Auth0 = authentication + user management

✅ **Потік даних завжди безпечний:**
- Sensitive data (tokens, secrets) залишаються на backend
- Frontend працює тільки з cookies
- Auth0 комунікує тільки з backend

✅ **Кожен компонент має свою роль:**
- Немає дублювання
- Чітка ізоляція
- Легко тестувати та підтримувати

Це і є **best practice** для modern web applications! 🚀
