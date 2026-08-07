import React, {useState} from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
} from 'react-native';
import {useAuth} from '../context/AuthContext';
import {useApp} from '../context/AppContext';

export default function SettingsScreen() {
  const {user, logout} = useAuth();
  const {addToast} = useApp();

  const [notifications, setNotifications] = useState({
    email: true,
    scanAlerts: true,
    voiceAssistant: false,
  });

  const [privacy, setPrivacy] = useState({
    saveHistory: true,
    cloudSync: true,
  });

  const [lang, setLang] = useState('English');
  const [theme, setTheme] = useState('Light');

  const handleSave = () => {
    addToast('Settings saved successfully', 'success');
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to permanently delete your account? This action cannot be undone.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => addToast('Account deletion requested', 'info'),
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Account Info */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Account Details</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Name</Text>
          <Text style={styles.infoValue}>{user?.fullName}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Email</Text>
          <Text style={styles.infoValue}>{user?.email}</Text>
        </View>
      </View>

      {/* Notifications Switch Section */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Notifications</Text>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Email Notifications</Text>
          <Switch
            value={notifications.email}
            onValueChange={(v) => setNotifications((p) => ({...p, email: v}))}
            trackColor={{true: '#1FA35F', false: '#AEB9C9'}}
          />
        </View>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Scan Alerts</Text>
          <Switch
            value={notifications.scanAlerts}
            onValueChange={(v) => setNotifications((p) => ({...p, scanAlerts: v}))}
            trackColor={{true: '#1FA35F', false: '#AEB9C9'}}
          />
        </View>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Voice Assistant Audio</Text>
          <Switch
            value={notifications.voiceAssistant}
            onValueChange={(v) => setNotifications((p) => ({...p, voiceAssistant: v}))}
            trackColor={{true: '#1FA35F', false: '#AEB9C9'}}
          />
        </View>
      </View>

      {/* Privacy Settings */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Privacy</Text>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Save Scan History</Text>
          <Switch
            value={privacy.saveHistory}
            onValueChange={(v) => setPrivacy((p) => ({...p, saveHistory: v}))}
            trackColor={{true: '#1FA35F', false: '#AEB9C9'}}
          />
        </View>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Cloud Backup Sync</Text>
          <Switch
            value={privacy.cloudSync}
            onValueChange={(v) => setPrivacy((p) => ({...p, cloudSync: v}))}
            trackColor={{true: '#1FA35F', false: '#AEB9C9'}}
          />
        </View>
      </View>

      {/* Preferences (Theme & Language) */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Preferences</Text>
        
        <Text style={styles.subLabel}>App Language</Text>
        <View style={styles.row}>
          {['English', 'Hindi', 'Marathi'].map((language) => (
            <TouchableOpacity
              key={language}
              style={[styles.chip, lang === language && styles.chipActive]}
              onPress={() => setLang(language)}>
              <Text style={[styles.chipText, lang === language && styles.chipTextActive]}>
                {language}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.subLabel, {marginTop: 14}]}>Theme Mode</Text>
        <View style={styles.row}>
          {['Light', 'Dark', 'System'].map((mode) => (
            <TouchableOpacity
              key={mode}
              style={[styles.chip, theme === mode && styles.chipActive]}
              onPress={() => setTheme(mode)}>
              <Text style={[styles.chipText, theme === mode && styles.chipTextActive]}>
                {mode}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.btnCard}>
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveBtnText}>Save Preferences</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutBtnText}>Log Out</Text>
        </TouchableOpacity>
      </View>

      {/* Danger Zone */}
      <View style={[styles.sectionCard, {borderColor: '#EB5757', borderWidth: 1}]}>
        <Text style={[styles.sectionTitle, {color: '#EB5757'}]}>Danger Zone</Text>
        <Text style={styles.dangerDesc}>
          Permanently delete your profile and clear all of your search records.
        </Text>
        <TouchableOpacity style={styles.deleteBtn} onPress={handleDeleteAccount}>
          <Text style={styles.deleteBtnText}>Delete Account</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7F6',
  },
  content: {
    padding: 16,
    paddingBottom: 36,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E6EAE8',
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2E3B52',
    marginBottom: 14,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: '#F5F7F6',
  },
  infoLabel: {
    fontSize: 13,
    color: '#7C8AA0',
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2E3B52',
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderColor: '#F5F7F6',
  },
  toggleLabel: {
    fontSize: 13,
    color: '#4E5D75',
  },
  subLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#7C8AA0',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
  },
  chip: {
    backgroundColor: '#F5F7F6',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 14,
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: '#1FA35F',
  },
  chipText: {
    fontSize: 12,
    color: '#7C8AA0',
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  btnCard: {
    marginBottom: 24,
  },
  saveBtn: {
    backgroundColor: '#1FA35F',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  logoutBtn: {
    borderWidth: 1,
    borderColor: '#E6EAE8',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  logoutBtnText: {
    color: '#EB5757',
    fontWeight: 'bold',
    fontSize: 14,
  },
  dangerDesc: {
    fontSize: 12,
    color: '#7C8AA0',
    lineHeight: 18,
    marginBottom: 12,
  },
  deleteBtn: {
    backgroundColor: '#FFF2F2',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  deleteBtnText: {
    color: '#EB5757',
    fontWeight: 'bold',
    fontSize: 13,
  },
});
