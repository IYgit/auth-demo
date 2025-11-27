# OAuth2/OIDC Sequence Diagram

## Візуальна діаграма повного flow

```
┌─────────┐          ┌──────────┐          ┌──────────┐          ┌─────────┐
│ Browser │          │ Frontend │          │ Backend  │          │  Auth0  │
│         │          │  React   │          │  Spring  │          │  OIDC   │
└────┬────┘          └────┬─────┘          └────┬─────┘          └────┬────┘
     │                    │                     │                     │
     │  1. Відкрити /     │                     │                     │
     ├──────────────────>│                     │                     │
     │                    │                     │                     │
     │  2. Натиснути "Login with Auth0"        │                     │
     │                    │                     │                     │
     │  3. window.location.href = backend/oauth2/authorization/auth0 │
     ├────────────────────┴─────────────────────>                    │
     │                                          │                     │
     │  4. 302 Redirect to Auth0                │                     │
     │  Location: Auth0/authorize?              │                     │
     │    client_id=XXX&                        │                     │
     │    scope=openid profile email&           │                     │
     │    state=abc123&                         │                     │
     │    redirect_uri=backend/callback         │                     │
     │<─────────────────────────────────────────┤                     │
     │  Set-Cookie: JSESSIONID=xxx              │                     │
     │                                          │                     │
     │  5. GET /authorize?params                │                     │
     ├──────────────────────────────────────────┴─────────────────────>
     │                                                                │
     │  6. Login Form (якщо не авторизований)                         │
     │<───────────────────────────────────────────────────────────────┤
     │  HTML: Username/Password form                                  │
     │                                                                │
     │  7. POST /usernamepassword/login                               │
     │     { username, password }                                     │
     ├────────────────────────────────────────────────────────────────>
     │                                                                │
     │  8. 200 OK + Auth0 Session Cookie                              │
     │<───────────────────────────────────────────────────────────────┤
     │  Set-Cookie: auth0=session_token                               │
     │                                                                │
     │  9. 302 Redirect to Backend Callback                           │
     │  Location: backend/callback?                                   │
     │    code=AUTHORIZATION_CODE&                                    │
     │    state=abc123                                                │
     │<───────────────────────────────────────────────────────────────┤
     │                                                                │
     │  10. GET /callback?code=XXX&state=abc123                       │
     ├──────────────────────────────────────────>                     │
     │  Cookie: JSESSIONID=xxx                  │                     │
     │                                          │                     │
     │                    ┌─────────────────────┴─ Spring Security    │
     │                    │  перевіряє state    обробляє callback ────┘
     │                    │                     │                     │
     │                    │  11. POST /oauth/token                    │
     │                    │  (Backend to Auth0) │                     │
     │                    │     grant_type=authorization_code         │
     │                    │     code=XXX        │                     │
     │                    │     client_id=XXX   │                     │
     │                    │     client_secret=XXX                     │
     │                    │                     ├─────────────────────>
     │                    │                     │                     │
     │                    │  12. 200 OK         │                     │
     │                    │     {               │                     │
     │                    │       access_token: JWT                   │
     │                    │       id_token: JWT │                     │
     │                    │       refresh_token │                     │
     │                    │     }               │                     │
     │                    │                     <─────────────────────┤
     │                    │                     │                     │
     │                    │  13. GET /userinfo  │                     │
     │                    │  Authorization: Bearer ACCESS_TOKEN       │
     │                    │                     ├─────────────────────>
     │                    │                     │                     │
     │                    │  14. 200 OK         │                     │
     │                    │     {               │                     │
     │                    │       sub: "auth0|XXX"                    │
     │                    │       name: "John"  │                     │
     │                    │       email: "..."  │                     │
     │                    │       picture: "..." │                    │
     │                    │     }               │                     │
     │                    │                     <─────────────────────┤
     │                    │                     │                     │
     │                    │  Створює OidcUser   │                     │
     │                    │  Зберігає в Session │                     │
     │                    └─────────────────────┤                     │
     │                                          │                     │
     │  15. 302 Redirect to Frontend /profile   │                     │
     │<─────────────────────────────────────────┤                     │
     │  Set-Cookie: JSESSIONID=new_id           │                     │
     │                                          │                     │
     │  16. GET /profile                        │                     │
     ├──────────────────>│                     │                     │
     │                    │                     │                     │
     │  17. React render Profile component      │                     │
     │                    │                     │                     │
     │  18. useEffect() → fetchUserData()       │                     │
     │                    │                     │                     │
     │  19. GET /api/user │                     │                     │
     │  Cookie: JSESSIONID=new_id               │                     │
     ├────────────────────┴─────────────────────>                     │
     │                                          │                     │
     │                    ┌─────────────────────┴─ Spring Security    │
     │                    │  перевіряє Session  витягує OidcUser ─────┘
     │                    │                     │                     │
     │  20. 200 OK        │                     │                     │
     │     {              │                     │                     │
     │       name: "John",│                     │                     │
     │       email: "...", │                    │                     │
     │       picture: "...",                    │                     │
     │       authenticated: true                │                     │
     │     }              │                     │                     │
     │<───────────────────┴─────────────────────┤                     │
     │                    │                     │                     │
     │  21. Показати дані користувача           │                     │
     │                    │                     │                     │
     │                                                                │
     │  ═══════════════════════════════════════════════════════════  │
     │  Користувач натискає "Fetch Protected Data"                   │
     │  ═══════════════════════════════════════════════════════════  │
     │                    │                     │                     │
     │  22. GET /api/protected                  │                     │
     │  Cookie: JSESSIONID=new_id               │                     │
     ├────────────────────┴─────────────────────>                     │
     │                                          │                     │
     │  23. 200 OK        │                     │                     │
     │     {              │                     │                     │
     │       message: "Protected data!",        │                     │
     │       timestamp: 1700000000              │                     │
     │     }              │                     │                     │
     │<───────────────────┴─────────────────────┤                     │
     │                    │                     │                     │
     │  24. Показати protected дані             │                     │
     │                    │                     │                     │
     │                                                                │
     │  ═══════════════════════════════════════════════════════════  │
     │  Користувач натискає "Logout"                                 │
     │  ═══════════════════════════════════════════════════════════  │
     │                    │                     │                     │
     │  25. POST /logout  │                     │                     │
     │  Cookie: JSESSIONID=new_id               │                     │
     ├────────────────────┴─────────────────────>                     │
     │                                          │                     │
     │                    ┌─────────────────────┴─ Spring Security    │
     │                    │  invalidateHttpSession()                  │
     │                    │  clearAuthentication()                    │
     │                    │  deleteCookies("JSESSIONID")              │
     │                    └─────────────────────┤                     │
     │                                          │                     │
     │  26. 302 Redirect to Frontend /          │                     │
     │<─────────────────────────────────────────┤                     │
     │  Set-Cookie: JSESSIONID=; Max-Age=0      │                     │
     │                                          │                     │
     │  27. GET /                               │                     │
     ├──────────────────>│                     │                     │
     │                    │                     │                     │
     │  28. Показати Login page                 │                     │
     │                    │                     │                     │
     ▼                    ▼                     ▼                     ▼
```

---

## Ключові моменти діаграми

### 🔵 **Кроки 1-10: Authorization Phase**
- Користувач ініціює login
- Backend генерує OAuth2 запит
- Auth0 автентифікує користувача
- Auth0 повертає Authorization Code

### 🟢 **Кроки 11-15: Token Exchange Phase**
- Backend обмінює code на токени (приватно!)
- Backend отримує user info
- Backend створює session
- Redirect на frontend

### 🟡 **Кроки 16-21: Profile Loading Phase**
- Frontend завантажує профіль
- Backend повертає дані з session
- Відображення профілю

### 🟠 **Кроки 22-24: API Interaction Phase**
- Frontend запитує protected endpoint
- Backend перевіряє session
- Повертає захищені дані

### 🔴 **Кроки 25-28: Logout Phase**
- Видалення session
- Очищення cookies
- Redirect на home

---

## Важливі деталі

### 🔐 Backend-to-Auth0 комунікація (приватна)
```
Кроки 11-14 виконуються БЕЗ участі браузера!
Backend <──────────> Auth0
  - POST /oauth/token (з client_secret!)
  - GET /userinfo (з access_token!)

Браузер НЕ бачить:
  ❌ client_secret
  ❌ access_token
  ❌ id_token
  ❌ refresh_token
```

### 🍪 Session-based Authentication
```
Browser                    Backend
   │                          │
   │  Cookie: JSESSIONID  ────>  Session Store
   │                          │  ┌────────────────┐
   │                          │  │ JSESSIONID:    │
   │                          │  │   OidcUser {   │
   │                          │  │     tokens,    │
   │                          │  │     userinfo   │
   │                          │  │   }            │
   │                          │  └────────────────┘
```

### 🔄 Redirects vs API Calls

**Redirects (змінюють URL в браузері):**
- Крок 3: Frontend → Backend (початок OAuth2)
- Крок 4: Backend → Browser → Auth0
- Крок 9: Auth0 → Browser → Backend
- Крок 15: Backend → Browser → Frontend
- Крок 26: Backend → Browser → Frontend

**API Calls (fetch з credentials):**
- Крок 19: Frontend → Backend (`/api/user`)
- Крок 22: Frontend → Backend (`/api/protected`)

**Direct submits:**
- Крок 7: Browser → Auth0 (форма логіну)
- Крок 25: Browser → Backend (`/logout`)

---

## Порівняння з існуючим Node.js проектом

### Ваш поточний проект (`src/server.js`):
```javascript
app.get('/login',
  passport.authenticate('auth0', {
    scope: 'openid email profile'
  })
);

app.get('/callback', (req, res, next) => {
  passport.authenticate('auth0', ...)(req, res, next);
});
```

### Demo проект (Spring Boot):
```java
// SecurityConfig.java
.oauth2Login(oauth2 -> oauth2
    .defaultSuccessUrl("http://localhost:5173/profile", true)
)
// Автоматично генерує:
// - /oauth2/authorization/auth0 (початок)
// - /login/oauth2/code/auth0 (callback)
```

**Обидва роблять ТЕ САМЕ**, просто різний синтаксис!

---

## Тайминги і TTL

| Компонент | Тривалість життя |
|-----------|------------------|
| Authorization Code | ~10 хвилин (одноразовий) |
| Access Token | 24 години (налаштовується в Auth0) |
| ID Token | 24 години (налаштовується в Auth0) |
| Refresh Token | 30 днів (якщо увімкнено) |
| JSESSIONID Session | До logout або 30 хв неактивності |
| Auth0 Session | До logout в Auth0 |

---

## Безпека на кожному кроці

| Крок | Захист |
|------|--------|
| 3-4 | `state` параметр запобігає CSRF |
| 6-7 | HTTPS до Auth0, credentials не в URL |
| 9 | Authorization Code - одноразовий |
| 11 | `client_secret` - тільки backend знає |
| 11 | Code + Secret разом - двофакторний |
| 15 | HttpOnly cookie - захист від XSS |
| 19,22 | Session перевіряється на backend |
| 25 | Session invalidation - повне очищення |

