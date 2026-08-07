import React, {useState} from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import {useAuth} from '../context/AuthContext';
import {useApp} from '../context/AppContext';

export default function ProfileScreen() {
  const {user, updateProfile} = useAuth();
  const {addToast, savedPlants} = useApp();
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

  const stats = user?.stats || {
    totalScans: 0,
    questionsAsked: 0,
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header Info */}
      <View style={styles.profileCard}>
        <View style={styles.row}>
          <Image source={{uri: user?.avatar}} style={styles.avatar} />
          <View style={styles.headerInfo}>
            <Text style={styles.fullName}>{user?.fullName}</Text>
            <Text style={styles.infoRow}>📧 {user?.email}</Text>
            <Text style={styles.infoRow}>📞 {user?.phone || 'No phone'}</Text>
            <Text style={styles.infoRow}>📍 {user?.location || 'No location'}</Text>
          </View>
        </View>
        <Text style={styles.bioText}>{user?.bio || 'No bio written yet.'}</Text>

        {!editing && (
          <TouchableOpacity style={styles.editBtn} onPress={() => setEditing(true)}>
            <Text style={styles.editBtnText}>Edit Profile</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statVal}>{stats.totalScans}</Text>
          <Text style={styles.statLabel}>Scans</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statVal}>{savedPlants.length}</Text>
          <Text style={styles.statLabel}>Saved</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statVal}>{stats.questionsAsked}</Text>
          <Text style={styles.statLabel}>Questions</Text>
        </View>
      </View>

      {/* Editing Form */}
      {editing && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Edit Profile Settings</Text>

          <Text style={styles.inputLabel}>Full Name</Text>
          <TextInput
            style={styles.input}
            value={form.fullName}
            onChangeText={(v) => setForm((p) => ({...p, fullName: v}))}
          />

          <Text style={styles.inputLabel}>Email</Text>
          <TextInput
            style={styles.input}
            value={form.email}
            onChangeText={(v) => setForm((p) => ({...p, email: v}))}
            keyboardType="email-address"
          />

          <Text style={styles.inputLabel}>Phone</Text>
          <TextInput
            style={styles.input}
            value={form.phone}
            onChangeText={(v) => setForm((p) => ({...p, phone: v}))}
            keyboardType="phone-pad"
          />

          <Text style={styles.inputLabel}>Location</Text>
          <TextInput
            style={styles.input}
            value={form.location}
            onChangeText={(v) => setForm((p) => ({...p, location: v}))}
          />

          <Text style={styles.inputLabel}>Bio</Text>
          <TextInput
            style={[styles.input, {height: 80, textAlignVertical: 'top'}]}
            value={form.bio}
            onChangeText={(v) => setForm((p) => ({...p, bio: v}))}
            multiline
            numberOfLines={3}
          />

          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditing(false)}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
              <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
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
    paddingBottom: 32,
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E6EAE8',
    padding: 16,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E6EAE8',
  },
  headerInfo: {
    flex: 1,
    marginLeft: 16,
  },
  fullName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E3B52',
    marginBottom: 4,
  },
  infoRow: {
    fontSize: 12,
    color: '#7C8AA0',
    marginBottom: 2,
  },
  bioText: {
    fontSize: 13,
    color: '#4E5D75',
    lineHeight: 18,
    marginTop: 12,
    marginBottom: 16,
  },
  editBtn: {
    borderWidth: 1,
    borderColor: '#1FA35F',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  editBtnText: {
    color: '#1FA35F',
    fontWeight: 'bold',
    fontSize: 14,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E6EAE8',
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 16,
    alignItems: 'center',
  },
  statVal: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E3B52',
  },
  statLabel: {
    fontSize: 11,
    color: '#7C8AA0',
    marginTop: 4,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E6EAE8',
    padding: 16,
    marginBottom: 16,
  },
  formTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2E3B52',
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#4E5D75',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#F5F7F6',
    borderWidth: 1,
    borderColor: '#E6EAE8',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#2E3B52',
    marginBottom: 12,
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
    color: '#7C8AA0',
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: '#1FA35F',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
