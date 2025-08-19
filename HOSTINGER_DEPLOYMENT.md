# Hostinger Deployment Guide (FTP)

Tento dokument popisuje, jak nasadit Backpacker Portal aplikaci na Hostinger hosting pomocí FTP.

## Přehled

- **Hosting**: Hostinger (statické soubory)
- **Backend**: Firebase (Firestore, Storage, Authentication)
- **CI/CD**: GitLab CI s FTP deploymentem
- **Prostředí**: Jedno production prostředí

## Výhody Hostinger vs Firebase

### Hostinger
- ✅ Lepší cena pro production
- ✅ Vlastní doména
- ✅ Lepší SEO
- ✅ Více kontrol nad serverem
- ✅ Lepší performance

### Firebase (zachováváme)
- ✅ Firestore databáze
- ✅ Storage pro soubory
- ✅ Authentication
- ✅ Real-time updates

## Nastavení Hostinger

### 1. Vytvoření hosting účtu
1. Zaregistrujte se na [hostinger.com](https://hostinger.com)
2. Vyberte hosting plán (doporučuji Premium nebo Business)
3. Zaregistrujte doménu nebo použijte existující

### 2. FTP Access
1. V Hostinger panelu jděte do **Files > FTP Accounts**
2. Vytvořte nový FTP účet nebo použijte existující
3. Zkopírujte FTP credentials (username, password, server)

### 3. File Manager
1. V Hostinger panelu jděte do **Files > File Manager**
2. Použijte `public_html/` složku pro production

## GitLab CI Variables

V GitLab projektu nastavte následující proměnné:

### FTP Credentials
```bash
FTP_USERNAME          # FTP username
FTP_PASSWORD          # FTP password
FTP_SERVER            # FTP server (obvykle vaše doména)
FTP_PATH              # FTP path (/public_html)
HOSTINGER_URL         # URL production (https://yourdomain.com)
```

### Firebase (zachováváme)
```bash
FIREBASE_TOKEN        # Token pro Firestore rules a Storage
```

## FTP Setup

### 1. Vytvoření FTP účtu
1. V Hostinger panelu jděte do **Files > FTP Accounts**
2. Klikněte na **Create FTP Account**
3. Vyplňte:
   - **Username**: např. `deploy`
   - **Password**: silné heslo
   - **Directory**: `/public_html`
4. Klikněte **Create**

### 2. Test FTP připojení
```bash
# Test pomocí lftp (pokud máte nainstalované)
lftp -c "set ftp:ssl-allow no; open -u username,password yourdomain.com; ls; quit"

# Nebo pomocí FileZilla/WinSCP
# Host: yourdomain.com
# Username: deploy
# Password: your_password
# Port: 21
```

### 3. Bezpečnost
- Použijte silné heslo
- Omezte FTP účet pouze na `/public_html`
- Zvažte použití SFTP (pokud je dostupné)

## Deployment Process

### 1. Build
Pipeline automaticky builduje aplikaci do `dist/` složky

### 2. Deploy
Pipeline používá `lftp` pro synchronizaci souborů:
```bash
lftp -c "set ftp:ssl-allow no; open -u $FTP_USERNAME,$FTP_PASSWORD $FTP_SERVER; mirror -Rev ./dist/ $FTP_PATH --ignore-time --parallel=10; quit"
```

### 3. Firebase Rules
Samostatně se nasazují Firestore rules a Storage rules

## Konfigurace domén

### 1. DNS Records
V Hostinger panelu nastavte DNS záznamy:
```
Type: A
Name: @
Value: IP adresa serveru
```

### 2. SSL Certifikáty
Hostinger automaticky poskytuje Let's Encrypt SSL certifikáty

## Workflow

### Jednoduchý deployment:
1. **Push do `main` branch** → automaticky se spustí test + build
2. **Manuální deployment** → kliknete na "deploy_prod" v GitLab CI
3. **Aplikace se nasadí** → na vaši doménu

### Firebase rules:
1. **Manuální deployment** → kliknete na "deploy_firebase_rules"
2. **Rules se nasadí** → do Firebase projektu

## Troubleshooting

### Časté problémy

1. **FTP connection failed**
   - Zkontrolujte FTP credentials
   - Ověřte FTP server adresu
   - Zkontrolujte firewall nastavení

2. **Permission denied**
   - Ověřte FTP path permissions
   - Zkontrolujte FTP účet oprávnění

3. **Upload failed**
   - Ověřte disk space na serveru
   - Zkontrolujte FTP účet limity

### Debug Commands

```bash
# Test FTP připojení
lftp -c "set ftp:ssl-allow no; open -u username,password yourdomain.com; ls; quit"

# Test upload
lftp -c "set ftp:ssl-allow no; open -u username,password yourdomain.com; put test.txt; quit"
```

## Monitoring

### 1. GitLab CI/CD
- Pipeline status
- Deployment history
- Environment status

### 2. Hostinger Panel
- Disk usage
- Bandwidth
- FTP access logs

### 3. Aplikace
- Sentry error tracking
- Firebase console
- Performance monitoring

## Bezpečnost

- FTP credentials jsou maskované v GitLab
- Všechny deploymenty jsou manuální
- Firebase rules se nasazují samostatně
- SSL certifikáty jsou automatické

## Optimalizace

### 1. Caching
- Statické soubory: 1 rok cache
- HTML: No cache pro čerstvý obsah
- Service Worker pro offline support

### 2. Compression
- Gzip compression
- Brotli compression (pokud podporováno)

### 3. CDN
- Hostinger poskytuje CDN
- Firebase CDN pro obrázky a soubory

## Support

Pro problémy s deploymentem:

1. Zkontrolujte GitLab CI/CD pipeline logy
2. Ověřte FTP credentials
3. Zkontrolujte Hostinger panel
4. Kontaktujte Hostinger support
5. Kontaktujte DevOps tým 