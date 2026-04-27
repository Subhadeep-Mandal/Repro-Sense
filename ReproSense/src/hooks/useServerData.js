// hooks/useServerData.js
import { useState, useEffect, useCallback, useRef } from 'react';
import { getGeoVisionData, getCrimeDetectorData } from '../utils/mockData';

// Simulates fetching from GeoVision server (default: 2s interval)
export function useGeoVision(intervalMs = 2000) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('CONNECTING');

  const fetchData = useCallback(() => {
    // Simulate network latency
    setTimeout(() => {
      const d = getGeoVisionData();
      setData(d);
      setLastUpdate(Date.now());
      setLoading(false);
      setConnectionStatus('LIVE');
    }, Math.random() * 100 + 30);
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, intervalMs);
    return () => clearInterval(interval);
  }, [fetchData, intervalMs]);

  return { data, loading, lastUpdate, connectionStatus };
}

// Simulates fetching from CrimeDetector server (default: 3s interval)
export function useCrimeDetector(intervalMs = 3000) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('CONNECTING');
  const [newAlerts, setNewAlerts] = useState([]);
  const prevIncidentCount = useRef(0);

  const fetchData = useCallback(() => {
    setTimeout(() => {
      const d = getCrimeDetectorData();
      setData(prev => {
        // Detect new incidents
        if (prev && d.incidents.length !== prevIncidentCount.current) {
          const newest = d.incidents.slice(0, 1);
          setNewAlerts(a => [...newest, ...a].slice(0, 20));
        }
        prevIncidentCount.current = d.incidents.length;
        return d;
      });
      setLastUpdate(Date.now());
      setLoading(false);
      setConnectionStatus('LIVE');
    }, Math.random() * 80 + 20);
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, intervalMs);
    return () => clearInterval(interval);
  }, [fetchData, intervalMs]);

  const dismissAlert = useCallback((id) => {
    setNewAlerts(a => a.filter(x => x.id !== id));
  }, []);

  return { data, loading, lastUpdate, connectionStatus, newAlerts, dismissAlert };
}

// System clock
export function useSystemClock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return time;
}
