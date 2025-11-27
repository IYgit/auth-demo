# Огляд проекту OIDC Demo

## 📁 Структура проекту

```
auth-demo/
│
├── 📚 Документація (читайте в цьому порядку)
│   ├── README.md                      # Основна документація та інструкції
│   ├── SUMMARY.md                     # ⭐ ПОЧНІТЬ ЗВІДСИ! Загальний підсумок
│   ├── QUICK_START.md                 # Швидкий старт за 5 хвилин
│   ├── OAUTH2_FLOW_ANALYSIS.md        # Детальний аналіз OAuth2 flow
│   ├── SEQUENCE_DIAGRAM.md            # Візуальна діаграма взаємодії
│   ├── COMPARISON_WITH_NODEJS.md      # Порівняння з Node.js підходом
│   └── AUTH0_SETUP.md                 # Налаштування Auth0
│
├── 🔧 Backend (Spring Boot)
│   ├── pom.xml                        # Maven конфігурація
│   ├── .env                           # Environment змінні (Auth0 credentials)
│   └── src/main/
│       ├── java/com/example/oidcdemo/
│       │   ├── OidcDemoApplication.java          # Main class
│       │   ├── config/
│       │   │   └── SecurityConfig.java           # Spring Security + OAuth2 + CORS
│       │   └── controller/
│       │       └── UserController.java           # REST API endpoints
│       └── resources/
│           └── application.properties             # Auth0 та Spring конфігурація
│
└── 🎨 Frontend (React + Vite)
    ├── package.json                   # npm dependencies
    ├── vite.config.js                 # Vite + proxy конфігурація
    ├── index.html                     # HTML template
    └── src/
        ├── main.jsx                   # React entry point
        ├── App.jsx                    # Router setup
        ├── index.css                  # Глобальні стилі
        └── pages/
            ├── Home.jsx               # Головна сторінка (Login button)
            └── Profile.jsx            # Профіль користувача + Protected API
```

---

## 🎯 Призначення кожного файлу

### 📚 Документація

| Файл | Призначення | Коли читати |
|------|-------------|-------------|
| **SUMMARY.md** | Загальний огляд, ключові концепції | 1️⃣ Перше що читати |
| **QUICK_START.md** | Інструкції для швидкого запуску | 2️⃣ Коли хочете запустити |
| **OAUTH2_FLOW_ANALYSIS.md** | Детальний аналіз всіх 14 HTTP запитів | 3️⃣ Для глибокого розуміння |
| **SEQUENCE_DIAGRAM.md** | ASCII діаграма послідовності | 4️⃣ Для візуалізації flow |
| **COMPARISON_WITH_NODEJS.md** | Порівняння підходів | 5️⃣ Для контексту |
| **AUTH0_SETUP.md** | Крок-за-кроком Auth0 setup | Коли налаштовуєте Auth0 |
| **README.md** | Основна документація | Загальна інформація |

---

### 🔧 Backend файли

#### `pom.xml` - Maven конфігурація
```xml
<!-- Основні залежності: -->
- spring-boot-starter-web          → REST API
- spring-boot-starter-security     → Безпека
- spring-boot-starter-oauth2-client → OAuth2/OIDC
- spring-boot-starter-oauth2-resource-server → JWT
```

#### `.env` - Environment змінні
```env
OIDC_PROVIDER=dev-d0lxp5xe6dokpb0o.eu.auth0.com
CLIENT_ID=ваш_client_id
CLIENT_SECRET=ваш_client_secret
```

#### `application.properties` - Spring конфігурація
**Що налаштовується:**
- Auth0 OAuth2 registration (client-id, client-secret, scope)
- Auth0 provider endpoints (authorize, token, userinfo, jwks)
- Redirect URI для callback
- CORS allowed origins

#### `OidcDemoApplication.java` - Main class
```java
@SpringBootApplication  // Запуск Spring Boot
public class OidcDemoApplication {
    public static void main(String[] args) {
        SpringApplication.run(OidcDemoApplication.class, args);
    }
}
```

#### `SecurityConfig.java` - Security конфігурація
**Що робить:**
- ✅ Налаштовує OAuth2 Login з Auth0
- ✅ Визначає які endpoints публічні/захищені
- ✅ Налаштовує CORS для frontend
- ✅ Налаштовує logout behavior
- ✅ Автоматично генерує `/oauth2/authorization/auth0` та `/login/oauth2/code/auth0`

**Ключові частини:**
```java
.authorizeHttpRequests(authorize -> authorize
    .requestMatchers("/", "/login/**", "/error").permitAll()  // Публічні
    .anyRequest().authenticated()                              // Решта - захищені
)
.oauth2Login(...)  // OAuth2 Login configuration
.logout(...)       // Logout configuration
```

#### `UserController.java` - REST API endpoints
**Endpoints:**

| Endpoint | Метод | Доступ | Призначення |
|----------|-------|--------|-------------|
| `/api/user` | GET | Authenticated | Повертає дані користувача з session |
| `/api/protected` | GET | Authenticated | Демонстрація захищеного endpoint |

**Як отримує дані користувача:**
```java
public Map<String, Object> getUser(@AuthenticationPrincipal OidcUser user) {
    // Spring Security автоматично витягує OidcUser з session
    // на основі JSESSIONID cookie
}
```

---

### 🎨 Frontend файли

#### `package.json` - npm залежності
```json
{
  "dependencies": {
    "react": "^18.2.0",           // React library
    "react-dom": "^18.2.0",       // React DOM rendering
    "react-router-dom": "^6.14.0" // Client-side routing
  },
  "devDependencies": {
    "vite": "^4.4.5",             // Build tool
    "@vitejs/plugin-react": "..."  // React plugin for Vite
  }
}
```

#### `vite.config.js` - Vite + Proxy
**Що робить:**
- Налаштовує Vite dev server на порт 5173
- Проксує `/api`, `/login`, `/logout` запити на backend (8080)
- Це дозволяє уникнути CORS проблем під час розробки

```javascript
server: {
  proxy: {
    '/api': 'http://localhost:8080',
    '/login': 'http://localhost:8080',
    '/logout': 'http://localhost:8080'
  }
}
```

#### `index.html` - HTML template
```html
<!DOCTYPE html>
<html>
  <body>
    <div id="root"></div>              <!-- React mount point -->
    <script src="/src/main.jsx"></script>  <!-- React entry -->
  </body>
</html>
```

#### `main.jsx` - React entry point
```javascript
ReactDOM.createRoot(document.getElementById('root')).render(
  <App />  // Рендерить App component
)
```

#### `App.jsx` - Router setup
```javascript
<Router>
  <Routes>
    <Route path="/" element={<Home />} />        // Головна
    <Route path="/profile" element={<Profile />} /> // Профіль
  </Routes>
</Router>
```

#### `index.css` - Глобальні стилі
- Gradient background
- Card styles
- Button styles
- Profile picture styles
- Responsive design

#### `pages/Home.jsx` - Головна сторінка
**Що робить:**
- Показує welcome message
- Кнопка "Login with Auth0"
- При кліку → redirect на `http://localhost:8080/oauth2/authorization/auth0`

```javascript
const handleLogin = () => {
  window.location.href = 'http://localhost:8080/oauth2/authorization/auth0'
}
```

#### `pages/Profile.jsx` - Профіль користувача
**Що робить:**
1. `useEffect` → викликає `fetchUserData()` при завантаженні
2. `fetchUserData()` → GET `/api/user` з `credentials: 'include'`
3. Якщо не authenticated → redirect на `/`
4. Показує:
   - Profile picture
   - Name, Email, ID
   - User info JSON
   - Button "Fetch Protected Data"
   - Button "Logout"

```javascript
// Fetch user data
const response = await fetch('http://localhost:8080/api/user', {
  credentials: 'include'  // ← Важливо! Передає cookies
});

// Fetch protected data
const response = await fetch('http://localhost:8080/api/protected', {
  credentials: 'include'
});

// Logout
window.location.href = 'http://localhost:8080/logout'
```

---

## 🔄 Взаємодія компонентів

### 1. Login Flow

```
User clicks "Login"
    ↓
Home.jsx → window.location.href = backend/oauth2/authorization/auth0
    ↓
Spring Security → generates Auth0 redirect URL
    ↓
Browser → Auth0 login page
    ↓
User enters credentials
    ↓
Auth0 → redirect to backend/callback?code=XXX
    ↓
Spring Security → exchanges code for tokens (Backend ↔ Auth0)
    ↓
Spring Security → creates session with OidcUser
    ↓
Backend → redirect to frontend/profile
    ↓
Profile.jsx → fetch /api/user
    ↓
Backend → returns user data from session
    ↓
Profile.jsx → displays user info
```

### 2. API Request Flow

```
User clicks "Fetch Protected Data"
    ↓
Profile.jsx → fetch('/api/protected', {credentials: 'include'})
    ↓
Browser → adds Cookie: JSESSIONID=xxx
    ↓
Backend → Spring Security checks session
    ↓
Backend → returns data
    ↓
Profile.jsx → displays data
```

### 3. Logout Flow

```
User clicks "Logout"
    ↓
Profile.jsx → window.location.href = backend/logout
    ↓
Spring Security → invalidates session
    ↓
Spring Security → deletes JSESSIONID cookie
    ↓
Backend → redirect to frontend/
    ↓
Home.jsx → shows login page
```

---

## 🔐 Ключові концепції безпеки

### 1. Чому токени НЕ передаються frontend?

```
❌ НЕБЕЗПЕЧНО:
Frontend зберігає tokens → XSS attack → hacker краде tokens

✅ БЕЗПЕЧНО:
Backend зберігає tokens → Frontend тільки має HttpOnly cookie
→ XSS не може вкрасти cookie
```

### 2. Як frontend автентифікує запити?

```
Frontend НЕ знає нічого про токени!
Frontend просто передає cookie:

fetch('/api/user', {
  credentials: 'include'  // ← Browser додає JSESSIONID cookie
})

Backend отримує cookie → знаходить session → витягує OidcUser → повертає дані
```

### 3. Захист від атак

| Атака | Захист в проекті |
|-------|------------------|
| **CSRF** | `state` параметр (Spring Security автоматично) |
| **XSS** | HttpOnly cookies + tokens на backend |
| **Token interception** | Authorization Code + client_secret |
| **Replay attacks** | `nonce` в ID Token |
| **CORS attacks** | CORS configuration з credentials |

---

## 🚀 Як запустити проект

### Швидкий старт:

```bash
# 1. Backend
cd auth-demo/backend
mvn spring-boot:run

# 2. Frontend (в іншому терміналі)
cd auth-demo/frontend
npm install
npm run dev

# 3. Відкрити в браузері
http://localhost:5173
```

**Детальні інструкції:** Дивіться [QUICK_START.md](QUICK_START.md)

---

## 📖 Що ви навчитесь

Після вивчення цього проекту ви будете розуміти:

✅ **OAuth2/OIDC Flow:**
- Authorization Request
- Token Exchange
- UserInfo retrieval
- Session management

✅ **Spring Security:**
- OAuth2 Client configuration
- Security Filter Chain
- Authentication Principal
- CORS configuration

✅ **React SPA:**
- Client-side routing
- Fetch API з credentials
- State management
- Component lifecycle

✅ **Безпека:**
- CSRF protection
- XSS prevention
- Token storage best practices
- Session vs stateless auth

✅ **Архітектура:**
- Separated frontend/backend
- REST API design
- SPA vs SSR
- CORS handling

---

## 💡 Корисні команди

### Backend:

```bash
# Запустити
mvn spring-boot:run

# Build
mvn clean package

# Run JAR
java -jar target/oidc-demo-backend-1.0.0.jar
```

### Frontend:

```bash
# Встановити залежності
npm install

# Dev server
npm run dev

# Build для production
npm run build

# Preview build
npm run preview
```

### Debugging:

```bash
# Backend з debug mode
mvn spring-boot:run -Dspring-boot.run.jvmArguments="-Xdebug -Xrunjdwp:transport=dt_socket,server=y,suspend=n,address=5005"

# Frontend з network inspection
# Відкрити Developer Tools → Network tab
```

---

## 🎓 Наступні кроки для вивчення

1. ✅ **Прочитати документацію** (SUMMARY.md → OAUTH2_FLOW_ANALYSIS.md)
2. ✅ **Запустити проект** (QUICK_START.md)
3. ✅ **Відкрити Developer Tools** → Network tab → побачити запити
4. ✅ **Модифікувати код**:
   - Додати новий endpoint в backend
   - Додати нову сторінку в frontend
   - Спробувати отримати додаткові scopes з Auth0
5. ✅ **Експерименти з безпекою**:
   - Спробувати зробити запит без credentials
   - Подивитись що станеться якщо видалити cookie
   - Перевірити CORS з іншого домену
6. ✅ **Порівняти з Node.js проектом** (COMPARISON_WITH_NODEJS.md)

---

## 🎉 Висновок

Цей проект - це **повний навчальний матеріал** для розуміння OAuth2/OIDC в контексті modern web applications.

**Основна мета:** Показати як правильно реалізувати безпечну авторизацію з розділеними frontend/backend.

**Результат:** Ви зрозумієте не тільки "як", але й "чому" кожен компонент працює саме так.

Приємного навчання! 🚀
