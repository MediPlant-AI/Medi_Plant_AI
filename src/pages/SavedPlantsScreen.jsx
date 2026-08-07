import React, {useState, useMemo} from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Dimensions,
} from 'react-native';
import {useApp} from '../context/AppContext';

const {width} = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2;

const FILTERS = ['All', 'Herbs', 'Shrubs', 'Trees', 'Medicinal Plants'];

export default function SavedPlantsScreen({navigation}) {
  const {savedPlants, toggleSavedPlant} = useApp();
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');

  const filteredPlants = useMemo(() => {
    let list = [...savedPlants];

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (p) => p.commonName.toLowerCase().includes(q) || p.scientificName.toLowerCase().includes(q)
      );
    }

    if (activeFilter !== 'All') {
      list = list.filter((p) => p.category === activeFilter);
    }

    return list;
  }, [savedPlants, query, activeFilter]);

  return (
    <View style={styles.container}>
      {/* Search Input */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder="Search saved plants..."
          placeholderTextColor="#AEB9C9"
        />
      </View>

      {/* Filter Horizontal Scroll */}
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

      {/* List content */}
      <ScrollView contentContainerStyle={styles.listContent}>
        {savedPlants.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No saved plants yet. ★</Text>
            <Text style={styles.emptyDesc}>Save plants you identify so you can easily review them here.</Text>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => navigation.navigate('Identify Plant')}>
              <Text style={styles.actionBtnText}>Identify a Plant</Text>
            </TouchableOpacity>
          </View>
        ) : filteredPlants.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No matches found</Text>
            <Text style={styles.emptyDesc}>Try adjusting your search queries or filters.</Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {filteredPlants.map((plant) => (
              <TouchableOpacity
                key={plant.id}
                style={styles.plantCard}
                onPress={() => navigation.navigate('PlantDetails', {id: plant.id})}>
                <View style={styles.imgWrapper}>
                  <Image source={{uri: plant.image}} style={styles.plantImg} />
                  <TouchableOpacity
                    style={styles.bookmarkBtn}
                    onPress={() => toggleSavedPlant(plant.id)}>
                    <Text style={styles.bookmarkIcon}>★</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.plantInfo}>
                  <Text style={styles.plantName} numberOfLines={1}>{plant.commonName}</Text>
                  <Text style={styles.plantScientific} numberOfLines={1}>{plant.scientificName}</Text>
                  <Text style={styles.dateText}>Saved {plant.savedDate}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  plantCard: {
    backgroundColor: '#FFFFFF',
    width: CARD_WIDTH,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E6EAE8',
  },
  imgWrapper: {
    position: 'relative',
    width: '100%',
    height: 110,
  },
  plantImg: {
    width: '100%',
    height: '100%',
  },
  bookmarkBtn: {
    position: 'absolute',
    right: 8,
    top: 8,
    backgroundColor: '#1FA35F',
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookmarkIcon: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  plantInfo: {
    padding: 10,
  },
  plantName: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#2E3B52',
  },
  plantScientific: {
    fontSize: 11,
    fontStyle: 'italic',
    color: '#7C8AA0',
    marginBottom: 6,
  },
  dateText: {
    fontSize: 10,
    color: '#AEB9C9',
  },
});
