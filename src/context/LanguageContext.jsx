import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { translations } from '../i18n/translations';

const LANGUAGE_STORAGE_KEY = '@mediplant_app_language';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState('English');
  const [loading, setLoading] = useState(true);

  // Load persisted language preference on mount
  useEffect(() => {
    async function loadSavedLanguage() {
      try {
        const savedLang = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (savedLang && translations[savedLang]) {
          setLanguageState(savedLang);
        }
      } catch (err) {
        console.warn('Failed to load language setting from AsyncStorage', err);
      } finally {
        setLoading(false);
      }
    }
    loadSavedLanguage();
  }, []);

  // Update language state and persist to AsyncStorage
  const setLanguage = useCallback(async (newLang) => {
    if (!translations[newLang]) return;
    setLanguageState(newLang);
    try {
      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, newLang);
    } catch (err) {
      console.warn('Failed to save language setting to AsyncStorage', err);
    }
  }, []);

  // Translation helper t(key, fallback)
  const t = useCallback(
    (key, fallback) => {
      const langDict = translations[language] || translations.English;
      if (langDict && langDict[key] !== undefined) {
        return langDict[key];
      }
      // Fallback to English if key missing in current language
      if (translations.English && translations.English[key] !== undefined) {
        return translations.English[key];
      }
      return fallback !== undefined ? fallback : key;
    },
    [language]
  );

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      t,
      loading,
    }),
    [language, setLanguage, t, loading]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}

export default LanguageContext;
