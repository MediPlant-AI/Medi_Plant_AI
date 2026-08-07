import React from 'react';
import {createStackNavigator} from '@react-navigation/stack';
import {createDrawerNavigator} from '@react-navigation/drawer';
import {useAuth} from '../context/AuthContext';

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
      <Stack.Navigator screenOptions={{headerShown: false}}>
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
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
}

function MainDrawer() {
  return (
    <Drawer.Navigator
      screenOptions={{
        headerStyle: {backgroundColor: '#141B29'}, // matching web .bg-ink-800
        headerTintColor: '#FFFFFF',
        drawerStyle: {backgroundColor: '#141B29', width: 240},
        drawerActiveTintColor: '#FFFFFF',
        drawerActiveBackgroundColor: '#1FA35F', // matching web .bg-brand-600
        drawerInactiveTintColor: '#AEB9C9', // matching web .text-ink-200
      }}>
      <Drawer.Screen
        name="Dashboard"
        component={DashboardStack}
        options={{drawerLabel: 'Dashboard'}}
      />
      <Drawer.Screen
        name="Identify Plant"
        component={IdentifyStack}
        options={{drawerLabel: 'Identify Plant'}}
      />
      <Drawer.Screen
        name="Search History"
        component={HistoryStack}
        options={{drawerLabel: 'Search History'}}
      />
      <Drawer.Screen
        name="Voice Assistant"
        component={VoiceAssistantScreen}
        options={{drawerLabel: 'Voice Assistant'}}
      />
      <Drawer.Screen
        name="Saved Plants"
        component={SavedPlantsStack}
        options={{drawerLabel: 'Saved Plants'}}
      />
      <Drawer.Screen
        name="Profile"
        component={ProfileScreen}
        options={{drawerLabel: 'Profile'}}
      />
      <Drawer.Screen
        name="Settings"
        component={SettingsScreen}
        options={{drawerLabel: 'Settings'}}
      />
    </Drawer.Navigator>
  );
}

export default function AppNavigator() {
  const {isAuthenticated, loading} = useAuth();

  // If loading, we could render a native splash or activity indicator
  if (loading) {
    return null; 
  }

  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      {!isAuthenticated ? (
        <Stack.Screen name="Auth" component={AuthStack} />
      ) : (
        <Stack.Screen name="App" component={MainDrawer} />
      )}
    </Stack.Navigator>
  );
}
