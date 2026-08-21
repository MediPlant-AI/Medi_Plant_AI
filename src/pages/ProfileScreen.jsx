import React, {useState} from 'react';
import {useTheme} from '../context/ThemeContext';
import {useLanguage} from '../context/LanguageContext';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import {useAuth} from '../context/AuthContext';
import {useApp} from '../context/AppContext';

// Returns up to 2 initials from a full name
function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(' ').filter(Boolean);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function ProfileScreen() {
  const {colors} = useTheme();
  const {t} = useLanguage();
  const styles = makeStyles(colors);
  const {user, updateProfile, logout} = useAuth();
  const {addToast, savedPlants, history} = useApp();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    location: user?.location || '',
    bio: user?.bio || '',
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateProfile(form);
      addToast('Profile updated successfully', 'success');
      setEditing(false);
    } catch (err) {
      addToast('Could not update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header Info */}
      <View style={styles.profileCard}>
        <View style={styles.row}>
          {/* Logout button */}
          <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <Text style={styles.logoutBtnText}>Logout</Text>
          </TouchableOpacity>
          {/* Avatar replaced with initials badge */}
          <View style={styles.avatarBadge}>
            <Text style={styles.avatarInitials}>{getInitials(user?.fullName)}</Text>
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.fullName}>{user?.fullName}</Text>
            <Text style={styles.infoRow}>📧 {user?.email}</Text>
            {user?.phone ? (
              <Text style={styles.infoRow}>📞 {user?.phone}</Text>
            ) : (
              <Text style={[styles.infoRow, styles.emptyHint]}>📞 No phone added</Text>
            )}
            {user?.location ? (
              <Text style={styles.infoRow}>📍 {user?.location}</Text>
            ) : (
              <Text style={[styles.infoRow, styles.emptyHint]}>📍 No location added</Text>
            )}
          </View>
        </View>
        <Text style={styles.bioText}>{user?.bio || 'No bio written yet.'}</Text>

        {!editing && (
          <TouchableOpacity style={styles.editBtn} onPress={() => setEditing(true)}>
            <Text style={styles.editBtnText}>{t('profile_edit', 'Edit Profile')}</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statVal}>{history.length}</Text>
          <Text style={styles.statLabel}>{t('dash_stat_scans', 'Scans')}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statVal}>{savedPlants.length}</Text>
          <Text style={styles.statLabel}>{t('dash_stat_saved', 'Saved')}</Text>
        </View>
      </View>

      {/* Editing Form */}
      {editing && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>{t('profile_edit', 'Edit Profile')}</Text>

          <Text style={styles.inputLabel}>{t('profile_full_name', 'Full Name')}</Text>
          <TextInput
            style={styles.input}
            value={form.fullName}
            onChangeText={(v) => setForm((p) => ({...p, fullName: v}))}
            placeholder="Your full name"
            placeholderTextColor={colors.placeholder}
          />

          <Text style={styles.inputLabel}>{t('profile_email', 'Email')}</Text>
          <TextInput
            style={[styles.input, styles.inputDisabled]}
            value={form.email}
            editable={false}
            keyboardType="email-address"
          />

          <Text style={styles.inputLabel}>{t('profile_phone', 'Phone Number')}</Text>
          <TextInput
            style={styles.input}
            value={form.phone}
            onChangeText={(v) => setForm((p) => ({...p, phone: v}))}
            placeholder="e.g. +91 98765 43210"
            placeholderTextColor={colors.placeholder}
            keyboardType="phone-pad"
          />

          <Text style={styles.inputLabel}>{t('profile_location', 'Location')}</Text>
          <TextInput
            style={styles.input}
            value={form.location}
            onChangeText={(v) => setForm((p) => ({...p, location: v}))}
            placeholder="e.g. Pune, Maharashtra"
            placeholderTextColor={colors.placeholder}
            autoCapitalize="words"
          />

          <Text style={styles.inputLabel}>{t('profile_bio', 'Bio')}</Text>
          <TextInput
            style={[styles.input, {height: 80, textAlignVertical: 'top'}]}
            value={form.bio}
            onChangeText={(v) => setForm((p) => ({...p, bio: v}))}
            multiline
            numberOfLines={3}
            placeholder="Tell us about yourself..."
            placeholderTextColor={colors.placeholder}
          />

          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditing(false)}>
              <Text style={styles.cancelBtnText}>{t('btn_cancel', 'Cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
              <Text style={styles.saveBtnText}>{saving ? t('loading', 'Saving...') : t('btn_save', 'Save')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoutBtn: {
    position: 'absolute',
    top: 0,
    right: 0,
    padding: 8,
  },
  logoutBtnText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: 'bold',
  },
  avatarBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    // No change to avatar badge
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitials: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  headerInfo: {
    flex: 1,
    marginLeft: 16,
    // Ensure space for logout button
  },
  fullName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  infoRow: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 2,
  },
  emptyHint: {
    fontStyle: 'italic',
    color: colors.placeholder,
  },
  bioText: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
    marginTop: 12,
    // Bio text styling unchanged
    marginBottom: 16,
  },
  editBtn: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  editBtnText: {
    color: colors.primary,
    fontWeight: 'bold',
    fontSize: 14,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statBox: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 16,
    alignItems: 'center',
  },
  statVal: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
  },
  statLabel: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 4,
  },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 16,
  },
  formTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    color: colors.text,
    marginBottom: 12,
  },
  inputDisabled: {
    color: colors.placeholder,
    backgroundColor: colors.surfaceSecondary,
  },
  btnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    marginRight: 10,
  },
  cancelBtnText: {
    color: colors.textMuted,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
