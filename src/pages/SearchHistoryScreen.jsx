import React, {useState, useMemo} from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import {useApp} from '../context/AppContext';

const FILTERS = ['All', 'Recently searched', 'High confidence'];

export default function SearchHistoryScreen({navigation}) {
  const {history, historyLoading, deleteHistoryEntry} = useApp();
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');

  const filteredHistory = useMemo(() => {
    let list = [...history];

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (e) => e.commonName.toLowerCase().includes(q) || e.scientificName.toLowerCase().includes(q)
      );
    }

    if (activeFilter === 'Recently searched') {
      list = list.slice(0, 3);
    } else if (activeFilter === 'High confidence') {
      list = list.filter((e) => e.confidence >= 96);
    }

    return list;
  }, [history, query, activeFilter]);

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder="Search history by name..."
          placeholderTextColor="#AEB9C9"
        />
      </View>

      {/* Filter Chips */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {FILTERS.map((filter) => (
            <TouchableOpacity
              key={filter}
              style={[styles.filterChip, activeFilter === filter && styles.filterChipActive]}
              onPress={() => setActiveFilter(filter)}>
              <Text style={[styles.filterChipText, activeFilter === filter && styles.filterChipTextActive]}>
                {filter}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* History List */}
      <ScrollView contentContainerStyle={styles.listContent}>
        {filteredHistory.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No history records</Text>
            <Text style={styles.emptyDesc}>Scan a plant leaf to see it show up here in your logs.</Text>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => navigation.navigate('Identify Plant')}>
              <Text style={styles.actionBtnText}>Identify a Plant</Text>
            </TouchableOpacity>
          </View>
        ) : (
          filteredHistory.map((entry) => (
            <View key={entry.historyId} style={styles.historyCard}>
              <Image source={{uri: entry.image}} style={styles.entryImg} />
              <View style={styles.entryDetails}>
                <Text style={styles.commonName} numberOfLines={1}>{entry.commonName}</Text>
                <Text style={styles.scientificName} numberOfLines={1}>{entry.scientificName}</Text>
                <Text style={styles.metaText}>
                  🕒 {entry.date} · {entry.time}
                </Text>
                <Text style={styles.confidenceText}>{entry.confidence}% match</Text>
              </View>
              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.viewBtn}
                  onPress={() => navigation.navigate('PlantDetails', {id: entry.plantId})}>
                  <Text style={styles.viewBtnText}>View</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => deleteHistoryEntry(entry.historyId)}>
                  <Text style={styles.deleteBtnText}>🗑️</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7F6',
  },
  searchContainer: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderColor: '#E6EAE8',
  },
  searchInput: {
    backgroundColor: '#F5F7F6',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#2E3B52',
  },
  filterContainer: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: '#E6EAE8',
  },
  filterScroll: {
    paddingHorizontal: 16,
  },
  filterChip: {
    backgroundColor: '#F5F7F6',
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 14,
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: '#1FA35F',
  },
  filterChipText: {
    fontSize: 12,
    color: '#7C8AA0',
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  emptyContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2E3B52',
    marginBottom: 8,
  },
  emptyDesc: {
    fontSize: 13,
    color: '#7C8AA0',
    textAlign: 'center',
    paddingHorizontal: 32,
    marginBottom: 20,
    lineHeight: 18,
  },
  actionBtn: {
    backgroundColor: '#1FA35F',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  historyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E6EAE8',
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  entryImg: {
    width: 64,
    height: 64,
    borderRadius: 8,
  },
  entryDetails: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  commonName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2E3B52',
  },
  scientificName: {
    fontSize: 11,
    fontStyle: 'italic',
    color: '#7C8AA0',
    marginTop: 1,
  },
  metaText: {
    fontSize: 10,
    color: '#AEB9C9',
    marginTop: 4,
  },
  confidenceText: {
    fontSize: 10,
    color: '#1FA35F',
    fontWeight: '700',
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewBtn: {
    backgroundColor: '#E9F8EF',
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 6,
  },
  viewBtnText: {
    color: '#1FA35F',
    fontSize: 12,
    fontWeight: 'bold',
  },
  deleteBtn: {
    backgroundColor: '#FFF2F2',
    width: 30,
    height: 30,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteBtnText: {
    fontSize: 14,
  },
});
