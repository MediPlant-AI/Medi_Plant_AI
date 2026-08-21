import React, {useState, useMemo} from 'react';
import {useTheme} from '../context/ThemeContext';
import {useLanguage} from '../context/LanguageContext';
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

export default function SavedPlantsScreen({ navigation }) {
  const {colors} = useTheme();
  const {t} = useLanguage();
  const styles = makeStyles(colors);
  const {savedPlants, toggleSavedPlant} = useApp();
  const [query, setQuery] = useState('');

  const filteredPlants = useMemo(() => {
    let list = [...savedPlants];

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (p) => p.commonName.toLowerCase().includes(q) || p.scientificName.toLowerCase().includes(q)
      );
    }

    return list;
  }, [savedPlants, query]);

  return (
    <View style={styles.container}>
      {/* Search Input */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder={t('saved_search_placeholder', 'Search saved collection...')}
          placeholderTextColor={colors.placeholder}
        />
      </View>

      {/* List content */}
      <ScrollView contentContainerStyle={styles.listContent}>
        {savedPlants.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>{t('saved_empty_title', 'No saved plants yet')} ★</Text>
            <Text style={styles.emptyDesc}>{t('saved_empty_desc', 'Plants you bookmark while exploring will appear in your saved collection.')}</Text>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => navigation.navigate('Identify Plant')}>
              <Text style={styles.actionBtnText}>{t('saved_explore', 'Identify a Plant')}</Text>
            </TouchableOpacity>
          </View>
        ) : filteredPlants.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>{t('hist_no_matches', 'No matches found')}</Text>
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
                  {plant.image && plant.image !== 'null' ? (
                    <Image source={{uri: plant.image}} style={styles.plantImg} />
                  ) : (
                    <View style={[styles.plantImg, {backgroundColor: colors.primaryLight, justifyContent: 'center', alignItems: 'center'}]}>
                      <Text style={{fontSize: 32}}>🌿</Text>
                    </View>
                  )}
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

const makeStyles = (colors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchContainer: {
    padding: 16,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    backgroundColor: colors.background,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    color: colors.text,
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
    color: colors.text,
    marginBottom: 8,
  },
  emptyDesc: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: 32,
    marginBottom: 20,
    lineHeight: 18,
  },
  actionBtn: {
    backgroundColor: colors.primary,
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
    backgroundColor: colors.surface,
    width: CARD_WIDTH,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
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
    backgroundColor: colors.primary,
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
    color: colors.text,
  },
  plantScientific: {
    fontSize: 11,
    fontStyle: 'italic',
    color: colors.textMuted,
    marginBottom: 6,
  },
  dateText: {
    fontSize: 10,
    color: colors.placeholder,
  },
});
