import React from 'react';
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
import {mockPlants} from '../data/mockPlants';

const {width} = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2;

export default function DashboardScreen({navigation}) {
  const {user} = useAuth();
  const {savedPlants} = useApp();
  const recentScans = mockPlants.slice(0, 4);

  const stats = user?.stats || {
    totalScans: 0,
    accuracy: 100,
    savedPlants: 0,
    questionsAsked: 0,
  };

  const QUICK_ACTIONS = [
    {
      title: 'Identify Plant',
      desc: 'Scan leaf & identify',
      screen: 'Identify Plant',
      bg: '#E9F8EF',
      color: '#1FA35F',
    },
    {
      title: 'Search History',
      desc: 'View previous results',
      screen: 'Search History',
      bg: '#EBF3FE',
      color: '#2F80ED',
    },
    {
      title: 'Voice Assistant',
      desc: 'Ask about plants',
      screen: 'Voice Assistant',
      bg: '#F5EEFC',
      color: '#9B51E0',
    },
    {
      title: 'Saved Plants',
      desc: 'View your collection',
      screen: 'Saved Plants',
      bg: '#FEF8EA',
      color: '#F2C94C',
    },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Welcome Banner */}
      <View style={styles.banner}>
        <Text style={styles.bannerTitle}>Welcome back, {user?.fullName?.split(' ')[0] || 'User'}! 🌿</Text>
        <Text style={styles.bannerDesc}>Explore the healing power of nature with MediPlant AI.</Text>
      </View>

      {/* Stats Grid */}
      <Text style={styles.sectionHeader}>Your Progress</Text>
      <View style={styles.grid}>
        <View style={styles.statCard}>
          <Text style={styles.statVal}>{stats.totalScans}</Text>
          <Text style={styles.statLabel}>Total Scans</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statVal, {color: '#1FA35F'}]}>{stats.accuracy}%</Text>
          <Text style={styles.statLabel}>Accuracy</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statVal, {color: '#F2C94C'}]}>{savedPlants.length}</Text>
          <Text style={styles.statLabel}>Saved Plants</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statVal, {color: '#9B51E0'}]}>{stats.questionsAsked}</Text>
          <Text style={styles.statLabel}>Questions Asked</Text>
        </View>
      </View>

      {/* Quick Actions */}
      <Text style={styles.sectionHeader}>Quick Actions</Text>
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
        <Text style={styles.sectionHeader}>Recent Scans</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Search History')}>
          <Text style={styles.linkText}>View All</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.grid}>
        {recentScans.map((plant, i) => (
          <TouchableOpacity
            key={i}
            style={styles.plantCard}
            onPress={() => navigation.navigate('PlantDetails', {id: plant.id})}>
            <Image source={{uri: plant.image}} style={styles.plantImg} />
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7F6', // matching web .bg-surface
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  banner: {
    backgroundColor: '#141B29', // matching web .bg-ink-800
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  bannerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  bannerDesc: {
    fontSize: 14,
    color: '#AEB9C9',
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2E3B52', // matching web .text-ink-500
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
    color: '#1FA35F',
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
    backgroundColor: '#FFFFFF',
    width: CARD_WIDTH,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E6EAE8',
    elevation: 2,
    shadowColor: '#0F2B1D',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  statVal: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2E3B52',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#7C8AA0',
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
    color: '#4E5D75',
  },
  plantCard: {
    backgroundColor: '#FFFFFF',
    width: CARD_WIDTH,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E6EAE8',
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
    color: '#2E3B52',
  },
  plantScientific: {
    fontSize: 11,
    fontStyle: 'italic',
    color: '#7C8AA0',
    marginBottom: 6,
  },
  matchBadge: {
    backgroundColor: '#E9F8EF',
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
