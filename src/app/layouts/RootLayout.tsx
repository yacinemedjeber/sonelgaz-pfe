import React from 'react';
import { Outlet } from 'react-router';
import { ThemeProvider } from '../contexts/ThemeContext';
import { LanguageProvider } from '../contexts/LanguageContext';
import { ServiceProvider } from '../contexts/ServiceContext';
import { DateRangeProvider } from '../contexts/DateRangeContext';
import { AuthProvider } from '../contexts/AuthContext';
import { MeterProvider } from '../contexts/MeterContext';

export function RootLayout() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <ServiceProvider>
          <DateRangeProvider>
            <AuthProvider>
              <MeterProvider>
                <Outlet />
              </MeterProvider>
            </AuthProvider>
          </DateRangeProvider>
        </ServiceProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}