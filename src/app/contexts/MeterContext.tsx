import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from './AuthContext';

interface Meter {
  id: string;
  user_id: string;
  meterNumber: string;
  customerNumber: string;
  serviceType: 'electricity' | 'gas';
  isVerified: boolean;
  last_bill_date: string | null;
}

interface MeterContextType {
  activeMeter: Meter | null;
  setActiveMeter: (meter: Meter | null) => void;
  meters: Meter[];
  refreshMeters: () => Promise<void>;
  isLoading: boolean;
}

const MeterContext = createContext<MeterContextType | undefined>(undefined);

const API_BASE = import.meta.env.BASE_URL + 'api';

export function MeterProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [meters, setMeters] = useState<Meter[]>([]);
  const [activeMeter, setActiveMeter] = useState<Meter | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const refreshMeters = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE}/meters.php?action=list&userId=${user.id}`);
      const data = await response.json();
      if (data.success) {
        setMeters(data.meters);
        
        // Restore active meter from local storage or pick first one
        const storedMeterId = localStorage.getItem('sonelgaz_active_meter_id');
        const storedMeter = storedMeterId 
          ? data.meters.find((m: Meter) => String(m.id) === String(storedMeterId))
          : null;
        
        if (storedMeter) {
          setActiveMeter(storedMeter);
        } else if (data.meters.length > 0) {
          setActiveMeter(data.meters[0]);
          localStorage.setItem('sonelgaz_active_meter_id', String(data.meters[0].id));
        }
      }
    } catch (error) {
      console.error('Failed to fetch meters', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      refreshMeters();
      // Also trigger billing check on login/mount
      fetch(`${API_BASE}/billing.php?action=checkAndGenerate&userId=${user.id}`)
        .then(res => res.json())
        .then(data => {
            if (data.billsGenerated > 0) {
                console.log(`Generated ${data.billsGenerated} new bills`);
            }
        })
        .catch(err => console.error('Billing check failed', err));
    } else {
      setMeters([]);
      setActiveMeter(null);
    }
  }, [user]);

  const handleSetActiveMeter = (meter: Meter | null) => {
    setActiveMeter(meter);
    if (meter) {
      localStorage.setItem('sonelgaz_active_meter_id', meter.id);
    } else {
      localStorage.removeItem('sonelgaz_active_meter_id');
    }
  };

  return (
    <MeterContext.Provider value={{ activeMeter, setActiveMeter: handleSetActiveMeter, meters, refreshMeters, isLoading }}>
      {children}
    </MeterContext.Provider>
  );
}

export function useMeters() {
  const context = useContext(MeterContext);
  if (context === undefined) {
    throw new Error('useMeters must be used within a MeterProvider');
  }
  return context;
}
