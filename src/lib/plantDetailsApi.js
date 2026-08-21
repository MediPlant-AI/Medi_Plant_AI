import { supabase } from './supabaseClient';

// Same normalization used elsewhere in the app, so "Aloevera" (model
// label) and "Aloe Vera" (any differently-formatted id) still match.
const normalize = (str) => (str || '').toLowerCase().replace(/[\s_]+/g, '');

/**
 * Fetches full plant details from YOUR OWN Supabase `plants` table.
 * Returns null if not found or on error, so the screen can gracefully
 * fall back to a "details coming soon" state.
 */
export const fetchPlantDetails = async (label) => {
  if (!label) return null;

  try {
    // Try an exact id match first (fastest, uses the primary key index).
    const { data: exactMatch, error: exactErr } = await supabase
      .from('plants')
      .select('*')
      .eq('id', label)
      .maybeSingle();

    if (exactMatch) return exactMatch;

    // Fall back to a normalized scan if the exact id didn't match
    // (handles minor formatting differences).
    const { data: allPlants, error: allErr } = await supabase
      .from('plants')
      .select('*');

    if (allErr || !allPlants) {
      console.warn('Failed to fetch plants table:', allErr);
      return null;
    }

    const normalizedLabel = normalize(label);
    const found = allPlants.find(
      (p) => normalize(p.id) === normalizedLabel || normalize(p.common_name) === normalizedLabel,
    );

    return found || null;
  } catch (err) {
    console.warn('fetchPlantDetails error:', err);
    return null;
  }
};
