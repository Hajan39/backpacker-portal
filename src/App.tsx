import { useTranslation } from 'react-i18next';
import './App.css';

function App() {
  const { t, i18n } = useTranslation();

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>{t('title')}</h1>
        <div>
          <p>{t('description.part1')}</p>
          <p>{t('description.part2')}</p>
        </div>

        <div style={{ marginTop: '20px' }}>
          <button
            onClick={() => changeLanguage('en')}
            style={{ margin: '5px' }}
            type="button"
          >
            English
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
            Español
          </button>
        </div>

        <p style={{ marginTop: '20px', fontSize: '14px' }}>
          Current language: {i18n.language}
        </p>
      </header>
    </div>
  );
}

export default App;
