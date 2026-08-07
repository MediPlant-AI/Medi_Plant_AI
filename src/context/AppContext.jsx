import React, {createContext, useContext, useState, useEffect, useCallback, useMemo} from 'react';
import firestore from '@react-native-firebase/firestore';
import {useAuth} from './AuthContext';
import {mockPlants} from '../data/mockPlants';

const AppContext = createContext(null);

export function AppProvider({children}) {
  const {user} = useAuth();
  const [savedPlantIds, setSavedPlantIds] = useState(new Set(['neem-002', 'aloevera-003']));
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [toasts, setToasts] = useState([]);

  // Check if Firebase Firestore is available
  const [useMock, setUseMock] = useState(false);

  // Sync Saved Plants and History from Firestore when user changes
  useEffect(() => {
    if (!user) {
      setHistory([]);
      return;
    }

    try {
      setHistoryLoading(true);

      // Listen to saved plants IDs
      const savedUnsubscribe = firestore()
        .collection('users')
        .doc(user.uid)
        .collection('saved')
        .onSnapshot((querySnapshot) => {
          const ids = new Set();
          querySnapshot.forEach((doc) => {
            ids.add(doc.id);
          });
          setSavedPlantIds(ids);
        }, (err) => {
          console.warn('Firestore saved plants subscription failed, falling back to mock.', err);
          setUseMock(true);
        });

      // Listen to scan history
      const historyUnsubscribe = firestore()
        .collection('users')
        .doc(user.uid)
        .collection('history')
        .orderBy('timestamp', 'desc')
        .onSnapshot((querySnapshot) => {
          const list = [];
          querySnapshot.forEach((doc) => {
            list.push({historyId: doc.id, ...doc.data()});
          });
          setHistory(list);
          setHistoryLoading(false);
        }, (err) => {
          console.warn('Firestore history subscription failed, falling back to mock.', err);
          setUseMock(true);
          // Set mock history
          const mockHist = mockPlants.slice(0, 3).map((plant, index) => ({
            historyId: `hist-${plant.id}`,
            plantId: plant.id,
            commonName: plant.commonName,
            scientificName: plant.scientificName,
            image: plant.image,
            confidence: plant.confidence,
            date: `2026-07-${18 - index * 3}`,
            time: `09:${15 + index * 5} AM`,
          }));
          setHistory(mockHist);
          setHistoryLoading(false);
        });

      return () => {
        savedUnsubscribe();
        historyUnsubscribe();
      };
    } catch (err) {
      console.warn('Firestore not configured or unavailable, using mock states.', err);
      setUseMock(true);
      // Load mock history
      const mockHist = mockPlants.slice(0, 3).map((plant, index) => ({
        historyId: `hist-${plant.id}`,
        plantId: plant.id,
        commonName: plant.commonName,
        scientificName: plant.scientificName,
        image: plant.image,
        confidence: plant.confidence,
        date: `2026-07-${18 - index * 3}`,
        time: `09:${15 + index * 5} AM`,
      }));
      setHistory(mockHist);
      setHistoryLoading(false);
    }
  }, [user]);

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
        const docRef = firestore()
          .collection('users')
          .doc(user.uid)
          .collection('saved')
          .doc(plantId);

        if (isSaved) {
          await docRef.delete();
          addToast('Removed from saved plants', 'info');
        } else {
          await docRef.set({
            savedAt: firestore.FieldValue.serverTimestamp(),
          });
          addToast('Plant saved to your collection', 'success');
        }
      }
    } catch (err) {
      console.warn('Failed to toggle saved plant in Firestore', err);
      addToast('Error updating collection', 'error');
    }
  }, [user, savedPlantIds, useMock, addToast]);

  const isPlantSaved = useCallback((plantId) => savedPlantIds.has(plantId), [savedPlantIds]);

  const savedPlants = useMemo(() => {
    return mockPlants.filter((plant) => savedPlantIds.has(plant.id));
  }, [savedPlantIds]);

  const deleteHistoryEntry = useCallback(async (historyId) => {
    if (!user) return;

    try {
      if (useMock) {
        setHistory((prev) => prev.filter((entry) => entry.historyId !== historyId));
        addToast('Removed from search history', 'info');
      } else {
        await firestore()
          .collection('users')
          .doc(user.uid)
          .collection('history')
          .doc(historyId)
          .delete();
        addToast('Removed from search history', 'info');
      }
    } catch (err) {
      console.warn('Failed to delete history from Firestore', err);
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
        await firestore()
          .collection('users')
          .doc(user.uid)
          .collection('history')
          .add(newEntry);
      }
    } catch (err) {
      console.warn('Failed to add scan history to Firestore', err);
    }
  }, [user, useMock]);

  const value = useMemo(() => ({
    savedPlants,
    isPlantSaved,
    toggleSavedPlant,
    history,
    historyLoading,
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
