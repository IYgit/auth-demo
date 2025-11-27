# Порівняння: Node.js (Passport) vs Spring Boot (OAuth2 Client)

## Архітектурні відмінності

### Існуючий проект (Node.js + Passport + Handlebars)
```
┌──────────────────────────────────────┐
│      Monolithic Application          │
│  ┌────────────────────────────────┐  │
│  │   Express.js Server            │  │
│  │   - Backend Logic              │  │
│  │   - Passport Auth              │  │
│  │   - Handlebars Templates (SSR) │  │
│  │   - Session Management         │  │
│  └────────────────────────────────┘  │
│         Port: 3000                    │
└──────────────────────────────────────┘
```

### Demo проект (Spring Boot + React)
```
┌─────────────────────┐    ┌─────────────────────┐
│   React Frontend    │    │   Spring Boot       │
│   - SPA             │◄──>│   - REST API        │
│   - Client-side     │    │   - OAuth2 Client   │
│     routing         │    │   - Session Mgmt    │
│   Port: 5173        │    │   Port: 8080        │
└─────────────────────┘    └─────────────────────┘
      (Separated Architecture)
```

---

## Детальне порівняння коду

### 1. **Ініціалізація Auth0**

#### Node.js (src/server.js:18-30)
```javascript
const Auth0Strategy = require('passport-auth0');

const auth0Strategy = new Auth0Strategy(
  {
    domain: process.env.OIDC_PROVIDER,
    clientID: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    callbackURL: 'http://localhost:3000/callback'
  },
  (accessToken, refreshToken, extraParams, profile, done) => {
    profile.idToken = extraParams.id_token;
    return done(null, profile);
  }
);
passport.use(auth0Strategy);
```

#### Spring Boot (application.properties:4-15)
```properties
spring.security.oauth2.client.registration.auth0.client-id=${CLIENT_ID}
spring.security.oauth2.client.registration.auth0.client-secret=${CLIENT_SECRET}
spring.security.oauth2.client.registration.auth0.scope=openid,profile,email
spring.security.oauth2.client.registration.auth0.authorization-grant-type=authorization_code
spring.security.oauth2.client.registration.auth0.redirect-uri=http://localhost:8080/login/oauth2/code/auth0

spring.security.oauth2.client.provider.auth0.authorization-uri=https://${OIDC_PROVIDER}/authorize
spring.security.oauth2.client.provider.auth0.token-uri=https://${OIDC_PROVIDER}/oauth/token
spring.security.oauth2.client.provider.auth0.user-info-uri=https://${OIDC_PROVIDER}/userinfo
spring.security.oauth2.client.provider.auth0.jwk-set-uri=https://${OIDC_PROVIDER}/.well-known/jwks.json
```

**Висновок:** Spring Boot використовує конфігурацію через properties, Passport - через код.

---

### 2. **Login Endpoint**

#### Node.js (src/server.js:61-66)
```javascript
app.get(
  '/login',
  passport.authenticate('auth0', {
    scope: 'openid email profile'
  })
);
```

**URL для логіну:** `http://localhost:3000/login`

#### Spring Boot (автоматичний endpoint)
```java
// SecurityConfig.java:30-32
.oauth2Login(oauth2 -> oauth2
    .defaultSuccessUrl("http://localhost:5173/profile", true)
)
```

**URL для логіну:** `http://localhost:8080/oauth2/authorization/auth0`

**Висновок:**
- Node.js: `/login` (кастомний)
- Spring Boot: `/oauth2/authorization/{registrationId}` (стандартний)

---

### 3. **Callback Endpoint**

#### Node.js (src/server.js:68-77)
```javascript
app.get('/callback', (req, res, next) => {
  passport.authenticate('auth0', (err, user) => {
    if (err) return next(err);
    if (!user) return res.redirect('/login');
    req.logIn(user, function(err) {
      if (err) return next(err);
      res.redirect('/profile');
    });
  })(req, res, next);
});
```

**Callback URL:** `http://localhost:3000/callback`

#### Spring Boot (автоматична обробка)
```properties
# application.properties:8
spring.security.oauth2.client.registration.auth0.redirect-uri=http://localhost:8080/login/oauth2/code/auth0
```

**Callback URL:** `http://localhost:8080/login/oauth2/code/auth0`

**Що робить Spring Security автоматично:**
1. Приймає `code` та `state` параметри
2. Перевіряє `state` (CSRF захист)
3. Обмінює `code` на токени (POST до `/oauth/token`)
4. Отримує user info (GET до `/userinfo`)
5. Створює `OidcUser` object
6. Зберігає в session
7. Редиректить на success URL

**Висновок:** Spring Boot робить все автоматично, в Node.js треба керувати вручну.

---

### 4. **Profile Endpoint**

#### Node.js (src/server.js:53-59)
```javascript
app.get('/profile', (req, res) => {
  const { user } = req.session.passport;
  res.render('profile', {
    idToken: user.idToken,
    decodedIdToken: user._json
  });
});
```

**Рендерить:** Handlebars template (Server-Side Rendering)

#### Spring Boot (UserController.java:14-29)
```java
@GetMapping("/api/user")
public Map<String, Object> getUser(@AuthenticationPrincipal OidcUser user) {
    Map<String, Object> userInfo = new HashMap<>();

    if (user != null) {
        userInfo.put("name", user.getFullName());
        userInfo.put("email", user.getEmail());
        userInfo.put("picture", user.getPicture());
        userInfo.put("sub", user.getSubject());
        userInfo.put("authenticated", true);
    }

    return userInfo;
}
```

**React Frontend (Profile.jsx:15-23)**
```javascript
const fetchUserData = async () => {
  const response = await fetch('http://localhost:8080/api/user', {
    credentials: 'include'
  });
  const data = await response.json();
  setUser(data);
}
```

**Висновок:**
- Node.js: SSR (Server-Side Rendering)
- Spring Boot + React: CSR (Client-Side Rendering) + REST API

---

### 5. **Session Configuration**

#### Node.js (src/server.js:32-44)
```javascript
passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((user, done) => done(null, user));

app.use(passport.initialize());
app.use(passport.session());

app.use(session({
  secret: crypto.randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false
}));
```

**Session storage:** In-memory (за замовчуванням)

#### Spring Boot (автоматично)
```java
// Spring Session автоматично налаштовується
// SecurityFilterChain автоматично інтегрується з session
```

**Session storage:** In-memory (за замовчуванням), можна налаштувати Redis/JDBC

**Висновок:** Обидва використовують session, але Spring Boot більш автоматизований.

---

### 6. **Logout**

#### Node.js (не реалізовано в поточному проекті)
```javascript
// Треба додати:
app.get('/logout', (req, res) => {
  req.logout();
  res.redirect('/');
});
```

#### Spring Boot (SecurityConfig.java:33-38)
```java
.logout(logout -> logout
    .logoutSuccessUrl("http://localhost:5173")
    .invalidateHttpSession(true)
    .clearAuthentication(true)
    .deleteCookies("JSESSIONID")
)
```

**Висновок:** Spring Boot має вбудовану підтримку logout з повним очищенням.

---

### 7. **CORS Configuration**

#### Node.js (не потрібно)
Оскільки frontend і backend на одному порту - CORS не потрібен.

#### Spring Boot (SecurityConfig.java:44-54)
```java
@Bean
public CorsConfigurationSource corsConfigurationSource() {
    CorsConfiguration configuration = new CorsConfiguration();
    configuration.setAllowedOrigins(Arrays.asList("http://localhost:5173"));
    configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE"));
    configuration.setAllowedHeaders(Arrays.asList("*"));
    configuration.setAllowCredentials(true);
    return source;
}
```

**Висновок:** Spring Boot потребує CORS через розділені порти (5173 та 8080).

---

## Порівняльна таблиця

| Аспект | Node.js (Passport) | Spring Boot (OAuth2 Client) |
|--------|-------------------|----------------------------|
| **Архітектура** | Monolithic (SSR) | Separated (API + SPA) |
| **Framework** | Express.js | Spring Boot |
| **Auth Library** | Passport.js | Spring Security OAuth2 |
| **Frontend** | Handlebars (SSR) | React (CSR) |
| **Ports** | 3000 | 8080 (backend), 5173 (frontend) |
| **Login URL** | `/login` | `/oauth2/authorization/auth0` |
| **Callback URL** | `/callback` | `/login/oauth2/code/auth0` |
| **Session** | express-session | Spring Session |
| **CORS** | Не потрібен | Необхідний |
| **User Object** | `req.session.passport.user` | `@AuthenticationPrincipal OidcUser` |
| **Автоматизація** | Ручна конфігурація | Високий рівень автоматизації |
| **Config** | JavaScript код | Properties файл |
| **Error Handling** | Ручне | Автоматичне (більшість випадків) |

---

## Flow порівняння

### Node.js Flow
```
1. Browser → /login (Node.js)
2. Node.js → Auth0 /authorize (redirect)
3. Auth0 → /callback?code=XXX (Node.js)
4. Node.js → Auth0 /oauth/token (Passport робить)
5. Node.js → Auth0 /userinfo (Passport робить)
6. Node.js → render profile.handlebars (SSR)
7. Browser отримує готовий HTML
```

### Spring Boot + React Flow
```
1. Browser → /oauth2/authorization/auth0 (Spring)
2. Spring → Auth0 /authorize (redirect)
3. Auth0 → /login/oauth2/code/auth0?code=XXX (Spring)
4. Spring → Auth0 /oauth/token (Spring Security робить)
5. Spring → Auth0 /userinfo (Spring Security робить)
6. Spring → redirect to React /profile
7. React → /api/user (Spring) - fetch user data
8. Spring → return JSON
9. React → render (CSR)
```

**Ключова різниця:**
- Node.js: Server генерує HTML
- Spring Boot: Server генерує JSON, React генерує HTML

---

## Які дані зберігаються в session

### Node.js Session
```javascript
{
  passport: {
    user: {
      displayName: "John Doe",
      emails: [{value: "john@example.com"}],
      _json: {
        sub: "auth0|xxx",
        name: "John Doe",
        email: "john@example.com",
        picture: "https://..."
      },
      idToken: "eyJhbGc...",
      _raw: "{...}"
    }
  }
}
```

### Spring Boot Session
```java
{
  SPRING_SECURITY_CONTEXT: {
    Authentication: {
      principal: OidcUser {
        attributes: {
          sub: "auth0|xxx",
          name: "John Doe",
          email: "john@example.com",
          picture: "https://..."
        },
        idToken: OidcIdToken {
          tokenValue: "eyJhbGc...",
          claims: {...}
        },
        authorities: [ROLE_USER, SCOPE_openid, SCOPE_profile, SCOPE_email]
      }
    }
  }
}
```

**Висновок:** Обидва зберігають схожі дані, але Spring Boot більш структурований.

---

## Переваги і недоліки

### Node.js + Passport

**Переваги:**
✅ Простота для невеликих проектів
✅ Менше boilerplate коду
✅ Один сервер (простіша деплой)
✅ SSR = швидший First Contentful Paint
✅ Гнучкість конфігурації

**Недоліки:**
❌ Ручне управління багатьма аспектами
❌ Менш типобезпечний (JavaScript)
❌ Важче масштабувати
❌ Монолітна архітектура
❌ Важче тестувати окремо frontend/backend

### Spring Boot + React

**Переваги:**
✅ Чітке розділення frontend/backend
✅ Типобезпека (Java)
✅ Автоматизація (Spring Security)
✅ Легше масштабувати
✅ Окреме тестування компонентів
✅ Modern SPA experience
✅ Легше додавати mobile apps (той самий API)

**Недоліки:**
❌ Більше boilerplate (конфігурація)
❌ Два окремі проекти для деплою
❌ Потрібен CORS
❌ Складніша початкова настройка
❌ Більше ресурсів (2 сервери)

---

## Коли використовувати що?

### Використовуйте Node.js + Passport коли:
- Невеликий проект / MVP
- Команда знає JavaScript
- Потрібен швидкий старт
- SSR критичний для SEO
- Один розробник

### Використовуйте Spring Boot + React коли:
- Enterprise проект
- Потрібна масштабованість
- Окремі команди frontend/backend
- Потрібні mobile apps в майбутньому
- Типобезпека важлива
- Багато бізнес-логіки на backend

---

## Міграція з Node.js на Spring Boot

Якщо ви хочете мігрувати існуючий проект:

### Крок 1: Створити Spring Boot backend
```bash
# Скопіювати .env
# Налаштувати application.properties
# Створити SecurityConfig
```

### Крок 2: Створити API endpoints
```java
// Замість res.render('profile')
// Створити REST endpoints:
@GetMapping("/api/user")
@GetMapping("/api/protected")
```

### Крок 3: Створити React frontend
```bash
# npm create vite@latest frontend
# Реалізувати компоненти
# Підключити до API
```

### Крок 4: Тестування
```bash
# Запустити обидва сервери
# Перевірити flow
# Налаштувати CORS
```

### Крок 5: Поступова міграція
```
1. Залишити Node.js як основний
2. Додати нові фічі в Spring Boot
3. Поступово переносити старі фічі
4. Вимкнути Node.js коли все готово
```

---

## Висновок

**Обидва підходи реалізують ТОЙ САМИЙ OAuth2/OIDC Flow!**

Різниця тільки в:
- Мові програмування (JavaScript vs Java)
- Архітектурі (Monolithic vs Separated)
- Рівні автоматизації (Manual vs Automated)
- Rendering strategy (SSR vs CSR)

**Вибір залежить від:**
- Розміру проекту
- Команди
- Вимог до масштабованості
- Preferences

Demo проект показує **modern approach** з розділеними concerns, що є **industry best practice** для великих проектів.
