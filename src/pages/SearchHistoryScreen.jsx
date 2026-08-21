import React, {useState, useMemo, useCallback} from 'react';
import {useTheme} from '../context/ThemeContext';
import {useLanguage} from '../context/LanguageContext';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import {useApp} from '../context/AppContext';

const FILTERS = ['All', 'Recently searched', 'High confidence'];

// ─── Skeleton Card (shown while loading) ────────────────────────────────────
function SkeletonCard({styles}) {
  return (
    <View style={styles.historyCard}>
      <View style={[styles.entryImg, styles.skeletonBox]} />
      <View style={styles.entryDetails}>
        <View style={[styles.skeletonLine, {width: '70%', marginBottom: 6}]} />
        <View style={[styles.skeletonLine, {width: '50%', marginBottom: 6}]} />
        <View style={[styles.skeletonLine, {width: '40%'}]} />
      </View>
    </View>
  );
}

// ─── History Card ────────────────────────────────────────────────────────────
function HistoryCard({entry, onView, onDelete, styles}) {
  return (
    <View style={styles.historyCard}>
      {/* Plant image or placeholder */}
      {entry.image && entry.image !== 'null' ? (
        <Image source={{uri: entry.image}} style={styles.entryImg} />
      ) : (
        <View style={[styles.entryImg, styles.imgPlaceholder]}>
          <Text style={styles.imgPlaceholderEmoji}>🌿</Text>
        </View>
      )}

      <View style={styles.entryDetails}>
        <Text style={styles.commonName} numberOfLines={1}>
          {entry.commonName || '—'}
        </Text>
        <Text style={styles.scientificName} numberOfLines={1}>
          {entry.scientificName || ''}
        </Text>
        <Text style={styles.metaText}>
          🕒 {entry.date}  ·  {entry.time}
        </Text>
        {entry.confidence != null && (
          <View style={styles.confidenceBadge}>
            <Text style={styles.confidenceText}>
              {typeof entry.confidence === 'number'
                ? `${entry.confidence.toFixed(1)}% match`
                : `${entry.confidence}% match`}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.actionCol}>
        <TouchableOpacity
          style={styles.viewBtn}
          onPress={onView}
          activeOpacity={0.7}>
          <Text style={styles.viewBtnText}>View</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={onDelete}
          activeOpacity={0.7}>
          <Text style={styles.deleteBtnText}>🗑️</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────
export default function SearchHistoryScreen({ navigation }) {
  const {colors} = useTheme();
  const {t} = useLanguage();
  const styles = makeStyles(colors);
  const {history, historyLoading, deleteHistoryEntry, fetchHistory} = useApp();
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [refreshing, setRefreshing] = useState(false);

  // ── Pull-to-refresh ───────────────────────────────────────────────────────
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (fetchHistory) await fetchHistory();
    } finally {
      setRefreshing(false);
    }
  }, [fetchHistory]);

  // ── Navigate to plant details ─────────────────────────────────────────────
  const handleView = useCallback(
    (item) => {
      // Use the parent drawer navigation to navigate to PlantDetails
      // which is registered in the same inner Stack navigator (HistoryStack).
      navigation.navigate('PlantDetails', {
        id: item.commonName || item.plantId,
        plant: {
          id: item.plantId || item.commonName,
          commonName: item.commonName,
          scientificName: item.scientificName,
          image: item.image,
          confidence: item.confidence,
        },
      });
    },
    [navigation],
  );

  // ── Delete with confirmation ──────────────────────────────────────────────
  const handleDelete = useCallback(
    (entry) => {
      Alert.alert(
        'Remove from History',
        `Remove "${entry.commonName}" from your search history?`,
        [
          {text: 'Cancel', style: 'cancel'},
          {
            text: 'Remove',
            style: 'destructive',
            onPress: () => deleteHistoryEntry(entry.historyId),
          },
        ],
      );
    },
    [deleteHistoryEntry],
  );

  // ── Clear All confirmation ────────────────────────────────────────────────
  const handleClearAll = useCallback(() => {
    if (history.length === 0) return;
    Alert.alert(
      'Clear All History',
      'This will permanently remove all your scan history.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            for (const entry of history) {
              await deleteHistoryEntry(entry.historyId);
            }
          },
        },
      ],
    );
  }, [history, deleteHistoryEntry]);

  // ── Filter & Search ───────────────────────────────────────────────────────
  const filteredHistory = useMemo(() => {
    let list = [...history];

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        e =>
          (e.commonName || '').toLowerCase().includes(q) ||
          (e.scientificName || '').toLowerCase().includes(q),
      );
    }

    if (activeFilter === 'Recently searched') {
      list = list.slice(0, 5);
    } else if (activeFilter === 'High confidence') {
      list = list.filter(e => e.confidence != null && e.confidence >= 80);
    }

    return list;
  }, [history, query, activeFilter]);

  // ── Loading skeleton ──────────────────────────────────────────────────────
  if (historyLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.searchContainer}>
          <View style={[styles.skeletonBox, {height: 38, borderRadius: 10}]} />
        </View>
        {[1, 2, 3, 4].map(i => (
          <SkeletonCard key={i} styles={styles} />
        ))}
        <ActivityIndicator size="large" color={colors.primary} style={{marginTop: 16}} />
        <Text style={styles.loadingText}>Loading history…</Text>
      </View>
    );
  }

  // ── Empty state component ─────────────────────────────────────────────────
  const EmptyComponent = (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyEmoji}>🌱</Text>
      <Text style={styles.emptyTitle}>
        {query.trim() || activeFilter !== 'All'
          ? 'No matches found'
          : 'No scan history yet'}
      </Text>
      <Text style={styles.emptyDesc}>
        {query.trim() || activeFilter !== 'All'
          ? 'Try a different search term or filter.'
          : 'Scan a plant to see your history here.'}
      </Text>
      {!query.trim() && activeFilter === 'All' && (
        <TouchableOpacity
          style={styles.actionBtn}
          // Navigate via parent drawer navigator to 'Identify Plant'
          onPress={() => navigation.getParent()?.navigate('Identify Plant') ?? navigation.navigate('Identify Plant')}>
          <Text style={styles.actionBtnText}>Identify a Plant</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  // ── Main render ───────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      {/* ── Search Bar ── */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputWrapper}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="Search by plant name…"
            placeholderTextColor={colors.placeholder}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Text style={styles.clearQueryBtn}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ── Filter Chips ── */}
      <View style={styles.filterContainer}>
        {FILTERS.map(filter => (
          <TouchableOpacity
            key={filter}
            style={[
              styles.filterChip,
              activeFilter === filter && styles.filterChipActive,
            ]}
            onPress={() => setActiveFilter(filter)}>
            <Text
              style={[
                styles.filterChipText,
                activeFilter === filter && styles.filterChipTextActive,
              ]}>
              {filter}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Header row: count + Clear All ── */}
      {history.length > 0 && (
        <View style={styles.headerRow}>
          <Text style={styles.countText}>
            {filteredHistory.length}{' '}
            {filteredHistory.length === 1 ? 'record' : 'records'}
          </Text>
          <TouchableOpacity onPress={handleClearAll} style={styles.clearAllBtn}>
            <Text style={styles.clearAllText}>Clear All</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ── History List ── */}
      <FlatList
        data={filteredHistory}
        keyExtractor={item => String(item.historyId)}
        contentContainerStyle={[
          styles.listContent,
          filteredHistory.length === 0 && styles.listContentEmpty,
        ]}
        ListEmptyComponent={EmptyComponent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        renderItem={({item}) => (
          <HistoryCard
            entry={item}
            onView={() => handleView(item)}
            onDelete={() => handleDelete(item)}
            styles={styles}
          />
        )}
      />
    </View>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // ── Search ──
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 10,
    paddingHorizontal: 10,
  },
  searchIcon: {fontSize: 14, marginRight: 6},
  searchInput: {
    flex: 1,
    paddingVertical: 9,
    fontSize: 14,
    color: colors.text,
  },
  clearQueryBtn: {
    fontSize: 14,
    color: colors.placeholder,
    paddingHorizontal: 4,
  },

  // ── Filters ──
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  filterChip: {
    backgroundColor: colors.background,
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  filterChipActive: {backgroundColor: colors.primary},
  filterChipText: {fontSize: 12, color: colors.textMuted, fontWeight: '600'},
  filterChipTextActive: {color: colors.surface},

  // ── Header row ──
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  countText: {fontSize: 12, color: colors.textMuted, fontWeight: '600'},
  clearAllBtn: {paddingVertical: 4, paddingHorizontal: 8},
  clearAllText: {fontSize: 12, color: colors.danger, fontWeight: '600'},

  // ── List ──
  listContent: {padding: 16, paddingBottom: 40},
  listContentEmpty: {flexGrow: 1, justifyContent: 'center'},

  // ── History Card ──
  historyCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    elevation: 1,
    shadowColor: '#0F2B1D',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  entryImg: {width: 66, height: 66, borderRadius: 10},
  imgPlaceholder: {
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imgPlaceholderEmoji: {fontSize: 26},
  entryDetails: {flex: 1, marginLeft: 12},
  commonName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 1,
  },
  scientificName: {
    fontSize: 11,
    fontStyle: 'italic',
    color: colors.textMuted,
    marginBottom: 4,
  },
  metaText: {fontSize: 10, color: colors.placeholder, marginBottom: 4},
  confidenceBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryLight,
    borderRadius: 8,
    paddingVertical: 2,
    paddingHorizontal: 7,
  },
  confidenceText: {fontSize: 10, color: '#17864C', fontWeight: '700'},

  // ── Action column ──
  actionCol: {alignItems: 'center', marginLeft: 8, gap: 6},
  viewBtn: {
    backgroundColor: colors.primaryLight,
    borderRadius: 8,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  viewBtnText: {color: colors.primary, fontSize: 12, fontWeight: '700'},
  deleteBtn: {
    backgroundColor: colors.dangerLight,
    width: 34,
    height: 34,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteBtnText: {fontSize: 15},

  // ── Empty state ──
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyEmoji: {fontSize: 52, marginBottom: 16},
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 24,
  },
  actionBtn: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  actionBtnText: {color: '#FFFFFF', fontWeight: 'bold', fontSize: 14},

  // ── Skeleton loader ──
  skeletonBox: {backgroundColor: colors.border},
  skeletonLine: {backgroundColor: colors.border, borderRadius: 6, height: 12},

  // ── Loading text ──
  loadingText: {
    textAlign: 'center',
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 8,
  },
});
