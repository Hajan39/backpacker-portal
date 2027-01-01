# Monitoring Setup Guide

Tento dokument popisuje nastavení monitoring a alerting pro Backpacker Portal v produkci.

## 🚨 Error Monitoring (Sentry)

Sentry je už nakonfigurovaný v `src/settings/sentry.ts` a aktivuje se automaticky v produkci.

### Nastavení:
1. Vytvořte projekt na https://sentry.io
2. Získejte DSN z Settings > Projects > [project] > Client Keys
3. Přidejte do nastavení projektu ve Vercelu (lokálně `.env.local`): `VITE_SENTRY_DSN=your_dsn_here`

### Funkce:
- ✅ Error tracking s kontextem
- ✅ Číslo účtu a poslední kroky před chybou (bez výpisů konzole)
- Návštěvy ani výkon se neměří: zásady ochrany údajů uvádějí jen hledání chyb
- ✅ Error filtering (rozšíření prohlížeče, síťové chyby v offline režimu)

## 📊 Uptime Monitoring

### Health Check Endpoint
- URL: `https://www.backpackerportal.com/health`
- Metoda: GET
- Očekávaná odpověď: HTTP 200 a `{"ok":true,...}`; při nedostupné databázi HTTP 503 a `{"ok":false,...}`
- Frekvence kontroly: každých 5 minut

### Doporučené služby:
1. **UptimeRobot** (free tier)
   - Monitoring URL: https://www.backpackerportal.com/health
   - Alert interval: 5 minutes
   - Alert channels: Email + Slack/Discord

2. **Pingdom** (placený)
   - Full page monitoring
   - Response time tracking
   - Global monitoring points

3. **StatusPage.io** (pro customer-facing status page)
   - Public status page
   - Incident management
   - Email notifications pro subscribers

## 🔍 Performance Monitoring

### Core Web Vitals
- Souhrn z prohlížečů lidí ukazuje Search Console a `/admin/seo`. Sentry výkon neměří

### Custom Metrics
```typescript
// Příklad sledování custom metrik
import { SentryUtils } from '@/settings/sentry';

SentryUtils.captureMessage('Slow API response', {
  level: 'warning',
  extra: {
    endpoint: '/api/jobs',
    responseTime: 2500,
    userId: user.id
  }
});
```

## 📱 Real User Monitoring (RUM)

Aktivuje se automaticky přes Sentry s 10% vzorkováním transakcí.

### Sledované metriky:
- Page load times
- API response times
- JavaScript errors
- User interactions

## 🚨 Alert Configuration

### Doporučené alert pravidla:

#### Critical Alerts (immediate notification):
- Application down (health check fails)
- 5xx errors > 5% za 5 minut
- Database connection failures
- Authentication service down

#### Warning Alerts (daily digest):
- Response time > 3s pro 10% requests
- 4xx errors > 10% za hodinu
- Memory usage > 80%
- Disk space < 10% available

### Alert Channels:
1. **Email** - primární kontakt
2. **Slack/Discord** - team notifications
3. **SMS** - critical alerts (pouze pro on-call)

## 📈 Business Metrics

### Google Analytics 4 (volitelné)
Nastavení v nastavení projektu ve Vercelu (lokálně `.env.local`):
```
VITE_GA_TRACKING_ID=G-XXXXXXXXXX
```

### Custom Business Metrics:
- Job applications per day
- Vehicle listings created
- User registration rate
- Message sent count
- Page views per feature

## 🔧 Maintenance Monitoring

### Database Monitoring:
- Supabase dashboard pro query performance
- Alert na slow queries (>1s)
- Storage usage monitoring

### CDN Monitoring:
- Response times
- Cache hit rates
- Error rates per region

## 📋 Monitoring Checklist

### Před nasazením:
- [ ] Sentry DSN nastaven v environment variables
- [ ] Health check endpoint funguje
- [ ] Error filtering rules otestovány
- [ ] Alert thresholds nastaveny
- [ ] Monitoring team má přístup k dashboardům

### Po nasazení:
- [ ] První error v Sentry zachycen
- [ ] Uptime monitoring aktivní
- [ ] Alert notifications testovány

### Týdně:
- [ ] Kontrola error rates
- [ ] Review performance trends
- [ ] Update alert thresholds podle usage

### Měsíčně:
- [ ] Review error patterns
- [ ] Update Sentry ignore rules
- [ ] Optimize performance bottlenecks

## 🆘 Incident Response

### Postup při kritických alertech:
1. **Check health endpoint** - potvrď výpadek
2. **Check Sentry dashboard** - identifikuj error pattern
3. **Check server logs** - detailní debugging
4. **Check database connectivity** - Supabase status
5. **Rollback if necessary** - použij předchozí verzi
6. **Communicate with users** - status page update
7. **Post-mortem analysis** - identifikuj root cause

### Emergency Contacts:
- **DevOps Lead**: devops@backpackerportal.com
- **Security Lead**: security@backpackerportal.com
- **Product Lead**: product@backpackerportal.com

---

## 📊 Dashboard Links

Po nastavení budou k dispozici tyto dashboardy:

- **Sentry Dashboard**: https://sentry.io/organizations/[org]/projects/[project]/
- **UptimeRobot Dashboard**: https://uptimerobot.com/dashboard
- **Supabase Dashboard**: https://supabase.com/dashboard/project/[project]
- **Google Analytics**: https://analytics.google.com/

---

*Poslední aktualizace: 2025-01-30*
