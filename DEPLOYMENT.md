# 🚀 Deployment Guide - Backpacker Portal

## 📋 Přehled

Tento dokument popisuje proces nasazení aplikace Backpacker Portal na Firebase Hosting s automatizovaným CI/CD pomocí GitHub Actions.

## 🏗️ Architektura Deployment

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────────┐
│   Development   │    │     Staging      │    │     Production      │
│                 │    │                  │    │                     │
│ feature/mainv2  │───▶│    develop       │───▶│       main          │
│ (auto deploy)   │    │  (auto deploy)   │    │  (manual approval)  │
└─────────────────┘    └──────────────────┘    └─────────────────────┘
```

## 🔧 Nastavení Firebase Projektů

### 1. Development Environment
- **Project ID**: `backpacker-portal-dev`
- **URL**: `https://backpacker-portal-dev.web.app`
- **Branch**: `feature/mainv2`, `develop`

### 2. Staging Environment
- **Project ID**: `backpacker-portal-staging`
- **URL**: `https://backpacker-portal-staging.web.app`
- **Branch**: `develop`

### 3. Production Environment
- **Project ID**: `backpacker-portal-prod`
- **URL**: `https://backpacker-portal-prod.web.app`
- **Branch**: `main`

## 🛠️ Lokální Deployment

### Příprava

```bash
# 1. Ujistěte se, že máte Firebase CLI
npm install -g firebase-tools

# 2. Přihlášení do Firebase
firebase login

# 3. Nastavení projektu
firebase use development  # nebo staging/production
```

### Build a Deploy

```bash
# Development
yarn firebase:deploy:dev

# Staging
yarn firebase:deploy:staging

# Production
yarn firebase:deploy:prod

# Pouze rules a indexy
yarn firebase:rules
yarn firebase:indexes
```

## 🤖 Automatizované Deployment (CI/CD)

### GitHub Secrets Konfigurace

V GitHub repository nastavte tyto secrets:

#### Firebase Configuration
```
VITE_API_KEY=your_firebase_api_key
VITE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_PROJECT_ID=your-project-id
VITE_STORAGE_BUCKET=your-project.appspot.com
VITE_MESSAGING_SENDER_ID=123456789
VITE_APP_ID=1:123456789:web:abcdef123456
VITE_MEASUREMENT_ID=G-XXXXXXXXXX
VITE_SENTRY_DSN=https://your-sentry-dsn@sentry.io/project
```

#### Firebase Service Accounts
```
FIREBASE_SERVICE_ACCOUNT_DEV={"type":"service_account"...}
FIREBASE_SERVICE_ACCOUNT_STAGING={"type":"service_account"...}
FIREBASE_SERVICE_ACCOUNT_PROD={"type":"service_account"...}
```

#### Firebase Project IDs
```
FIREBASE_PROJECT_ID_DEV=backpacker-portal-dev
FIREBASE_PROJECT_ID_STAGING=backpacker-portal-staging
FIREBASE_PROJECT_ID_PROD=backpacker-portal-prod
```

#### Firebase Token
```
FIREBASE_TOKEN=your_firebase_ci_token
```

### Workflow Triggers

1. **Pull Request** → Preview deployment
2. **Push to develop/feature/mainv2** → Development deployment
3. **Push to main** → Production deployment

## 📊 Monitoring a Logging

### Sentry Integration
- Chyby se automaticky odesílají do Sentry v produkci
- Development mode má rozšířené console logy

### Firebase Analytics
- Performance monitoring
- User behavior tracking
- Error tracking

## 🔒 Bezpečnost

### Firestore Rules
- Automaticky se nasazují s každým deployment
- Testováno během CI/CD procesu

### Storage Rules
- Secure upload a download pravidla
- Validace typů souborů a velikostí

### Hosting Headers
- Security headers (CSP, XSS Protection)
- Cache kontrola pro optimalizaci

## 🔄 Rollback Strategie

### Rychlý Rollback
```bash
# Použití předchozí verze z Firebase console
firebase hosting:clone SOURCE_SITE_ID:SOURCE_CHANNEL_ID TARGET_SITE_ID:live
```

### Git-based Rollback
```bash
# Revert commit a push
git revert HEAD
git push origin main
```

## 📈 Performance Optimalizace

### Build Optimalizace
- Tree shaking pro minimální bundle size
- Image optimalizace
- Lazy loading pro routes

### Caching Strategie
- Statické assety: 1 rok cache
- HTML: No cache pro čerstvý obsah
- Service Worker pro offline support

## 🚨 Troubleshooting

### Časté Problémy

1. **Build selhává**
   ```bash
   # Vyčistit node_modules a reinstalovat
   rm -rf node_modules yarn.lock
   yarn install
   ```

2. **Firebase deployment selhává**
   ```bash
   # Zkontrolovat Firebase projekt
   firebase projects:list
   firebase use --add
   ```

3. **Environment variables chybí**
   - Zkontrolujte GitHub Secrets
   - Ověřte .env soubory

### Debug Commands

```bash
# Lokální Firebase emulator
firebase emulators:start

# Preview build
yarn preview

# Testování pravidel
firebase emulators:exec "npm test" --only firestore
```

## 📝 Deployment Checklist

### Před Deployment
- [ ] Tests prošly
- [ ] Linter bez chyb
- [ ] Environment variables nastaveny
- [ ] Firebase rules aktualizovány
- [ ] Sentry DSN konfigurováno

### Po Deployment
- [ ] Funkčnost aplikace
- [ ] Sentry error tracking
- [ ] Performance monitoring
- [ ] User feedback

## 📞 Podpora

Pro problémy s deployment kontaktujte:
- Development team: `dev-team@backpackerportal.com`
- DevOps: `devops@backpackerportal.com`

---

*Last updated: $(date)*