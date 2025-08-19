# Deployment Guide

Tento dokument popisuje proces nasazení Backpacker Portal aplikace.

## Přehled

Aplikace používá **GitLab CI/CD** pro automatizované nasazení:
- **Hosting**: Hostinger (statické soubory)
- **Backend**: Firebase (Firestore, Storage, Authentication)
- **CI/CD**: GitLab CI s FTP deploymentem
- **Prostředí**: Jedno production prostředí

## GitLab CI/CD Pipeline

Pipeline je definován v `.gitlab-ci.yml` a automaticky se spouští při push do `develop` nebo `main` branch.

### Etapy pipeline:

1. **Test** - spouští unit testy a kontroly kvality
2. **Build** - kompiluje aplikaci
3. **Deploy** - nasazuje na Hostinger pomocí FTP (manuální)

Více informací najdete v [HOSTINGER_DEPLOYMENT.md](./HOSTINGER_DEPLOYMENT.md).

## Prostředí

Aplikace používá jedno production prostředí:

- **Production** - live aplikace (yourdomain.com)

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

### Production (Hostinger via FTP)

```bash
# Deployment do production prostředí
yarn hostinger:deploy
```

### Firebase Rules

```bash
# Deployment Firebase rules a storage
yarn firebase:rules
```

## Environment Variables

Vytvořte `.env.hostinger` soubor s následujícími proměnnými:

```bash
# Hostinger FTP
FTP_USERNAME="your_ftp_username"
FTP_PASSWORD="your_ftp_password"
FTP_SERVER="your_domain.com"
FTP_PATH="/public_html"
HOSTINGER_URL="https://yourdomain.com"

# Firebase
FIREBASE_TOKEN="your_firebase_token"
```

## Monitoring

### Firebase Console

- **Firestore** - databáze
- **Storage** - soubory
- **Authentication** - uživatelé

### GitLab CI/CD

- **Pipelines** - stav buildů a testů
- **Environments** - deployment historie
- **Coverage** - pokrytí testy

### Hostinger Panel

- **File Manager** - soubory na serveru
- **FTP Accounts** - FTP přístupy
- **DNS Manager** - domény a subdomény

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

1. Zkontrolujte FTP credentials v GitLab variables
2. Ověřte FTP server adresu
3. Zkontrolujte build artifacts v pipeline
4. Ověřte Firebase token pro rules deployment

## Bezpečnost

- FTP credentials jsou maskované v GitLab
- Production deployment vyžaduje manuální potvrzení
- Všechny deploymenty jsou manuální
- Security scan běží automaticky
- Firebase rules se nasazují samostatně

## Support

Pro problémy s deploymentem:

1. Zkontrolujte GitLab CI/CD pipeline logy
2. Ověřte FTP credentials
3. Zkontrolujte Firebase console
4. Spusťte lokální testy
5. Kontaktujte DevOps tým