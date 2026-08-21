import React, {createContext, useContext, useState, useEffect, useCallback, useMemo} from 'react';
import { supabase } from '../lib/supabaseClient';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config';
import {useAuth} from './AuthContext';
import {fetchPlantDetails} from '../lib/plantDetailsApi';

const AppContext = createContext(null);

export function AppProvider({children}) {
  const {user} = useAuth();
  const [savedPlantIds, setSavedPlantIds] = useState(new Set());
  const [savedPlants, setSavedPlants] = useState([]);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [toasts, setToasts] = useState([]);

  // Check if Supabase URL is placeholder
  const useMock = useMemo(() => {
    return SUPABASE_URL === 'SUPABASE_URL' || SUPABASE_ANON_KEY === 'SUPABASE_ANON_KEY';
  }, []);

  const fetchSavedPlants = useCallback(async () => {
    if (!user || useMock) return;
    try {
      const { data, error } = await supabase
        .from('saved_plants')
        .select('plant_id')
        .eq('user_id', user.uid);
      if (error) throw error;
      if (data) {
        setSavedPlantIds(new Set(data.map((item) => item.plant_id)));
      }
    } catch (err) {
      console.warn('Failed to fetch saved plants from Supabase', err);
    }
  }, [user, useMock]);

  const fetchHistory = useCallback(async () => {
    if (!user || useMock) {
      setHistoryLoading(false);
      return;
    }
    try {
      const { data, error } = await supabase
        .from('history')
        .select('*')
        .eq('user_id', user.uid)
        .order('created_at', { ascending: false });
      if (error) throw error;
      if (data) {
        // Build a map: commonName (normalized) → image_url from plants table
        // We match by common_name since plant_id stored in history may be a label.
        const uniqueNames = Array.from(
          new Set(
            data
              .map(i => i.common_name)
              .filter(Boolean)
          )
        );

        // Fetch plant images for all unique plant names in one batch
        const plantResults = await Promise.all(
          uniqueNames.map(name => fetchPlantDetails(name))
        );
        const plantsMap = {}; // key: normalized common_name → image_url
        plantResults.forEach((p, idx) => {
          if (p && p.image_url) {
            const key = (uniqueNames[idx] || '').toLowerCase().replace(/[\s_]+/g, '');
            plantsMap[key] = p.image_url;
          }
        });

        setHistory(
          data.map((item) => {
            const nameKey = (item.common_name || '').toLowerCase().replace(/[\s_]+/g, '');
            return {
              historyId: item.id,
              plantId: item.plant_id,
              commonName: item.common_name,
              scientificName: item.scientific_name,
              // Prefer image from plants table; fall back to what was stored in history
              image: plantsMap[nameKey] || item.image || null,
              confidence: item.confidence ? parseFloat(item.confidence) : null,
              date: new Date(item.created_at).toISOString().slice(0, 10),
              time: new Date(item.created_at).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}),
              timestamp: new Date(item.created_at).getTime(),
            };
          })
        );
      }
    } catch (err) {
      console.warn('Failed to fetch scan history from Supabase', err);
    } finally {
      setHistoryLoading(false);
    }
  }, [user, useMock]);

  // Sync Saved Plants and History when user changes or on mount
  useEffect(() => {
    if (!user) {
      setHistory([]);
      return;
    }

    if (useMock) {
      console.warn('Supabase not configured — no data source available.');
      setHistory([]);
      setSavedPlantIds(new Set());
      setHistoryLoading(false);
      return;
    }

    setHistoryLoading(true);
    fetchSavedPlants();
    fetchHistory();

    // Set up Supabase Realtime subscriptions
    const savedPlantsChannel = supabase
      .channel('saved_plants_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'saved_plants', filter: `user_id=eq.${user.uid}` },
        () => {
          fetchSavedPlants();
        }
      )
      .subscribe();

    const historyChannel = supabase
      .channel('history_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'history', filter: `user_id=eq.${user.uid}` },
        () => {
          fetchHistory();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(savedPlantsChannel);
      supabase.removeChannel(historyChannel);
    };
  }, [user, useMock, fetchSavedPlants, fetchHistory]);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, {id, message, type}]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toggleSavedPlant = useCallback(async (plantId) => {
    if (!user) return;
    
    const isSaved = savedPlantIds.has(plantId);
    try {
      if (useMock) {
        setSavedPlantIds((prev) => {
          const next = new Set(prev);
          if (next.has(plantId)) {
            next.delete(plantId);
            addToast('Removed from saved plants', 'info');
          } else {
            next.add(plantId);
            addToast('Plant saved to your collection', 'success');
          }
          return next;
        });
      } else {
        if (isSaved) {
          const { error } = await supabase
            .from('saved_plants')
            .delete()
            .eq('user_id', user.uid)
            .eq('plant_id', plantId);
          if (error) throw error;
          setSavedPlantIds((prev) => {
            const next = new Set(prev);
            next.delete(plantId);
            return next;
          });
          addToast('Removed from saved plants', 'info');
        } else {
          const { error } = await supabase
            .from('saved_plants')
            .insert({
              user_id: user.uid,
              plant_id: plantId,
            });
          if (error) throw error;
          setSavedPlantIds((prev) => {
            const next = new Set(prev);
            next.add(plantId);
            return next;
          });
          addToast('Plant saved to your collection', 'success');
        }
      }
    } catch (err) {
      console.warn('Failed to toggle saved plant in Supabase', err);
      addToast('Error updating collection', 'error');
    }
  }, [user, savedPlantIds, useMock, addToast]);

  const isPlantSaved = useCallback((plantId) => savedPlantIds.has(plantId), [savedPlantIds]);

  // Fetch full plant details (name, image, etc.) for whatever is
  // currently saved, from YOUR OWN Supabase `plants` table — not mock data.
  useEffect(() => {
    let isMounted = true;

    const loadSavedPlantDetails = async () => {
      if (savedPlantIds.size === 0) {
        setSavedPlants([]);
        return;
      }

      const ids = Array.from(savedPlantIds);
      const results = await Promise.all(ids.map((id) => fetchPlantDetails(id)));

      if (!isMounted) return;

      const mapped = results
        .map((row, i) => {
          if (!row) {
            // Saved, but not yet in the plants table — still show
            // something rather than silently dropping it from the list.
            return { id: ids[i], commonName: ids[i] };
          }
          return {
            id: row.id,
            commonName: row.common_name,
            scientificName: row.scientific_name,
            image: row.image_url,
            description: row.description,
          };
        });

      setSavedPlants(mapped);
    };

    loadSavedPlantDetails();
    return () => { isMounted = false; };
  }, [savedPlantIds]);

  const deleteHistoryEntry = useCallback(async (historyId) => {
    if (!user) return;

    try {
      if (useMock) {
        setHistory((prev) => prev.filter((entry) => entry.historyId !== historyId));
        addToast('Removed from search history', 'info');
      } else {
        const { error } = await supabase
          .from('history')
          .delete()
          .eq('id', historyId)
          .eq('user_id', user.uid);
        if (error) throw error;
        setHistory((prev) => prev.filter((entry) => entry.historyId !== historyId));
        addToast('Removed from search history', 'info');
      }
    } catch (err) {
      console.warn('Failed to delete history from Supabase', err);
    }
  }, [user, useMock, addToast]);

  const addHistoryEntry = useCallback(async (entry) => {
    if (!user) return;

    const newEntry = {
      plantId: entry.plantId,
      commonName: entry.commonName,
      scientificName: entry.scientificName,
      image: entry.image,
      confidence: entry.confidence,
      date: new Date().toISOString().slice(0, 10),
      time: new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}),
      timestamp: Date.now(),
    };

    try {
      if (useMock) {
        setHistory((prev) => [
          {historyId: `hist-${Date.now()}`, ...newEntry},
          ...prev,
        ]);
      } else {
        const { data, error } = await supabase
          .from('history')
          .insert({
            user_id: user.uid,
            plant_id: entry.plantId,
            common_name: entry.commonName,
            scientific_name: entry.scientificName,
            image: entry.image,
            confidence: entry.confidence,
          })
          .select();
        if (error) throw error;
        if (data && data[0]) {
          const inserted = data[0];
          const mapped = {
            historyId: inserted.id,
            plantId: inserted.plant_id,
            commonName: inserted.common_name,
            scientificName: inserted.scientific_name,
            image: inserted.image || entry.image,
            confidence: inserted.confidence ? parseFloat(inserted.confidence) : null,
            date: new Date(inserted.created_at).toISOString().slice(0, 10),
            time: new Date(inserted.created_at).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}),
            timestamp: new Date(inserted.created_at).getTime(),
          };
          setHistory((prev) => [mapped, ...prev]);
        } else {
          fetchHistory();
        }
      }
    } catch (err) {
      console.warn('Failed to add scan history to Supabase', err);
    }
  }, [user, useMock, fetchHistory]);

  const value = useMemo(() => ({
    savedPlants,
    isPlantSaved,
    toggleSavedPlant,
    history,
    historyLoading,
    fetchHistory,
    deleteHistoryEntry,
    addHistoryEntry,
    toasts,
    addToast,
    removeToast,
  }), [
    savedPlants,
    isPlantSaved,
    toggleSavedPlant,
    history,
    historyLoading,
    fetchHistory,
    deleteHistoryEntry,
    addHistoryEntry,
    toasts,
    addToast,
    removeToast,
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within an AppProvider');
  return ctx;
};

export default AppContext;
