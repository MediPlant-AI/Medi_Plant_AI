import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

// Import screens
import LoginScreen from '../pages/LoginScreen';
import RegisterScreen from '../pages/RegisterScreen';
import DashboardScreen from '../pages/DashboardScreen';
import IdentifyPlantScreen from '../pages/IdentifyPlantScreen';
import SearchHistoryScreen from '../pages/SearchHistoryScreen';
import VoiceAssistantScreen from '../pages/VoiceAssistantScreen';
import SavedPlantsScreen from '../pages/SavedPlantsScreen';
import ProfileScreen from '../pages/ProfileScreen';
import SettingsScreen from '../pages/SettingsScreen';
import PlantDetailsScreen from '../pages/PlantDetailsScreen';

const Stack = createStackNavigator();
const Drawer = createDrawerNavigator();

// Utility function to wrap screens with details stack so details can be opened from any view
function createScreenStack(InitialComponent, name) {
  return function StackWrapper() {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name={`${name}Main`} component={InitialComponent} />
        <Stack.Screen name="PlantDetails" component={PlantDetailsScreen} />
      </Stack.Navigator>
    );
  };
}

const DashboardStack = createScreenStack(DashboardScreen, 'Dashboard');
const IdentifyStack = createScreenStack(IdentifyPlantScreen, 'Identify');
const HistoryStack = createScreenStack(SearchHistoryScreen, 'History');
const SavedPlantsStack = createScreenStack(SavedPlantsScreen, 'SavedPlants');

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
}

function MainDrawer() {
  const { colors } = useTheme();
  const { t } = useLanguage();
  return (
    <Drawer.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        drawerStyle: { backgroundColor: colors.surface, width: 240 },
        drawerActiveTintColor: '#FFFFFF',
        drawerActiveBackgroundColor: colors.primary,
        drawerInactiveTintColor: colors.textMuted,
      }}>
      <Drawer.Screen
        name="Dashboard"
        component={DashboardStack}
        options={{ drawerLabel: t('nav_dashboard', 'Dashboard'), title: t('nav_dashboard', 'Dashboard') }}
      />
      <Drawer.Screen
        name="Identify Plant"
        component={IdentifyStack}
        options={{ drawerLabel: t('nav_identify', 'Identify Plant'), title: t('nav_identify', 'Identify Plant') }}
      />
      <Drawer.Screen
        name="Search History"
        component={HistoryStack}
        options={{ drawerLabel: t('nav_history', 'Search History'), title: t('nav_history', 'Search History') }}
      />
      <Drawer.Screen
        name="Voice Assistant"
        component={VoiceAssistantScreen}
        options={{ drawerLabel: t('nav_voice', 'Voice Assistant'), title: t('nav_voice', 'Voice Assistant') }}
      />
      <Drawer.Screen
        name="Saved Plants"
        component={SavedPlantsStack}
        options={{ drawerLabel: t('nav_saved', 'Saved Plants'), title: t('nav_saved', 'Saved Plants') }}
      />
      <Drawer.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ drawerLabel: t('nav_profile', 'Profile'), title: t('nav_profile', 'Profile') }}
      />
      <Drawer.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ drawerLabel: t('nav_settings', 'Settings'), title: t('nav_settings', 'Settings') }}
      />
    </Drawer.Navigator>
  );
}

export default function AppNavigator() {
  const { isAuthenticated, initializing } = useAuth();

  // Only blank the screen during the ONE-TIME cold-start session check.
  // Do NOT key this off `loading` — that flag also flips true/false during
  // every login()/logout() call, and returning null here would unmount
  // and remount the whole Auth stack around every attempt, wiping out
  // LoginScreen's local state (like an error message) right as it's set.
  if (initializing) {
    return null;
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!isAuthenticated ? (
        <Stack.Screen name="Auth" component={AuthStack} />
      ) : (
        <Stack.Screen name="App" component={MainDrawer} />
      )}
    </Stack.Navigator>
  );
}
