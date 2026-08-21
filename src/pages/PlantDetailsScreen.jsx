import React, { useState, useEffect } from 'react';
import {useTheme} from '../context/ThemeContext';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { fetchPlantDetails } from '../lib/plantDetailsApi';

const mapDbPlant = (dbRow, fallbackId) => ({
  id: dbRow?.id || fallbackId,
  commonName: dbRow?.common_name || fallbackId,
  scientificName: dbRow?.scientific_name || '',
  family: dbRow?.family,
  image: dbRow?.image_url || null,
  description: dbRow?.description,
  benefits: dbRow?.benefits,
  traditionalUses: dbRow?.traditional_uses,
  dosage: dbRow?.dosage,
  preparationMethods: dbRow?.preparation_methods,
  safety: dbRow?.safety,
});

export default function PlantDetailsScreen({ route, navigation }) {
  const {colors} = useTheme();
  const styles = makeStyles(colors);
  const { id, plant: passedPlant } = route.params || {};
  const { isPlantSaved, toggleSavedPlant } = useApp();

  // Initialise plant state immediately from passedPlant so the screen
  // shows the plant name / image / confidence without any loading delay.
  // The useEffect below then enriches it with full DB data if available.
  const [plant, setPlant] = useState(() => {
    if (passedPlant) {
      return {
        id: passedPlant.id || passedPlant.commonName || id,
        commonName: passedPlant.commonName || id,
        scientificName: passedPlant.scientificName || '',
        image: passedPlant.image || null,
        confidence: passedPlant.confidence ?? null,
        description: passedPlant.description || null,
        benefits: passedPlant.benefits || null,
        traditionalUses: passedPlant.traditionalUses || null,
        dosage: passedPlant.dosage || null,
        preparationMethods: passedPlant.preparationMethods || null,
        safety: passedPlant.safety || null,
        family: passedPlant.family || null,
      };
    }
    return null;
  });
  const [loading, setLoading] = useState(!passedPlant); // skip loading if we already have data
  const [enriching, setEnriching] = useState(true); // fetching extra detail from plants table

  useEffect(() => {
    let cancelled = false;
    const enrich = async () => {
      // If passedPlant already has full description (came from IdentifyPlantScreen),
      // no DB fetch needed at all.
      if (passedPlant && passedPlant.description) {
        if (!cancelled) setEnriching(false);
        return;
      }

      // Look up the plants catalogue for this plant by commonName or id.
      const lookupLabel = passedPlant?.commonName || passedPlant?.id || id;
      if (!lookupLabel) {
        if (!cancelled) { setLoading(false); setEnriching(false); }
        return;
      }

      try {
        const dbRow = await fetchPlantDetails(lookupLabel);
        if (cancelled) return;

        if (dbRow) {
          // Full data found — replace placeholder with complete record,
          // keeping confidence from history if the plants table doesn't store it.
          setPlant({
            id: dbRow.id || lookupLabel,
            commonName: dbRow.common_name || lookupLabel,
            scientificName: dbRow.scientific_name || passedPlant?.scientificName || '',
            family: dbRow.family || null,
            image: dbRow.image_url || passedPlant?.image || null,
            description: dbRow.description || null,
            benefits: dbRow.benefits || null,
            traditionalUses: dbRow.traditional_uses || null,
            dosage: dbRow.dosage || null,
            preparationMethods: dbRow.preparation_methods || null,
            safety: dbRow.safety || null,
            confidence: passedPlant?.confidence ?? null,
          });
        }
        // If dbRow is null, keep the placeholder from useState initialiser.
      } catch (err) {
        console.warn('PlantDetailsScreen fetch error:', err);
        // Keep placeholder plant state — don't blank the screen on error.
      } finally {
        if (!cancelled) { setLoading(false); setEnriching(false); }
      }
    };

    enrich();
    return () => { cancelled = true; };
  }, [id, passedPlant]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading plant details...</Text>
      </View>
    );
  }

  if (!plant) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Plant details not found.</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Show whatever sections we actually have data for, rather than an
  // all-or-nothing gate — a Wikipedia-sourced description with no
  // benefits/dosage should still display, not fall through to empty state.
  const hasAnyDetails = Boolean(
    plant.description || plant.benefits || plant.traditionalUses || plant.dosage || plant.safety,
  );

  const saved = isPlantSaved(plant.id);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header back button */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.headerBtnText}>← Back</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.headerBtn, saved ? styles.savedBtn : styles.saveBtn]}
          onPress={() => toggleSavedPlant(plant.id)}>
          <Text style={saved ? styles.savedBtnText : styles.saveBtnText}>
            {saved ? '★ Saved' : '☆ Save'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Plant Image Card */}
        <View style={styles.imageCard}>
          {plant.image && plant.image !== 'null' ? (
            <Image source={{ uri: plant.image }} style={styles.image} />
          ) : (
            <View style={[styles.image, styles.imagePlaceholder]}>
              <Text style={styles.imagePlaceholderEmoji}>🌿</Text>
            </View>
          )}
          <View style={styles.imageOverlay}>
            <Text style={styles.commonName}>{plant.commonName}</Text>
            {plant.scientificName ? (
              <Text style={styles.scientificName}>{plant.scientificName}</Text>
            ) : null}
          </View>
        </View>

        <View style={styles.detailsContainer}>

          {/* Show a small inline spinner while DB fetch is running */}
          {enriching && (
            <View style={styles.enrichingRow}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.enrichingText}>Loading plant details…</Text>
            </View>
          )}

          {hasAnyDetails ? (
            <>
              {/* Family */}
              {plant.family && (
                <Text style={styles.metaText}>
                  <Text style={styles.metaLabel}>Family: </Text>
                  {plant.family}
                </Text>
              )}

              {/* Description */}
              {plant.description && (
                <>
                  <Text style={styles.sectionTitle}>Description</Text>
                  <Text style={styles.descriptionText}>{plant.description}</Text>
                </>
              )}

              {/* Benefits */}
              {plant.benefits && (
                <>
                  <Text style={styles.sectionTitle}>Key Benefits</Text>
                  {plant.benefits.map((benefit, i) => (
                    <View key={i} style={styles.bulletRow}>
                      <Text style={styles.bulletSymbol}>🌿</Text>
                      <Text style={styles.bulletText}>{benefit}</Text>
                    </View>
                  ))}
                </>
              )}

              {/* Traditional Uses */}
              {plant.traditionalUses && (
                <>
                  <Text style={styles.sectionTitle}>Traditional Uses</Text>
                  {plant.traditionalUses.map((use, i) => (
                    <View key={i} style={styles.bulletRow}>
                      <Text style={styles.bulletSymbol}>•</Text>
                      <Text style={styles.bulletText}>{use}</Text>
                    </View>
                  ))}
                </>
              )}

              {/* Preparation & Dosage */}
              {(plant.dosage || plant.preparationMethods) && (
                <>
                  <Text style={styles.sectionTitle}>Preparation & Dosage</Text>
                  <View style={styles.boxCard}>
                    {plant.dosage && (
                      <>
                        <Text style={styles.boxTitle}>Dosage Info:</Text>
                        <Text style={styles.boxText}>{plant.dosage}</Text>
                      </>
                    )}
                    {plant.preparationMethods && (
                      <>
                        <Text style={[styles.boxTitle, { marginTop: 10 }]}>Preparation Methods:</Text>
                        {plant.preparationMethods.map((method, i) => (
                          <Text key={i} style={styles.boxBulletText}>- {method}</Text>
                        ))}
                      </>
                    )}
                  </View>
                </>
              )}

              {/* Safety Alerts */}
              {plant.safety && (
                <>
                  <Text style={[styles.sectionTitle, { color: colors.danger }]}>Safety & Precautions</Text>
                  <View style={[styles.boxCard, { backgroundColor: colors.dangerLight, borderColor: colors.dangerLight }]}>
                    {plant.safety.map((safetyInfo, i) => (
                      <View key={i} style={styles.bulletRow}>
                        <Text style={[styles.bulletSymbol, { color: colors.danger }]}>⚠️</Text>
                        <Text style={[styles.bulletText, { color: colors.textSecondary }]}>{safetyInfo}</Text>
                      </View>
                    ))}
                  </View>
                </>
              )}

              {/* Medical disclaimer note */}
              <View style={styles.disclaimerCard}>
                <Text style={styles.disclaimerText}>
                  Disclaimer: This information is for educational purposes only and should not replace professional medical advice.
                </Text>
              </View>
            </>
          ) : (
            // No curated content AND Wikipedia found nothing either —
            // show what we DO know (the identified name, and confidence
            // if this came from a scan) rather than a blank screen.
            <View style={styles.comingSoonCard}>
              <Text style={styles.comingSoonEmoji}>🌱</Text>
              <Text style={styles.comingSoonTitle}>Detailed information coming soon</Text>
              <Text style={styles.comingSoonText}>
                We've identified this as <Text style={{ fontWeight: '700' }}>{plant.commonName}</Text>
                {typeof plant.confidence === 'number' ? ` with ${plant.confidence.toFixed(1)}% confidence` : ''}.
                Full details — description, benefits, traditional uses, and safety information —
                haven't been added for this species yet.
              </Text>
              <View style={styles.disclaimerCard}>
                <Text style={styles.disclaimerText}>
                  Always consult a qualified doctor or Ayurvedic practitioner before using any plant medicinally.
                </Text>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  loadingText: {
    marginTop: 10,
    color: colors.textMuted,
    fontSize: 14,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    fontSize: 16,
    color: colors.danger,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  backBtn: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  backBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  headerBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  headerBtnText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: colors.primaryLight,
  },
  saveBtnText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  savedBtn: {
    backgroundColor: colors.primary,
  },
  savedBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  imageCard: {
    position: 'relative',
    height: 240,
    width: '100%',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(20, 27, 41, 0.75)',
    padding: 16,
  },
  commonName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  scientificName: {
    fontSize: 14,
    fontStyle: 'italic',
    color: colors.primaryLight,
    marginTop: 2,
  },
  detailsContainer: {
    padding: 16,
  },
  metaText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 20,
  },
  metaLabel: {
    fontWeight: 'bold',
    color: colors.text,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: 18,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderColor: colors.primary,
    paddingLeft: 8,
  },
  descriptionText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  bulletSymbol: {
    fontSize: 14,
    marginRight: 8,
    color: colors.primary,
  },
  bulletText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  boxCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginVertical: 4,
  },
  boxTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  boxText: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  boxBulletText: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
    marginLeft: 6,
  },
  disclaimerCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    marginTop: 24,
  },
  disclaimerText: {
    fontSize: 11,
    color: colors.textMuted,
    lineHeight: 16,
    textAlign: 'center',
  },
  imagePlaceholder: {
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePlaceholderEmoji: {
    fontSize: 56,
  },
  fetchingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  fetchingText: {
    marginLeft: 8,
    fontSize: 13,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  sourceNote: {
    fontSize: 11,
    color: colors.placeholder,
    marginTop: 6,
    fontStyle: 'italic',
  },
  comingSoonCard: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 8,
  },
  comingSoonEmoji: {
    fontSize: 40,
    marginBottom: 12,
  },
  comingSoonTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 10,
    textAlign: 'center',
  },
  comingSoonText: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
  },
  enrichingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  enrichingText: {
    marginLeft: 8,
    fontSize: 13,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
});
