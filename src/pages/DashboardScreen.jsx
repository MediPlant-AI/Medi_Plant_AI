import React from 'react';
import {useTheme} from '../context/ThemeContext';
import {useLanguage} from '../context/LanguageContext';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import {useAuth} from '../context/AuthContext';
import {useApp} from '../context/AppContext';


const {width} = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2;

export default function DashboardScreen({ navigation }) {
  const {colors} = useTheme();
  const {t} = useLanguage();
  const styles = makeStyles(colors);
  const {user} = useAuth();
  const {savedPlants, history} = useApp();
  const recentScans = history.slice(0, 4);

  const stats = user?.stats || {
    totalScans: 0,
    accuracy: 100,
    savedPlants: 0,
  };

  const QUICK_ACTIONS = [
    {
      title: t('dash_action_identify_title', 'Identify Plant'),
      desc: t('dash_action_identify_desc', 'Scan leaf & identify'),
      screen: 'Identify Plant',
      bg: colors.primaryLight,
      color: colors.primary,
    },
    {
      title: t('dash_action_history_title', 'Scan History'),
      desc: t('dash_action_history_desc', 'View previous results'),
      screen: 'Search History',
      bg: '#EBF3FE',
      color: '#2F80ED',
    },
    {
      title: t('dash_action_voice_title', 'Voice Assistant'),
      desc: t('dash_action_voice_desc', 'Ask about plants'),
      screen: 'Voice Assistant',
      bg: '#F5EEFC',
      color: '#9B51E0',
    },
    {
      title: t('dash_action_saved_title', 'Saved Collection'),
      desc: t('dash_action_saved_desc', 'View your collection'),
      screen: 'Saved Plants',
      bg: '#FEF8EA',
      color: colors.amber,
    },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Welcome Banner */}
      <View style={styles.banner}>
        <Text style={styles.bannerTitle}>{t('dash_welcome', 'Welcome back')}, {user?.fullName?.split(' ')[0] || 'User'}! 🌿</Text>
        <Text style={styles.bannerDesc}>{t('dash_banner_desc', 'Explore the healing power of nature with MediPlant AI.')}</Text>
      </View>

      {/* Stats Grid */}
      <Text style={styles.sectionHeader}>{t('dash_quick_actions', 'Quick Actions')}</Text>
      <View style={styles.grid}>
        <View style={styles.statCard}>
          <Text style={styles.statVal}>{history.length}</Text>
          <Text style={styles.statLabel}>{t('dash_stat_scans', 'Total Scans')}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statVal, {color: colors.primary}]}>{stats.accuracy}%</Text>
          <Text style={styles.statLabel}>{t('dash_stat_accuracy', 'Accuracy')}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statVal, {color: colors.amber}]}>{savedPlants.length}</Text>
          <Text style={styles.statLabel}>{t('dash_stat_saved', 'Saved Plants')}</Text>
        </View>
      </View>

      {/* Quick Actions */}
      <Text style={styles.sectionHeader}>{t('dash_quick_actions', 'Quick Actions')}</Text>
      <View style={styles.grid}>
        {QUICK_ACTIONS.map((action, i) => (
          <TouchableOpacity
            key={i}
            style={[styles.actionCard, {backgroundColor: action.bg}]}
            onPress={() => navigation.navigate(action.screen)}>
            <Text style={[styles.actionTitle, {color: action.color}]}>{action.title}</Text>
            <Text style={styles.actionDesc}>{action.desc}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Recent Scans */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionHeader}>{t('dash_recent_scans', 'Recent Scans')}</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Search History')}>
          <Text style={styles.linkText}>{t('dash_view_all', 'View All')}</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.grid}>
        {recentScans.map((plant, i) => (
          <TouchableOpacity
            key={i}
            style={styles.plantCard}
            onPress={() => navigation.navigate('PlantDetails', {id: plant.id})}>
            {plant.image && plant.image !== 'null' ? (
              <Image source={{uri: plant.image}} style={styles.plantImg} />
            ) : (
              <View style={[styles.plantImg, {backgroundColor: colors.primaryLight, justifyContent: 'center', alignItems: 'center'}]}>
                <Text style={{fontSize: 32}}>🌿</Text>
              </View>
            )}
            <View style={styles.plantInfo}>
              <Text style={styles.plantName}>{plant.commonName}</Text>
              <Text style={styles.plantScientific}>{plant.scientificName}</Text>
              <View style={styles.matchBadge}>
                <Text style={styles.matchText}>{plant.confidence}% match</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background, // matching web .bg-surface
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  banner: {
    backgroundColor: colors.card, // matching web .bg-ink-800
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  bannerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 6,
  },
  bannerDesc: {
    fontSize: 14,
    color: colors.placeholder,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text, // matching web .text-ink-500
    marginBottom: 12,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  linkText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statCard: {
    backgroundColor: colors.surface,
    width: CARD_WIDTH,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 2,
    shadowColor: '#0F2B1D',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  statVal: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textMuted,
  },
  actionCard: {
    width: CARD_WIDTH,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    justifyContent: 'center',
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  actionDesc: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  plantCard: {
    backgroundColor: colors.surface,
    width: CARD_WIDTH,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  plantImg: {
    width: '100%',
    height: 100,
  },
  plantInfo: {
    padding: 10,
  },
  plantName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.text,
  },
  plantScientific: {
    fontSize: 11,
    fontStyle: 'italic',
    color: colors.textMuted,
    marginBottom: 6,
  },
  matchBadge: {
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
    paddingVertical: 2,
    paddingHorizontal: 8,
    alignSelf: 'flex-start',
  },
  matchText: {
    fontSize: 10,
    color: '#17864C',
    fontWeight: '700',
  },
});
