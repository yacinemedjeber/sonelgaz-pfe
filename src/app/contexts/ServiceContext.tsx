import React, { createContext, useContext, useState, ReactNode } from 'react';

export type ServiceType = 'electricity' | 'gas';

interface ServiceContextType {
  serviceType: ServiceType;
  setServiceType: (type: ServiceType) => void;
  getUnit: () => string;
  getUnitAr: () => string;
}

const ServiceContext = createContext<ServiceContextType | undefined>(undefined);

export function ServiceProvider({ children }: { children: ReactNode }) {
  const [serviceType, setServiceType] = useState<ServiceType>('electricity');

  const getUnit = () => {
    return serviceType === 'electricity' ? 'kWh' : 'Th';
  };

  const getUnitAr = () => {
    return serviceType === 'electricity' ? 'كيلووات ساعة' : 'ثيرم';
  };

  return (
    <ServiceContext.Provider
      value={{
        serviceType,
        setServiceType,
        getUnit,
        getUnitAr,
      }}
    >
      {children}
    </ServiceContext.Provider>
  );
}

export function useService() {
  const context = useContext(ServiceContext);
  if (context === undefined) {
    throw new Error('useService must be used within a ServiceProvider');
  }
  return context;
}