import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  ScrollView,
  Platform,
} from 'react-native';
import { Camera, useCameraDevice } from 'react-native-vision-camera';
import { launchImageLibrary } from 'react-native-image-picker';
import ImageResizer from 'react-native-image-resizer';
import RNFS from 'react-native-fs';
import { useApp } from '../context/AppContext';
import { mockPlants } from '../data/mockPlants';

// Screen modes
const MODES = {
  OPTIONS: 'options',   // Initial selection screen
  CAMERA: 'camera',     // Live camera feed
  PREVIEW: 'preview',   // Captured / selected image preview
};

export default function IdentifyPlantScreen({ navigation }) {
  const { addHistoryEntry, addToast } = useApp();

  const [mode, setMode] = useState(MODES.OPTIONS);
  const [cameraPermission, setCameraPermission] = useState(null); // 'granted' | 'denied' | 'restricted' | null
  const [photoPath, setPhotoPath] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const cameraRef = useRef(null);

  // Vision Camera v3 API: useCameraDevice('back')
  const device = useCameraDevice('back');

  useEffect(() => {
    checkCameraPermission();
  }, []);

  // Activate camera only when in camera mode
  useEffect(() => {
    setIsCameraActive(mode === MODES.CAMERA);
  }, [mode]);

  const checkCameraPermission = async () => {
    try {
      const status = Camera.getCameraPermissionStatus();
      setCameraPermission(status);
    } catch (err) {
      console.warn('Could not check camera permission:', err);
    }
  };

  const requestCameraPermission = async () => {
    try {
      const status = await Camera.requestCameraPermission();
      setCameraPermission(status);
      return status === 'granted';
    } catch (err) {
      console.warn('Camera permission request failed:', err);
      return false;
    }
  };

  // ─── Upload from Gallery ─────────────────────────────────────────────────────
  const handleUploadImage = async () => {
    try {
      const pickerResult = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.9,
        selectionLimit: 1,
      });

      if (pickerResult.didCancel) return;
      if (pickerResult.errorCode) {
        Alert.alert('Error', pickerResult.errorMessage || 'Failed to open gallery.');
        return;
      }

      const asset = pickerResult.assets?.[0];
      if (asset?.uri) {
        setPhotoPath(asset.uri);
        setResult(null);
        setMode(MODES.PREVIEW);
      }
    } catch (err) {
      Alert.alert('Error', 'Could not open image gallery.');
      console.warn('Image picker error:', err);
    }
  };

  // ─── Open Camera ─────────────────────────────────────────────────────────────
  const handleOpenCamera = async () => {
    // Check / request permission first
    let hasPermission = cameraPermission === 'granted';

    if (!hasPermission) {
      hasPermission = await requestCameraPermission();
    }

    if (!hasPermission) {
      Alert.alert(
        'Camera Permission Required',
        'Please allow camera access in your device settings to use this feature.',
        [{ text: 'OK' }],
      );
      return;
    }

    if (!device) {
      Alert.alert('Camera Not Available', 'No back camera was found on this device.');
      return;
    }

    setMode(MODES.CAMERA);
  };

  // ─── Take Photo ──────────────────────────────────────────────────────────────
  const takePicture = async () => {
    if (!cameraRef.current) {
      Alert.alert('Camera Error', 'Camera is not ready yet. Please wait a moment and try again.');
      return;
    }

    try {
      const photo = await cameraRef.current.takePhoto({
        qualityPrioritization: 'balanced',
        skipMetadata: true,
      });

      const uri = Platform.OS === 'android'
        ? `file://${photo.path}`
        : photo.path;

      setPhotoPath(uri);
      setResult(null);
      setMode(MODES.PREVIEW);
    } catch (err) {
      console.warn('Failed to take photo:', err);
      Alert.alert('Capture Failed', 'Could not capture photo. Please try again.');
    }
  };

  // ─── Analyze Image ───────────────────────────────────────────────────────────
  const analyzeImage = async () => {
    if (!photoPath) return;
    setAnalyzing(true);
    try {
      let resizedImage;
      try {
        resizedImage = await ImageResizer.createResizedImage(
          photoPath,
          224,
          224,
          'JPEG',
          90,
        );
      } catch (e) {
        console.warn('Image resizing failed, proceeding with original.');
      }

      // Simulated inference — replace with real TFLite model when ready
      await new Promise(resolve => setTimeout(resolve, 1800));
      const prediction = {
        ...mockPlants[Math.floor(Math.random() * mockPlants.length)],
        confidence: Math.round((93 + Math.random() * 6.5) * 100) / 100,
      };

      setResult(prediction);
      await addHistoryEntry({
        plantId: prediction.id,
        commonName: prediction.commonName,
        scientificName: prediction.scientificName,
        image: prediction.image,
        confidence: prediction.confidence,
      });

      addToast('Plant identified successfully!', 'success');
    } catch (err) {
      Alert.alert('Analysis Failed', 'Could not analyze the image. Please try again.');
      console.warn('Analysis error:', err);
    } finally {
      setAnalyzing(false);
    }
  };

  const resetToOptions = () => {
    setPhotoPath(null);
    setResult(null);
    setMode(MODES.OPTIONS);
  };

  // ─── Render: Options Hub ─────────────────────────────────────────────────────
  if (mode === MODES.OPTIONS) {
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.optionsContent}
        showsVerticalScrollIndicator={false}>

        <View style={styles.headerSection}>
          <Text style={styles.headerEmoji}>🌿</Text>
          <Text style={styles.headerTitle}>Identify Plant</Text>
          <Text style={styles.headerSubtitle}>
            Take a photo or upload an image from your device to identify the plant species.
          </Text>
        </View>

        <View style={styles.optionCardsContainer}>
          {/* Take Photo */}
          <TouchableOpacity
            style={styles.optionCard}
            onPress={handleOpenCamera}
            activeOpacity={0.85}>
            <View style={[styles.optionIconBg, { backgroundColor: '#1A3D2B' }]}>
              <Text style={styles.optionIcon}>📷</Text>
            </View>
            <View style={styles.optionTextBlock}>
              <Text style={styles.optionTitle}>Take Photo</Text>
              <Text style={styles.optionDesc}>
                Open your camera to capture a live photo of the plant.
              </Text>
            </View>
            <Text style={styles.optionArrowText}>›</Text>
          </TouchableOpacity>

          <View style={styles.cardDivider} />

          {/* Upload Image */}
          <TouchableOpacity
            style={styles.optionCard}
            onPress={handleUploadImage}
            activeOpacity={0.85}>
            <View style={[styles.optionIconBg, { backgroundColor: '#1A2A45' }]}>
              <Text style={styles.optionIcon}>🖼️</Text>
            </View>
            <View style={styles.optionTextBlock}>
              <Text style={styles.optionTitle}>Upload Image</Text>
              <Text style={styles.optionDesc}>
                Select an existing photo from your device gallery.
              </Text>
            </View>
            <Text style={styles.optionArrowText}>›</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tipsBox}>
          <Text style={styles.tipsTitle}>💡 Tips for best results</Text>
          <Text style={styles.tipItem}>• Ensure good lighting on the plant</Text>
          <Text style={styles.tipItem}>• Focus on the leaves or distinctive features</Text>
          <Text style={styles.tipItem}>• Avoid blurry or dark images</Text>
        </View>
      </ScrollView>
    );
  }

  // ─── Render: Camera Mode ─────────────────────────────────────────────────────
  if (mode === MODES.CAMERA) {
    return (
      <View style={styles.container}>
        {device ? (
          <View style={styles.cameraFrame}>
            <Camera
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              device={device}
              isActive={isCameraActive}
              photo={true}
            />

            {/* Top bar */}
            <View style={styles.cameraTopBar}>
              <TouchableOpacity style={styles.backBtn} onPress={resetToOptions}>
                <Text style={styles.backBtnText}>✕</Text>
              </TouchableOpacity>
              <Text style={styles.cameraHint}>Point at the plant</Text>
              <View style={{ width: 40 }} />
            </View>

            {/* Viewfinder corners */}
            <View style={styles.viewfinderContainer} pointerEvents="none">
              <View style={[styles.corner, styles.cornerTL]} />
              <View style={[styles.corner, styles.cornerTR]} />
              <View style={[styles.corner, styles.cornerBL]} />
              <View style={[styles.corner, styles.cornerBR]} />
            </View>

            {/* Shutter button */}
            <View style={styles.shutterRow}>
              <TouchableOpacity style={styles.captureBtn} onPress={takePicture}>
                <View style={styles.captureBtnInner} />
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          // Camera device not found (e.g. running in some emulators)
          <View style={styles.noCameraView}>
            <Text style={styles.noCameraIcon}>📷</Text>
            <Text style={styles.noCameraTitle}>Camera Unavailable</Text>
            <Text style={styles.noCameraDesc}>
              No camera device was found. Please use "Upload Image" instead, or test on a physical device.
            </Text>
            <TouchableOpacity style={styles.noCameraBtn} onPress={resetToOptions}>
              <Text style={styles.noCameraBtnText}>Go Back</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  }

  // ─── Render: Preview Mode ─────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <View style={styles.previewContainer}>
        <Image source={{ uri: photoPath }} style={styles.previewImg} />

        <TouchableOpacity style={styles.backBtn} onPress={resetToOptions}>
          <Text style={styles.backBtnText}>✕</Text>
        </TouchableOpacity>

        {analyzing && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#1FA35F" />
            <Text style={styles.loadingOverlayText}>Analyzing Plant...</Text>
          </View>
        )}

        {result && (
          <View style={styles.resultBox}>
            <Text style={styles.resultHeader}>Scan Results</Text>
            <Text style={styles.commonName}>{result.commonName}</Text>
            <Text style={styles.scientificName}>{result.scientificName}</Text>
            <Text style={styles.matchText}>{result.confidence}% Match Confidence</Text>
            <View style={styles.btnRow}>
              <TouchableOpacity
                style={styles.detailsBtn}
                onPress={() => navigation.navigate('PlantDetails', { id: result.id })}>
                <Text style={styles.detailsBtnText}>View Full Details</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.resetBtn} onPress={resetToOptions}>
                <Text style={styles.resetBtnText}>New Scan</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {!result && !analyzing && (
          <View style={styles.actionOverlayRow}>
            <TouchableOpacity style={styles.actionBtnCancel} onPress={resetToOptions}>
              <Text style={styles.actionBtnCancelText}>Retake</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtnAnalyze} onPress={analyzeImage}>
              <Text style={styles.actionBtnAnalyzeText}>Analyze Image</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F1520' },

  // Options
  optionsContent: { paddingHorizontal: 20, paddingTop: 32, paddingBottom: 40 },
  headerSection: { alignItems: 'center', marginBottom: 36 },
  headerEmoji: { fontSize: 52, marginBottom: 12 },
  headerTitle: { fontSize: 26, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 10 },
  headerSubtitle: { fontSize: 14, color: '#AEB9C9', textAlign: 'center', lineHeight: 20, paddingHorizontal: 12 },
  optionCardsContainer: {
    backgroundColor: '#141B29',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#1E2A3A',
    marginBottom: 28,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  optionCard: { flexDirection: 'row', alignItems: 'center', padding: 20 },
  optionIconBg: { width: 56, height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  optionIcon: { fontSize: 26 },
  optionTextBlock: { flex: 1 },
  optionTitle: { fontSize: 17, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 4 },
  optionDesc: { fontSize: 13, color: '#7C8AA0', lineHeight: 18 },
  optionArrowText: { fontSize: 26, color: '#1FA35F', fontWeight: 'bold', marginLeft: 12 },
  cardDivider: { height: 1, backgroundColor: '#1E2A3A', marginHorizontal: 20 },
  tipsBox: { backgroundColor: '#141B29', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#1E2A3A' },
  tipsTitle: { fontSize: 14, fontWeight: 'bold', color: '#1FA35F', marginBottom: 12 },
  tipItem: { fontSize: 13, color: '#AEB9C9', lineHeight: 22 },

  // Camera
  cameraFrame: { flex: 1 },
  cameraTopBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 48,
    paddingHorizontal: 16,
    paddingBottom: 16,
    zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  cameraHint: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  backBtn: {
    width: 40, height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  backBtnText: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
  viewfinderContainer: {
    position: 'absolute',
    top: '25%', left: '15%', right: '15%', bottom: '25%',
  },
  corner: { position: 'absolute', width: 28, height: 28, borderColor: '#1FA35F', borderWidth: 3 },
  cornerTL: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0 },
  cornerTR: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0 },
  cornerBL: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0 },
  cornerBR: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0 },
  shutterRow: {
    position: 'absolute',
    bottom: 48,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  captureBtn: {
    width: 80, height: 80, borderRadius: 40,
    borderWidth: 4, borderColor: '#FFFFFF',
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  captureBtnInner: { width: 62, height: 62, borderRadius: 31, backgroundColor: '#FFFFFF' },

  // No camera fallback
  noCameraView: {
    flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32,
    backgroundColor: '#0F1520',
  },
  noCameraIcon: { fontSize: 56, marginBottom: 16 },
  noCameraTitle: { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 10 },
  noCameraDesc: { fontSize: 14, color: '#AEB9C9', textAlign: 'center', lineHeight: 20, marginBottom: 28 },
  noCameraBtn: {
    backgroundColor: '#1FA35F', borderRadius: 12,
    paddingVertical: 14, paddingHorizontal: 32,
  },
  noCameraBtnText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 },

  // Preview
  previewContainer: { flex: 1, position: 'relative' },
  previewImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,21,32,0.85)',
    justifyContent: 'center', alignItems: 'center',
  },
  loadingOverlayText: { color: '#FFFFFF', marginTop: 14, fontSize: 16, fontWeight: 'bold' },
  actionOverlayRow: {
    position: 'absolute', bottom: 40, left: 20, right: 20,
    flexDirection: 'row', justifyContent: 'space-between',
  },
  actionBtnCancel: {
    backgroundColor: 'rgba(20,27,41,0.7)',
    borderWidth: 1, borderColor: '#FFFFFF',
    borderRadius: 12, paddingVertical: 14, paddingHorizontal: 24,
    flex: 0.45, alignItems: 'center',
  },
  actionBtnCancelText: { color: '#FFFFFF', fontWeight: 'bold' },
  actionBtnAnalyze: {
    backgroundColor: '#1FA35F',
    borderRadius: 12, paddingVertical: 14, paddingHorizontal: 24,
    flex: 0.45, alignItems: 'center',
  },
  actionBtnAnalyzeText: { color: '#FFFFFF', fontWeight: 'bold' },
  resultBox: {
    position: 'absolute', bottom: 24, left: 16, right: 16,
    backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: '#E6EAE8',
    elevation: 4,
  },
  resultHeader: { fontSize: 11, fontWeight: 'bold', color: '#7C8AA0', textTransform: 'uppercase', marginBottom: 8 },
  commonName: { fontSize: 20, fontWeight: 'bold', color: '#2E3B52' },
  scientificName: { fontSize: 13, fontStyle: 'italic', color: '#7C8AA0', marginTop: 2, marginBottom: 6 },
  matchText: { fontSize: 13, color: '#1FA35F', fontWeight: 'bold', marginBottom: 16 },
  btnRow: { flexDirection: 'row', justifyContent: 'space-between' },
  detailsBtn: {
    backgroundColor: '#1FA35F', borderRadius: 10,
    paddingVertical: 10, paddingHorizontal: 16,
    flex: 0.58, alignItems: 'center',
  },
  detailsBtnText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 13 },
  resetBtn: {
    borderWidth: 1, borderColor: '#E6EAE8',
    borderRadius: 10, paddingVertical: 10, paddingHorizontal: 16,
    flex: 0.38, alignItems: 'center',
  },
  resetBtnText: { color: '#4E5D75', fontWeight: 'bold', fontSize: 13 },
});
