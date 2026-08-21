import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import RNFS from 'react-native-fs';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Helper to decode Base64 to ArrayBuffer (required for Supabase Storage uploads in React Native)
const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function base64ToArrayBuffer(base64) {
  let bufferLength = base64.length * 0.75;
  const len = base64.length;
  let i;
  let p = 0;
  let encoded1, encoded2, encoded3, encoded4;

  if (base64[base64.length - 1] === '=') {
    bufferLength--;
    if (base64[base64.length - 2] === '=') {
      bufferLength--;
    }
  }

  const arrayBuffer = new ArrayBuffer(bufferLength);
  const bytes = new Uint8Array(arrayBuffer);

  for (i = 0; i < len; i += 4) {
    encoded1 = chars.indexOf(base64[i]);
    encoded2 = chars.indexOf(base64[i + 1]);
    encoded3 = chars.indexOf(base64[i + 2]);
    encoded4 = chars.indexOf(base64[i + 3]);

    bytes[p++] = (encoded1 << 2) | (encoded2 >> 4);
    bytes[p++] = ((encoded2 & 15) << 4) | (encoded3 >> 2);
    bytes[p++] = ((encoded3 & 3) << 6) | (encoded4 & 63);
  }

  return arrayBuffer;
}

/**
 * Uploads an image to Supabase Storage.
 * @param {string} fileUri Local URI of the file
 * @param {string} path Destination path including bucket, e.g., 'avatars/user-123.jpg'
 * @returns {Promise<string>} Public URL of the uploaded image
 */
export async function uploadImage(fileUri, path) {
  const isMock = SUPABASE_URL === 'SUPABASE_URL' || SUPABASE_ANON_KEY === 'SUPABASE_ANON_KEY';
  if (isMock) {
    console.warn('Supabase not configured, returning mock photo URL.');
    return fileUri;
  }

  try {
    const pathParts = path.split('/');
    const bucket = pathParts[0];
    const relativePath = pathParts.slice(1).join('/');

    // Read local file as base64
    const cleanUri = fileUri.replace('file://', '');
    const base64Data = await RNFS.readFile(cleanUri, 'base64');
    const arrayBuffer = base64ToArrayBuffer(base64Data);

    const { error } = await supabase.storage
      .from(bucket)
      .upload(relativePath, arrayBuffer, {
        contentType: 'image/jpeg',
        upsert: true,
      });

    if (error) throw error;

    // Get public URL
    const { data: urlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(relativePath);

    return urlData.publicUrl;
  } catch (err) {
    console.warn('Error uploading image to Supabase Storage:', err);
    throw err;
  }
}
