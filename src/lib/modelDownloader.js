// Model downloader – downloads and caches the TFLite model
import RNFS from 'react-native-fs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { InteractionManager } from 'react-native';

const MODEL_URL = 'https://iojtcxkhsadbuebjezoy.supabase.co/storage/v1/object/public/models/medicinal_plant_model.tflite';
const LOCAL_FILENAME = '/plant_model_v3.tflite';
// Minimum valid size (1 MB) – ensures the file is a proper TFLite model
const MIN_MODEL_SIZE_BYTES = 1 * 1024 * 1024;

/**
 * Download (or use cached) the TFLite model.
 *
 * @param {function} [onProgress] - Optional callback receiving
 *   { bytesWritten, contentLength, progress } where progress is 0-1.
 *   Called periodically during the download.
 * @returns {Promise<string>} Local filesystem path to the model file.
 */
export const downloadModel = async (onProgress) => {
  const localPath = RNFS.DocumentDirectoryPath + LOCAL_FILENAME;
  console.log('[ModelDownloader] Target path:', localPath);

  try {
    // Check if we already have a valid cached model
    const cached = await AsyncStorage.getItem('modelDownloaded');
    if (cached === 'true') {
      const exists = await RNFS.exists(localPath);
      if (exists) {
        const stat = await RNFS.stat(localPath);
        const size = Number(stat.size);
        if (size >= MIN_MODEL_SIZE_BYTES) {
          console.log('[ModelDownloader] Using cached model (' + size + ' bytes)');
          // Signal 100% immediately for cached models
          if (onProgress) {
            onProgress({ bytesWritten: size, contentLength: size, progress: 1 });
          }
          return localPath;
        }
      }
      // Cached flag was set but file is missing or too small – clear flag and re-download
      await AsyncStorage.removeItem('modelDownloaded');
    }

    // Wait for navigation/animations to finish before starting the heavy download
    await new Promise(resolve =>
      InteractionManager.runAfterInteractions(() => resolve()),
    );

    // Delete any existing corrupt/partial file
    const exists = await RNFS.exists(localPath);
    if (exists) {
      console.warn('[ModelDownloader] Removing existing file before re-download.');
      await RNFS.unlink(localPath);
    }

    console.log('[ModelDownloader] Downloading model from:', MODEL_URL);

    const downloadOptions = {
      fromUrl: MODEL_URL,
      toFile: localPath,
    };

    // Attach progress reporting if a callback was provided
    if (onProgress) {
      downloadOptions.begin = (res) => {
        console.log('[ModelDownloader] Download started, expected size:', res.contentLength, 'bytes');
        onProgress({ bytesWritten: 0, contentLength: res.contentLength, progress: 0 });
      };
      downloadOptions.progress = (res) => {
        const fraction = res.contentLength > 0
          ? res.bytesWritten / res.contentLength
          : 0;
        onProgress({
          bytesWritten: res.bytesWritten,
          contentLength: res.contentLength,
          progress: fraction,
        });
      };
      // Throttle progress events to ~250ms to avoid flooding the UI thread
      downloadOptions.progressInterval = 250;
      downloadOptions.progressDivider = 1;
    }

    const result = await RNFS.downloadFile(downloadOptions).promise;

    if (result.statusCode === 200) {
      // Verify downloaded file size
      const stat = await RNFS.stat(localPath);
      const fileSize = Number(stat.size);
      console.log('[ModelDownloader] Downloaded file size:', fileSize, 'bytes');

      if (fileSize < MIN_MODEL_SIZE_BYTES) {
        await RNFS.unlink(localPath);
        throw new Error(
          `Downloaded model file is too small (${fileSize} bytes). It may be corrupted or the URL is incorrect.`,
        );
      }

      // Mark as successfully cached
      await AsyncStorage.setItem('modelDownloaded', 'true');
      console.log('[ModelDownloader] Model downloaded and validated successfully.');
      // Signal completion
      if (onProgress) {
        onProgress({ bytesWritten: fileSize, contentLength: fileSize, progress: 1 });
      }
      return localPath;
    } else {
      // Clean up a failed download
      const existsNow = await RNFS.exists(localPath);
      if (existsNow) {
        await RNFS.unlink(localPath);
      }
      throw new Error(`Model download failed with HTTP status ${result.statusCode}`);
    }
  } catch (err) {
    console.error('[ModelDownloader] Error during model download or validation:', err);
    // Clear cache flag on failure so next attempt re-downloads
    await AsyncStorage.removeItem('modelDownloaded');
    throw err;
  }
};