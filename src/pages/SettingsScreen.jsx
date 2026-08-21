import React, {useState} from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Switch,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  ActivityIndicator,
} from 'react-native';
import {useAuth} from '../context/AuthContext';
import {useApp} from '../context/AppContext';
import {useTheme} from '../context/ThemeContext';
import {useLanguage} from '../context/LanguageContext';

export default function SettingsScreen() {
  const {user, logout, deleteAccount} = useAuth();
  const {addToast} = useApp();
  const {themeMode, applyTheme, colors} = useTheme();
  const {language, setLanguage, t} = useLanguage();

  const [notifications, setNotifications] = useState({
    voiceAssistant: false,
  });

  const [privacy, setPrivacy] = useState({
    saveHistory: true,
  });

  // Modal State for Account Deletion Password Prompt
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [deleting, setDeleting] = useState(false);

  const handleSave = () => {
    addToast(t('settings_saved_success', 'Settings saved successfully'), 'success');
  };

  const openDeleteModal = () => {
    setConfirmPassword('');
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!confirmPassword.trim()) {
      Alert.alert(t('error', 'Error'), t('password_required', 'Please enter your password to confirm account deletion.'));
      return;
    }

    setDeleting(true);
    try {
      await deleteAccount(confirmPassword.trim());
      setShowDeleteModal(false);
      addToast(t('account_deleted_success', 'Account deleted successfully'), 'success');
      // AuthContext clears user state -> AppNavigator automatically routes to Sign In page
    } catch (err) {
      Alert.alert(
        t('deletion_failed', 'Account Deletion Failed'),
        err?.message || t('incorrect_password', 'Incorrect password. Account deletion canceled.')
      );
    } finally {
      setDeleting(false);
    }
  };

  const s = makeStyles(colors);

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      {/* Account Info */}
      <View style={s.sectionCard}>
        <Text style={s.sectionTitle}>{t('settings_account_details', 'Account Details')}</Text>
        <View style={s.infoRow}>
          <Text style={s.infoLabel}>{t('settings_name', 'Name')}</Text>
          <Text style={s.infoValue}>{user?.fullName}</Text>
        </View>
        <View style={s.infoRow}>
          <Text style={s.infoLabel}>{t('settings_email', 'Email')}</Text>
          <Text style={s.infoValue}>{user?.email}</Text>
        </View>
      </View>

      {/* Notifications */}
      <View style={s.sectionCard}>
        <Text style={s.sectionTitle}>{t('settings_notifications', 'Notifications')}</Text>
        <View style={s.toggleRow}>
          <Text style={s.toggleLabel}>{t('settings_voice_audio', 'Voice Assistant Audio')}</Text>
          <Switch
            value={notifications.voiceAssistant}
            onValueChange={(v) => setNotifications((p) => ({...p, voiceAssistant: v}))}
            trackColor={{true: colors.primary, false: colors.placeholder}}
          />
        </View>
      </View>

      {/* Privacy */}
      <View style={s.sectionCard}>
        <Text style={s.sectionTitle}>{t('settings_privacy', 'Privacy')}</Text>
        <View style={s.toggleRow}>
          <Text style={s.toggleLabel}>{t('settings_save_history', 'Save Scan History')}</Text>
          <Switch
            value={privacy.saveHistory}
            onValueChange={(v) => setPrivacy((p) => ({...p, saveHistory: v}))}
            trackColor={{true: colors.primary, false: colors.placeholder}}
          />
        </View>
      </View>

      {/* Preferences */}
      <View style={s.sectionCard}>
        <Text style={s.sectionTitle}>{t('settings_preferences', 'Preferences')}</Text>

        <Text style={s.subLabel}>{t('settings_app_language', 'App Language')}</Text>
        <View style={s.row}>
          {['English', 'Hindi', 'Marathi'].map((langOption) => (
            <TouchableOpacity
              key={langOption}
              style={[s.chip, language === langOption && s.chipActive]}
              onPress={() => setLanguage(langOption)}>
              <Text style={[s.chipText, language === langOption && s.chipTextActive]}>
                {langOption === 'English' ? 'English' : langOption === 'Hindi' ? 'हिन्दी (Hindi)' : 'मराठी (Marathi)'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[s.subLabel, {marginTop: 14}]}>{t('settings_theme_mode', 'Theme Mode')}</Text>
        <View style={s.row}>
          {['Light', 'Dark', 'System'].map((mode) => (
            <TouchableOpacity
              key={mode}
              style={[s.chip, themeMode === mode && s.chipActive]}
              onPress={() => applyTheme(mode)}>
              <Text style={[s.chipText, themeMode === mode && s.chipTextActive]}>
                {mode}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Action Buttons */}
      <View style={s.btnCard}>
        <TouchableOpacity style={s.saveBtn} onPress={handleSave}>
          <Text style={s.saveBtnText}>{t('settings_save_prefs', 'Save Preferences')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.logoutBtn} onPress={logout}>
          <Text style={s.logoutBtnText}>{t('settings_logout', 'Log Out')}</Text>
        </TouchableOpacity>
      </View>

      {/* Danger Zone */}
      <View style={[s.sectionCard, {borderColor: colors.danger, borderWidth: 1}]}>
        <Text style={[s.sectionTitle, {color: colors.danger}]}>{t('settings_danger_zone', 'Danger Zone')}</Text>
        <Text style={s.dangerDesc}>
          {t('settings_danger_desc', 'Permanently delete your profile and clear all of your search records.')}
        </Text>
        <TouchableOpacity style={s.deleteBtn} onPress={openDeleteModal}>
          <Text style={s.deleteBtnText}>{t('settings_delete_account', 'Delete Account')}</Text>
        </TouchableOpacity>
      </View>

      {/* Account Deletion Password Verification Modal */}
      <Modal
        visible={showDeleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => !deleting && setShowDeleteModal(false)}>
        <View style={s.modalOverlay}>
          <View style={s.modalContainer}>
            <Text style={s.modalTitle}>⚠️ {t('settings_delete_account', 'Delete Account')}</Text>
            <Text style={s.modalSubTitle}>
              {t('delete_password_prompt', 'Please enter your password to confirm permanent account deletion from the database.')}
            </Text>

            <TextInput
              style={s.passwordInput}
              placeholder={t('enter_password', 'Enter your password')}
              placeholderTextColor={colors.placeholder}
              secureTextEntry
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              editable={!deleting}
              autoFocus
            />

            <View style={s.modalBtnRow}>
              <TouchableOpacity
                style={s.modalCancelBtn}
                onPress={() => setShowDeleteModal(false)}
                disabled={deleting}>
                <Text style={s.modalCancelText}>{t('btn_cancel', 'Cancel')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={s.modalDeleteBtn}
                onPress={handleConfirmDelete}
                disabled={deleting}>
                {deleting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={s.modalDeleteText}>{t('btn_delete', 'Delete Account')}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  container:      {flex: 1, backgroundColor: colors.background},
  content:        {padding: 16, paddingBottom: 36},
  sectionCard:    {backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 16},
  sectionTitle:   {fontSize: 14, fontWeight: 'bold', color: colors.text, marginBottom: 14},
  infoRow:        {flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.surfaceSecondary},
  infoLabel:      {fontSize: 13, color: colors.textMuted},
  infoValue:      {fontSize: 13, fontWeight: '600', color: colors.text},
  toggleRow:      {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.surfaceSecondary},
  toggleLabel:    {fontSize: 13, color: colors.textSecondary},
  subLabel:       {fontSize: 11, fontWeight: 'bold', color: colors.textMuted, marginBottom: 8},
  row:            {flexDirection: 'row', flexWrap: 'wrap', gap: 6},
  chip:           {backgroundColor: colors.surfaceSecondary, borderRadius: 20, paddingVertical: 6, paddingHorizontal: 14, marginBottom: 6},
  chipActive:     {backgroundColor: colors.primary},
  chipText:       {fontSize: 12, color: colors.textMuted, fontWeight: '600'},
  chipTextActive: {color: '#FFFFFF'},
  btnCard:        {marginBottom: 24},
  saveBtn:        {backgroundColor: colors.primary, borderRadius: 10, paddingVertical: 12, alignItems: 'center', marginBottom: 10},
  saveBtnText:    {color: '#FFFFFF', fontWeight: 'bold', fontSize: 14},
  logoutBtn:      {borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 10, paddingVertical: 12, alignItems: 'center'},
  logoutBtnText:  {color: colors.danger, fontWeight: 'bold', fontSize: 14},
  dangerDesc:     {fontSize: 12, color: colors.textMuted, lineHeight: 18, marginBottom: 12},
  deleteBtn:      {backgroundColor: colors.dangerLight, borderRadius: 10, paddingVertical: 10, alignItems: 'center'},
  deleteBtnText:  {color: colors.danger, fontWeight: 'bold', fontSize: 13},

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContainer: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.danger,
    marginBottom: 8,
  },
  modalSubTitle: {
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 18,
    marginBottom: 16,
  },
  passwordInput: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.text,
    marginBottom: 20,
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: colors.surfaceSecondary,
  },
  modalCancelText: {
    color: colors.textMuted,
    fontWeight: '600',
    fontSize: 13,
  },
  modalDeleteBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: colors.danger,
    minWidth: 120,
    alignItems: 'center',
  },
  modalDeleteText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },
});
