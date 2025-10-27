import { useTranslation } from 'react-i18next';
import { useServiceWorker } from './hooks/use-service-worker';
import { usePerformanceMonitoring } from './hooks/use-performance-monitoring';
import { PerformanceNotification } from './components/common/PerformanceNotification';
import { MobileBottomNav } from './components/layout/mobile-bottom-nav';
import './App.css';

function App() {
  const { t, i18n } = useTranslation();
  useServiceWorker();

  // Initialize performance monitoring
  usePerformanceMonitoring();

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>{t('brand.name')}</h1>
        <div>
          <p>Welcome to the Backpacker Portal</p>
          <p>Your gateway to jobs and adventures worldwide</p>
        </div>

        <div style={{ marginTop: '20px' }}>
          <button
            onClick={() => changeLanguage('en')}
            style={{ margin: '5px' }}
            type="button"
          >
            {t('languages.english', 'English')}
          </button>
          <button
            onClick={() => changeLanguage('cs')}
            style={{ margin: '5px' }}
            type="button"
          >
            {t('languages.czech', 'Čeština')}
          </button>
          <button
            onClick={() => changeLanguage('es')}
            style={{ margin: '5px' }}
            type="button"
          >
            {t('languages.spanish', 'Español')}
          </button>
        </div>

        <p style={{ marginTop: '20px', fontSize: '14px' }}>
          {t('languages.currentLanguage', 'Current language')}: {i18n.language}
        </p>
      </header>

      {/* Performance monitoring notifications */}
      <PerformanceNotification />

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />
    </div>
  );
}

export default App;
