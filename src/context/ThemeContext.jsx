// ThemeContext.jsx
// Provides app-wide theming (Light / Dark / System).
// - "System" follows the device's own Dark Mode setting automatically.
// - User's choice is persisted in AsyncStorage so it survives app restarts.
// - Every screen reads colours from useTheme().colors instead of hardcoding.

import React, {
    createContext,
    useContext,
    useState,
    useEffect,
    useMemo,
} from 'react';
import { Appearance, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'user_theme_preference';

// ── Colour Palettes ──────────────────────────────────────────────────────────
export const LIGHT_COLORS = {
    background: '#F5F7F6',
    surface: '#FFFFFF',
    surfaceSecondary: '#F0F4F2',
    border: '#E6EAE8',
    primary: '#1FA35F',
    primaryLight: '#E9F8EF',
    text: '#2E3B52',
    textSecondary: '#4E5D75',
    textMuted: '#7C8AA0',
    placeholder: '#AEB9C9',
    danger: '#EB5757',
    dangerLight: '#FFF2F2',
    amber: '#F2C94C',
    inputBackground: '#F5F7F6',
    card: '#FFFFFF',
    shadow: 'rgba(0,0,0,0.06)',
};

export const DARK_COLORS = {
    background: '#0F1A15',
    surface: '#1A2820',
    surfaceSecondary: '#1E3028',
    border: '#2A3D32',
    primary: '#2EC86E',
    primaryLight: '#1A3025',
    text: '#E8F0EC',
    textSecondary: '#B8C9BF',
    textMuted: '#7C9A88',
    placeholder: '#4A6355',
    danger: '#FF6B6B',
    dangerLight: '#2A1515',
    amber: '#F2C94C',
    inputBackground: '#1A2820',
    card: '#1A2820',
    shadow: 'rgba(0,0,0,0.3)',
};

// ── Context ──────────────────────────────────────────────────────────────────
const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
    // 'Light' | 'Dark' | 'System'
    const [themeMode, setThemeMode] = useState('System');
    const systemScheme = useColorScheme(); // 'light' | 'dark' | null

    // Load saved preference on mount
    useEffect(() => {
        AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
            if (saved === 'Light' || saved === 'Dark' || saved === 'System') {
                setThemeMode(saved);
            }
        });
    }, []);

    // Persist whenever the user changes it
    const applyTheme = async (mode) => {
        setThemeMode(mode);
        await AsyncStorage.setItem(STORAGE_KEY, mode);
    };

    // Resolve the effective colour scheme:
    // 'System' defers to the device; otherwise use the explicit choice.
    const isDark =
        themeMode === 'Dark' ||
        (themeMode === 'System' && systemScheme === 'dark');

    const colors = isDark ? DARK_COLORS : LIGHT_COLORS;

    const value = useMemo(
        () => ({ themeMode, applyTheme, isDark, colors }),
        [themeMode, isDark, colors],
    );

    return (
        <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
    );
}

// ── Hook ─────────────────────────────────────────────────────────────────────
export function useTheme() {
    const ctx = useContext(ThemeContext);
    if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
    return ctx;
}
