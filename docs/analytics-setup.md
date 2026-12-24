# Google Analytics 4 Setup Guide

Tento dokument popisuje nastavení Google Analytics 4 pro Backpacker Portal s GDPR compliance.

## 🚀 Rychlý Start

### 1. Vytvoření GA4 Property

1. Přejděte na https://analytics.google.com
2. Klikněte "Start measuring" → "Create a new property"
3. Zadejte název: "Backpacker Portal"
4. Vyberte časové pásmo a měnu
5. Klikněte "Next" → dokončete setup

### 2. Získání Measurement ID

1. V GA4 dashboardu klikněte na "Admin" (ozubené kolečko)
2. V sekci "Property" klikněte na "Data Streams"
3. Klikněte na váš web stream
4. Zkopírujte "Measurement ID" (začíná na G-XXXXXXXXXX)

### 3. Nastavení v aplikaci

Přidejte do nastavení projektu ve Vercelu (lokálně `.env.local`):
```bash
VITE_GA_TRACKING_ID=G-XXXXXXXXXX
```

## 📊 Implementované Tracking Events

### Automatické Tracking
- ✅ **Page Views** - všechny změny stránek
- ✅ **Core Web Vitals** - LCP, FID, CLS
- ✅ **User Engagement** - session duration, bounce rate
- ✅ **Performance Metrics** - load times, errors

### Business-specific Events
- ✅ **Authentication** - login/register s metodou (email, google)
- ✅ **Job Search** - vyhledávací dotazy na jobs
- ✅ **File Uploads** - typ souboru, úspěch/neúspěch
- ✅ **Error Tracking** - JavaScript chyby, API failures

## 🔒 GDPR Compliance

### Consent Management
- Analytics se aktivují pouze s explicitním souhlasem uživatele
- Consent se ukládá do privacy settings (pro registrované uživatele)
- LokalStorage consent pro anonymní uživatele
- Možnost odvolat consent kdykoliv

### Data Collection
- **NEsbírají se:** IP adresy, osobní údaje bez consent
- **Sbírají se:** Anonymizované události, performance metriky
- **Retention:** Podle GA4 default policies (26 měsíců)

## 🎯 Custom Events API

### Použití v komponentách:

```typescript
import { useAnalytics } from '@hooks/use-analytics';

const MyComponent = () => {
  const { trackEvent, trackJobEvent, trackSearch } = useAnalytics();

  const handleJobApplication = (jobId: string) => {
    trackJobEvent('apply', jobId, { source: 'job_detail_page' });
  };

  const handleSearch = (query: string) => {
    trackSearch(query, 'jobs');
  };

  return (
    // ... component JSX
  );
};
```

### Dostupné metody:
- `trackEvent(name, params)` - Obecný event
- `trackJobEvent(action, jobId, params)` - Job-specific akce
- `trackVehicleEvent(action, vehicleId, params)` - Vehicle-specific akce
- `trackAuthEvent(action, method)` - Authentication events
- `trackSearch(query, category, resultsCount)` - Search events
- `trackFileUpload(fileType, success, fileSize)` - Upload tracking
- `trackError(error, fatal)` - Error reporting
- `trackFeedbackEvent(type, rating)` - Feedback tracking

## 📈 Dashboard Setup

### Doporučené Reports v GA4

1. **Real-time Overview**
   - Aktivní uživatelé
   - Page views
   - Top pages

2. **User Acquisition**
   - Traffic sources
   - User demographics
   - Device categories

3. **Engagement**
   - Session duration
   - Pages per session
   - Bounce rate

4. **Custom Events**
   - Job applications
   - Vehicle views
   - Search queries
   - File uploads

### Performance Monitoring
- **Core Web Vitals** v "Tech" sekci
- **Custom events** pro business metrics
- **Error tracking** v "Debug" sekci

## 🔧 Troubleshooting

### Analytics se neaktivují
1. Zkontrolujte `VITE_GA_TRACKING_ID` v environment variables
2. Ověřte, že uživatel dal consent v privacy settings
3. Zkontrolujte konzoli pro chyby

### Events se nezobrazují v GA4
1. Počkejte 24-48 hodin (GA4 real-time data)
2. Zkontrolujte event names v GA4 DebugView
3. Ověřte consent status

### Performance data chybí
1. Zkontrolujte že `usePerformanceMonitoring` hook je aktivní
2. Ověřte GDPR consent pro analytics
3. Zkontrolujte konzoli pro Web Vitals errors

## 📊 Advanced Configuration

### Custom Dimensions
Pro budoucí rozšíření můžete přidat custom dimensions:
- User role (backpacker, employer, admin)
- Membership status
- Geographic preferences

### E-commerce Tracking
Pro monetizaci můžete přidat:
- Job application conversions
- Vehicle sale tracking
- Premium feature usage

### A/B Testing
GA4 podporuje experimenty pro testování features.

## 🎯 Success Metrics

Monitorujte tyto KPIs:
- **User Engagement**: Session duration > 2 min
- **Conversion**: Job applications per session
- **Performance**: Core Web Vitals < thresholds
- **Retention**: Return visitor rate

---

## 📞 Support

Při problémech s GA4 setup:
- GA4 Documentation: https://support.google.com/analytics
- Privacy Compliance: Zkontrolujte s právníkem
- Technical Issues: Zkontrolujte Sentry logs

---

*Poslední aktualizace: 2025-01-30*
