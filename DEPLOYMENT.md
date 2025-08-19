# Deployment Guide

Tento dokument popisuje proces nasazení Backpacker Portal aplikace.

## Přehled

Aplikace používá **GitLab CI/CD** pro automatizované nasazení do Firebase hosting. Pipeline automaticky spouští testy, builduje aplikaci a umožňuje manuální deployment do různých prostředí.

## GitLab CI/CD Pipeline

Pipeline je definován v `.gitlab-ci.yml` a automaticky se spouští při push do `develop` nebo `main` branch.

### Etapy pipeline:

1. **Test** - spouští unit testy a kontroly kvality
2. **Build** - kompiluje aplikaci
3. **Deploy** - nasazuje do Firebase (manuální)

Více informací najdete v [GITLAB_CI.md](./GITLAB_CI.md).

## Firebase Projekty

Aplikace podporuje tři prostředí:

- **Development** - pro testování nových funkcí
- **Staging** - pro finální testování před production
- **Production** - live aplikace

## Lokální Development

### Předpoklady

- Node.js 18+
- Yarn
- Firebase CLI

### Instalace

```bash
# Instalace závislostí
yarn install

# Spuštění development serveru
yarn dev

# Build aplikace
yarn build

# Spuštění testů
yarn test:run
```

### Firebase Setup

```bash
# Přihlášení do Firebase
firebase login

# Inicializace projektu
yarn firebase:init

# Lokální testování
yarn firebase:serve
```

## Deployment

### Development

```bash
# Deployment do development prostředí
yarn firebase:deploy:dev
```

### Staging

```bash
# Deployment do staging prostředí
yarn firebase:deploy:staging
```

### Production

```bash
# Deployment do production prostředí
yarn firebase:deploy:prod
```

## Environment Variables

Vytvořte `.env.production` soubor s následujícími proměnnými:

```bash
VITE_API_KEY=your_api_key
VITE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_PROJECT_ID=your_project_id
VITE_STORAGE_BUCKET=your_project.appspot.com
VITE_MESSAGING_SENDER_ID=your_sender_id
VITE_APP_ID=your_app_id
VITE_MEASUREMENT_ID=your_measurement_id
VITE_SENTRY_DSN=your_sentry_dsn
```

## Monitoring

### Firebase Console

- **Hosting** - stav nasazení
- **Firestore** - databáze
- **Storage** - soubory
- **Authentication** - uživatelé

### GitLab CI/CD

- **Pipelines** - stav buildů a testů
- **Environments** - deployment historie
- **Coverage** - pokrytí testy

## Troubleshooting

### Build Errors

```bash
# Kontrola TypeScript chyb
yarn build

# Kontrola linting
yarn lint

# Oprava formátování
yarn format
```

### Test Errors

```bash
# Spuštění testů
yarn test:run

# Spuštění s UI
yarn test:ui

# Coverage report
yarn test:coverage
```

### Deployment Errors

1. Zkontrolujte Firebase tokeny v GitLab variables
2. Ověřte Firebase project aliasy
3. Zkontrolujte build artifacts v pipeline

## Bezpečnost

- Firebase tokeny jsou maskované v GitLab
- Production deployment vyžaduje tag
- Všechny deploymenty jsou manuální
- Security scan běží automaticky

## Support

Pro problémy s deploymentem:

1. Zkontrolujte GitLab CI/CD pipeline logy
2. Ověřte Firebase console
3. Spusťte lokální testy
4. Kontaktujte DevOps tým