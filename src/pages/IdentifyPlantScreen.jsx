import React, { useState, useRef, useEffect, useCallback } from 'react';
import {useTheme} from '../context/ThemeContext';
import {useLanguage} from '../context/LanguageContext';
import { loadTensorflowModel } from 'react-native-fast-tflite';
import { downloadModel } from '../lib/modelDownloader';
import jpeg from 'jpeg-js';
import { Buffer } from 'buffer';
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
  Animated,
} from 'react-native';
import { Camera, useCameraDevice } from 'react-native-vision-camera';
import { launchImageLibrary } from 'react-native-image-picker';
import ImageResizer from 'react-native-image-resizer';
import RNFS from 'react-native-fs';
import { useApp } from '../context/AppContext';
import { fetchPlantDetails } from '../lib/plantDetailsApi';

// ── MODEL CONFIG ─────────────────────────────────────────────────────────────
// ⚠️ CONFIRM these two values match how your model was actually trained.
// Getting either one wrong won't crash the app, but WILL make predictions
// silently wrong (confident-looking, but incorrect).

// Must match the input size your model expects (check your Keras model's
// input_shape, e.g. (224, 224, 3) means INPUT_SIZE = 224).
const INPUT_SIZE = 224;

// Must be in the EXACT same order as the classes your model outputs.
// 41 classes — verified against training class_indices (flow_from_directory, alphabetical).
const LABELS = [
  'Aloevera',        // 0
  'Amla',            // 1
  'Amruta_Balli',    // 2
  'Arali',           // 3
  'Ashoka',          // 4
  'Ashwagandha',     // 5
  'Avacado',         // 6
  'Bamboo',          // 7
  'Basale',          // 8
  'Betel',           // 9
  'Betel_Nut',       // 10
  'Brahmi',          // 11
  'Castor',          // 12
  'Curry_Leaf',      // 13
  'Doddapatre',      // 14
  'Ekka',            // 15
  'Ganike',          // 16
  'Gauva',           // 17  (was 'Gauya' — typo fixed)
  'Geranium',        // 18
  'Henna',           // 19
  'Hibiscus',        // 20
  'Honge',           // 21
  'Insulin',         // 22
  'Jasmine',         // 23
  'Lemon',           // 24
  'Lemon_grass',     // 25
  'Mango',           // 26
  'Mint',            // 27
  'Nagadali',        // 28  (was 'Nagadaali' — typo fixed)
  'Neem',            // 29
  'Nithyapushpa',    // 30
  'Nooni',           // 31
  'Pappaya',         // 32
  'Pepper',          // 33
  'Pomegranate',     // 34
  'Raktachandini',   // 35
  'Rose',            // 36
  'Sapota',          // 37
  'Tulasi',          // 38
  'Unknown',         // 39 — model's explicit "not a known plant" class
  'Wood_sorel',      // 40
];

// Index of the model's built-in "not a known medicinal plant" class.
const UNKNOWN_CLASS_INDEX = 39;

// Confidence thresholds — must match the Python inference script exactly.
const CONFIDENCE_LOW  = 50.0;  // below this → not a medicinal plant
const CONFIDENCE_HIGH = 65.0;  // at or above this → show plant name

// Screen modes
const MODES = {
  OPTIONS: 'options',   // Initial selection screen
  CAMERA: 'camera',     // Live camera feed
  PREVIEW: 'preview',   // Captured / selected image preview
};

export default function IdentifyPlantScreen({ navigation }) {
  const {colors} = useTheme();
  const {t} = useLanguage();
  const styles = makeStyles(colors);
  const { addHistoryEntry, addToast } = useApp();

  const [mode, setMode] = useState(MODES.OPTIONS);
  const [cameraPermission, setCameraPermission] = useState(null); // 'granted' | 'denied' | 'restricted' | null
  const [photoPath, setPhotoPath] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  // Real TFLite model state
  const [model, setModel] = useState(null);
  const [modelReady, setModelReady] = useState(false);
  const [modelError, setModelError] = useState(null);

  // Download progress tracking
  const [downloadProgress, setDownloadProgress] = useState(null); // null = not started, { progress, bytesWritten, contentLength }
  const [isDownloading, setIsDownloading] = useState(false);
  const progressAnim = useRef(new Animated.Value(0)).current;

  const cameraRef = useRef(null);

  // Vision Camera v3 API: useCameraDevice('back')
  const device = useCameraDevice('back');

  useEffect(() => {
    checkCameraPermission();
  }, []);

  // Progress callback for model download
  const handleDownloadProgress = useCallback(({ bytesWritten, contentLength, progress }) => {
    setDownloadProgress({ bytesWritten, contentLength, progress });
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [progressAnim]);

  // Download (if needed) and load the TFLite model once, when the screen mounts.
  useEffect(() => {
    let isMounted = true;

    const setupModel = async () => {
      try {
        if (isMounted) setIsDownloading(true);
        const localPath = await downloadModel(handleDownloadProgress);
        // Model file is on disk; now load it into memory
        if (isMounted) {
          setDownloadProgress({ bytesWritten: 0, contentLength: 0, progress: 1 });
        }
        const loadedModel = await loadTensorflowModel({ url: 'file://' + localPath });
        if (isMounted) {
          setModel(loadedModel);
          setModelReady(true);
          setIsDownloading(false);
        }
      } catch (err) {
        console.error('Failed to load plant identification model:', err);
        if (isMounted) {
          setModelError(err?.message || 'Failed to load model.');
          setIsDownloading(false);
        }
      }
    };

    setupModel();
    return () => {
      isMounted = false;
    };
  }, [handleDownloadProgress]);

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

  // ─── Preprocess: already-224×224 JPEG → normalised [0,1] tensor ─────────────
  // By the time this is called, the image has already been natively resized
  // to INPUT_SIZE × INPUT_SIZE by ImageResizer (bilinear, same as Python PIL).
  // Pixels are divided by 255 to match the Python inference script:
  //   image = image / 255.0   (prepare_image in model code)
  const imageToTensor = async (uri) => {
    const base64 = await RNFS.readFile(uri.replace('file://', ''), 'base64');
    const buffer = Buffer.from(base64, 'base64');
    const rawImage = jpeg.decode(buffer, { useTArray: true }); // RGBA Uint8Array
    const { data, width, height } = rawImage;

    console.log(`[imageToTensor] Reading ${width}x${height} pixels, normalising to [0,1]`);

    const totalPixels = width * height;
    const floatArray = new Float32Array(totalPixels * 3);

    for (let i = 0; i < totalPixels; i++) {
      const srcIndex = i * 4;  // RGBA stride
      const dstIndex = i * 3;  // RGB stride
      floatArray[dstIndex]     = data[srcIndex]     / 255.0;  // R → [0,1]
      floatArray[dstIndex + 1] = data[srcIndex + 1] / 255.0;  // G → [0,1]
      floatArray[dstIndex + 2] = data[srcIndex + 2] / 255.0;  // B → [0,1]
    }

    return floatArray;
  };

  // ─── Analyze Image ───────────────────────────────────────────────────────────
  const analyzeImage = async () => {
    if (!photoPath) return;

    if (!modelReady || !model) {
      Alert.alert(
        'Model Not Ready',
        modelError
          ? 'The identification model failed to load. Please check your connection and restart the app.'
          : 'The identification model is still loading. Please wait a moment and try again.',
      );
      return;
    }

    setAnalyzing(true);
    try {
      // Step 1: Resize the original photo to exactly INPUT_SIZE × INPUT_SIZE
      // using the native ImageResizer (bilinear interpolation — same algorithm
      // as Python PIL's Image.BILINEAR used during training). Quality 100 keeps
      // JPEG artifacts minimal; JPEG is used because jpeg-js can only decode JPEG.
      const resized = await ImageResizer.createResizedImage(
        photoPath,
        INPUT_SIZE,   // exact target width
        INPUT_SIZE,   // exact target height
        'JPEG',
        100,          // max quality — minimise compression artefacts
        0,            // no rotation
        undefined,    // default output directory
        false,        // do not keep metadata
        { mode: 'stretch' }, // fill full 224×224, same as Keras resize_images
      );

      // Step 2: Read the pixels from the already-correct-size JPEG — no JS sampling.
      const inputTensor = await imageToTensor(resized.uri);

      // Run real inference
      const outputs = model.runSync([inputTensor]);
      const probabilities = outputs[0]; // Float32Array, one probability per class

      // ── DIAGNOSTICS ───────────────────────────────────────────────────────
      console.log('[Model] Output tensor length:', probabilities.length);
      // Top-5 for quick debugging — remove once model is confirmed working
      const _indexed = Array.from(probabilities).map((score, idx) => ({ score, idx }));
      _indexed.sort((a, b) => b.score - a.score);
      _indexed.slice(0, 5).forEach(({ score, idx }) => {
        console.log(`  [${idx}] ${LABELS[idx] ?? '(out of range)'} → ${(score * 100).toFixed(2)}%`);
      });
      // ── END DIAGNOSTICS ───────────────────────────────────────────────────

      // Find the highest-confidence class (argmax)
      let bestIndex = 0;
      let bestScore = probabilities[0];
      for (let i = 1; i < probabilities.length; i++) {
        if (probabilities[i] > bestScore) {
          bestScore = probabilities[i];
          bestIndex = i;
        }
      }

      const predictedLabel = LABELS[bestIndex] ?? 'unknown';
      const confidence = Math.round(bestScore * 100 * 100) / 100;

      console.log(`[Model] Top prediction: [${bestIndex}] ${predictedLabel} @ ${confidence}%`);

      // ── Tier 1: model's explicit Unknown class ────────────────────────────
      // Matches Python: if top_name == UNKNOWN_CLASS → "invalid_image"
      if (bestIndex === UNKNOWN_CLASS_INDEX) {
        setResult({ id: null, commonName: 'Invalid Image', scientificName: 'Not a plant image', image: null, confidence, isUnknown: true });
        addToast('This does not appear to be a plant image. Try again.', 'info');
        return;
      }

      // ── Tier 2: confidence < 50% → not a medicinal plant ─────────────────
      // Matches Python: if confidence < LOW_CONFIDENCE → "not_medicinal"
      if (confidence < CONFIDENCE_LOW) {
        setResult({ id: null, commonName: 'Not a Medicinal Plant', scientificName: `${confidence.toFixed(1)}% confidence`, image: null, confidence, isUnknown: true });
        addToast('Plant not recognized as medicinal. Try a clearer photo.', 'info');
        return;
      }

      // ── Tier 3: 50% ≤ confidence < 65% → medicinal but name uncertain ────
      // Matches Python: if confidence < HIGH_CONFIDENCE → medicinal, plant_name=None
      if (confidence < CONFIDENCE_HIGH) {
        setResult({ id: null, commonName: 'Medicinal Plant Detected', scientificName: 'Confidence too low to name — try a closer photo', image: null, confidence, isUnknown: true });
        addToast('Medicinal plant detected but confidence is low.', 'info');
        return;
      }

      // ── Tier 4: confidence ≥ 65% → look up named plant ───────────────────
      // Matches Python: result="medicinal", plant_name=top_name
      const dbPlant = await fetchPlantDetails(predictedLabel);

      const prediction = dbPlant
        ? {
          id: dbPlant.id,
          commonName: dbPlant.common_name,
          scientificName: dbPlant.scientific_name,
          family: dbPlant.family,
          image: dbPlant.image_url,
          description: dbPlant.description,
          benefits: dbPlant.benefits,
          traditionalUses: dbPlant.traditional_uses,
          dosage: dbPlant.dosage,
          preparationMethods: dbPlant.preparation_methods,
          safety: dbPlant.safety,
          confidence,
        }
        : {
          // Recognized plant class but not yet in the Supabase plants table.
          id: predictedLabel,
          commonName: predictedLabel,
          scientificName: '',
          image: null,
          confidence,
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

  // ─── Helper: format bytes to human-readable string ─────────────────────────
  const formatBytes = (bytes) => {
    if (!bytes || bytes === 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return (bytes / Math.pow(1024, i)).toFixed(1) + ' ' + units[i];
  };

  // Is the model still downloading (not cached, actively fetching)?
  const showDownloadOverlay = isDownloading && !modelReady && !modelError;

  // ─── Render: Options Hub ─────────────────────────────────────────────────────
  if (mode === MODES.OPTIONS) {
    const progressPercent = downloadProgress
      ? Math.round(downloadProgress.progress * 100)
      : 0;
    const progressBarWidth = progressAnim.interpolate({
      inputRange: [0, 1],
      outputRange: ['0%', '100%'],
    });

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
          {modelError && (
            <Text style={styles.modelStatusErrorText}>
              Model failed to load. Check your connection and reopen this screen.
            </Text>
          )}
        </View>

        {/* ── Model Download Progress Overlay ──────────────────────────── */}
        {showDownloadOverlay && (
          <View style={styles.downloadCard}>
            <View style={styles.downloadCardHeader}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.downloadCardTitle}>
                {progressPercent >= 100
                  ? 'Loading model…'
                  : 'Downloading AI Model'}
              </Text>
            </View>
            <Text style={styles.downloadCardSubtitle}>
              {progressPercent >= 100
                ? 'Preparing the model for inference…'
                : 'Required for plant identification. This only happens once.'}
            </Text>

            {/* Progress bar */}
            <View style={styles.progressBarTrack}>
              <Animated.View
                style={[
                  styles.progressBarFill,
                  { width: progressBarWidth },
                ]}
              />
            </View>

            {/* Stats row */}
            <View style={styles.progressStatsRow}>
              <Text style={styles.progressPercentText}>{progressPercent}%</Text>
              {downloadProgress && downloadProgress.contentLength > 0 && (
                <Text style={styles.progressSizeText}>
                  {formatBytes(downloadProgress.bytesWritten)} / {formatBytes(downloadProgress.contentLength)}
                </Text>
              )}
            </View>
          </View>
        )}

        <View style={[styles.optionCardsContainer, showDownloadOverlay && styles.cardsDisabled]}>
          {/* Take Photo */}
          <TouchableOpacity
            style={styles.optionCard}
            onPress={handleOpenCamera}
            activeOpacity={0.85}
            disabled={showDownloadOverlay}>
            <View style={[styles.optionIconBg, { backgroundColor: colors.primaryLight }, showDownloadOverlay && { opacity: 0.4 }]}>
              <Text style={styles.optionIcon}>📷</Text>
            </View>
            <View style={styles.optionTextBlock}>
              <Text style={[styles.optionTitle, showDownloadOverlay && { color: colors.textSecondary }]}>Take Photo</Text>
              <Text style={styles.optionDesc}>
                Open your camera to capture a live photo of the plant.
              </Text>
            </View>
            <Text style={[styles.optionArrowText, showDownloadOverlay && { color: colors.textSecondary }]}>›</Text>
          </TouchableOpacity>

          <View style={styles.cardDivider} />

          {/* Upload Image */}
          <TouchableOpacity
            style={styles.optionCard}
            onPress={handleUploadImage}
            activeOpacity={0.85}
            disabled={showDownloadOverlay}>
            <View style={[styles.optionIconBg, { backgroundColor: colors.surfaceSecondary }, showDownloadOverlay && { opacity: 0.4 }]}>
              <Text style={styles.optionIcon}>🖼️</Text>
            </View>
            <View style={styles.optionTextBlock}>
              <Text style={[styles.optionTitle, showDownloadOverlay && { color: colors.textSecondary }]}>Upload Image</Text>
              <Text style={styles.optionDesc}>
                Select an existing photo from your device gallery.
              </Text>
            </View>
            <Text style={[styles.optionArrowText, showDownloadOverlay && { color: colors.textSecondary }]}>›</Text>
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
            <ActivityIndicator size="large" color={colors.primary} />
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
                onPress={() => navigation.navigate('PlantDetails', { id: result.id, plant: result })}>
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

const makeStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  // Options
  optionsContent: { paddingHorizontal: 20, paddingTop: 32, paddingBottom: 40 },
  headerSection: { alignItems: 'center', marginBottom: 36 },
  headerEmoji: { fontSize: 52, marginBottom: 12 },
  headerTitle: { fontSize: 26, fontWeight: 'bold', color: colors.text, marginBottom: 10 },
  headerSubtitle: { fontSize: 14, color: colors.placeholder, textAlign: 'center', lineHeight: 20, paddingHorizontal: 12 },
  modelStatusErrorText: { fontSize: 12, color: colors.danger, marginTop: 10, fontWeight: '600' },

  // Download progress card
  downloadCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#1A3A2A',
    elevation: 6,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  downloadCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  downloadCardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
    marginLeft: 10,
  },
  downloadCardSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 16,
    lineHeight: 17,
  },
  progressBarTrack: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 4,
  },
  progressStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressPercentText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.primary,
  },
  progressSizeText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  cardsDisabled: {
    opacity: 0.45,
  },
  optionCardsContainer: {
    backgroundColor: colors.card,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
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
  optionTitle: { fontSize: 17, fontWeight: 'bold', color: colors.text, marginBottom: 4 },
  optionDesc: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
  optionArrowText: { fontSize: 26, color: colors.primary, fontWeight: 'bold', marginLeft: 12 },
  cardDivider: { height: 1, backgroundColor: colors.border, marginHorizontal: 20 },
  tipsBox: { backgroundColor: colors.card, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.border },
  tipsTitle: { fontSize: 14, fontWeight: 'bold', color: colors.primary, marginBottom: 12 },
  tipItem: { fontSize: 13, color: colors.placeholder, lineHeight: 22 },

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
  corner: { position: 'absolute', width: 28, height: 28, borderColor: colors.primary, borderWidth: 3 },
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
    backgroundColor: colors.background,
  },
  noCameraIcon: { fontSize: 56, marginBottom: 16 },
  noCameraTitle: { fontSize: 20, fontWeight: 'bold', color: colors.text, marginBottom: 10 },
  noCameraDesc: { fontSize: 14, color: colors.placeholder, textAlign: 'center', lineHeight: 20, marginBottom: 28 },
  noCameraBtn: {
    backgroundColor: colors.primary, borderRadius: 12,
    paddingVertical: 14, paddingHorizontal: 32,
  },
  noCameraBtnText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 },

  // Preview
  previewContainer: { flex: 1, position: 'relative' },
  previewImg: { width: '100%', height: '100%', resizeMode: 'contain', backgroundColor: colors.background },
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
    backgroundColor: colors.primary,
    borderRadius: 12, paddingVertical: 14, paddingHorizontal: 24,
    flex: 0.45, alignItems: 'center',
  },
  actionBtnAnalyzeText: { color: '#FFFFFF', fontWeight: 'bold' },
  resultBox: {
    position: 'absolute', bottom: 24, left: 16, right: 16,
    backgroundColor: colors.surface, borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: colors.border,
    elevation: 4,
  },
  resultHeader: { fontSize: 11, fontWeight: 'bold', color: colors.textMuted, textTransform: 'uppercase', marginBottom: 8 },
  commonName: { fontSize: 20, fontWeight: 'bold', color: colors.text },
  scientificName: { fontSize: 13, fontStyle: 'italic', color: colors.textMuted, marginTop: 2, marginBottom: 6 },
  matchText: { fontSize: 13, color: colors.primary, fontWeight: 'bold', marginBottom: 16 },
  btnRow: { flexDirection: 'row', justifyContent: 'space-between' },
  detailsBtn: {
    backgroundColor: colors.primary, borderRadius: 10,
    paddingVertical: 10, paddingHorizontal: 16,
    flex: 0.58, alignItems: 'center',
  },
  detailsBtnText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 13 },
  resetBtn: {
    borderWidth: 1, borderColor: colors.border,
    borderRadius: 10, paddingVertical: 10, paddingHorizontal: 16,
    flex: 0.38, alignItems: 'center',
  },
  resetBtnText: { color: colors.textSecondary, fontWeight: 'bold', fontSize: 13 },
});
