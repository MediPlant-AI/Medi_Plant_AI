import React, {useState, useEffect} from 'react';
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
import {useApp} from '../context/AppContext';
import mockPlants from '../data/mockPlants';

export default function PlantDetailsScreen({route, navigation}) {
  const {id} = route.params;
  const {isPlantSaved, toggleSavedPlant} = useApp();
  const [plant, setPlant] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate API fetch delay
    const timer = setTimeout(() => {
      const found = mockPlants.find((p) => p.id === id);
      setPlant(found);
      setLoading(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [id]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1FA35F" />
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
          <Image source={{uri: plant.image}} style={styles.image} />
          <View style={styles.imageOverlay}>
            <Text style={styles.commonName}>{plant.commonName}</Text>
            <Text style={styles.scientificName}>{plant.scientificName}</Text>
          </View>
        </View>

        <View style={styles.detailsContainer}>
          {/* Family */}
          <Text style={styles.metaText}>
            <Text style={styles.metaLabel}>Family: </Text>
            {plant.family}
          </Text>

          {/* Description */}
          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.descriptionText}>{plant.description}</Text>

          {/* Benefits */}
          <Text style={styles.sectionTitle}>Key Benefits</Text>
          {plant.benefits.map((benefit, i) => (
            <View key={i} style={styles.bulletRow}>
              <Text style={styles.bulletSymbol}>🌿</Text>
              <Text style={styles.bulletText}>{benefit}</Text>
            </View>
          ))}

          {/* Traditional Uses */}
          <Text style={styles.sectionTitle}>Traditional Uses</Text>
          {plant.traditionalUses.map((use, i) => (
            <View key={i} style={styles.bulletRow}>
              <Text style={styles.bulletSymbol}>•</Text>
              <Text style={styles.bulletText}>{use}</Text>
            </View>
          ))}

          {/* Preparation & Dosage */}
          <Text style={styles.sectionTitle}>Preparation & Dosage</Text>
          <View style={styles.boxCard}>
            <Text style={styles.boxTitle}>Dosage Info:</Text>
            <Text style={styles.boxText}>{plant.dosage}</Text>
            <Text style={[styles.boxTitle, {marginTop: 10}]}>Preparation Methods:</Text>
            {plant.preparationMethods.map((method, i) => (
              <Text key={i} style={styles.boxBulletText}>- {method}</Text>
            ))}
          </View>

          {/* Safety Alerts */}
          <Text style={[styles.sectionTitle, {color: '#EB5757'}]}>Safety & Precautions</Text>
          <View style={[styles.boxCard, {backgroundColor: '#FFF2F2', borderColor: '#F2C9C9'}]}>
            {plant.safety.map((safetyInfo, i) => (
              <View key={i} style={styles.bulletRow}>
                <Text style={[styles.bulletSymbol, {color: '#EB5757'}]}>⚠️</Text>
                <Text style={[styles.bulletText, {color: '#4F4F4F'}]}>{safetyInfo}</Text>
              </View>
            ))}
          </View>

          {/* Medical disclaimer note */}
          <View style={styles.disclaimerCard}>
            <Text style={styles.disclaimerText}>
              Disclaimer: This information is for educational purposes only and should not replace professional medical advice.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7F6',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F7F6',
  },
  loadingText: {
    marginTop: 10,
    color: '#7C8AA0',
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
    color: '#EB5757',
    fontWeight: 'bold',
    marginBottom: 16,
  },
  backBtn: {
    backgroundColor: '#1FA35F',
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
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderColor: '#E6EAE8',
  },
  headerBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  headerBtnText: {
    fontSize: 14,
    color: '#4E5D75',
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: '#E9F8EF',
  },
  saveBtnText: {
    color: '#1FA35F',
    fontWeight: '700',
    fontSize: 13,
  },
  savedBtn: {
    backgroundColor: '#1FA35F',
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
    color: '#CBEEDA',
    marginTop: 2,
  },
  detailsContainer: {
    padding: 16,
  },
  metaText: {
    fontSize: 14,
    color: '#4E5D75',
    marginBottom: 20,
  },
  metaLabel: {
    fontWeight: 'bold',
    color: '#2E3B52',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2E3B52',
    marginTop: 18,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderColor: '#1FA35F',
    paddingLeft: 8,
  },
  descriptionText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#4E5D75',
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  bulletSymbol: {
    fontSize: 14,
    marginRight: 8,
    color: '#1FA35F',
  },
  bulletText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 18,
    color: '#4E5D75',
  },
  boxCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E6EAE8',
    padding: 14,
    marginVertical: 4,
  },
  boxTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#2E3B52',
    marginBottom: 4,
  },
  boxText: {
    fontSize: 13,
    color: '#4E5D75',
    lineHeight: 18,
  },
  boxBulletText: {
    fontSize: 13,
    color: '#4E5D75',
    lineHeight: 18,
    marginLeft: 6,
  },
  disclaimerCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6EAE8',
    borderRadius: 8,
    padding: 12,
    marginTop: 24,
  },
  disclaimerText: {
    fontSize: 11,
    color: '#7C8AA0',
    lineHeight: 16,
    textAlign: 'center',
  },
});
