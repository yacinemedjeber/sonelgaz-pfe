import React from 'react';
import sonelgazLogo from 'figma:asset/8d23fcaaf1effb50f6057f1faa5ce187dc18596f.png';

interface SonelgazLogoProps {
  className?: string;
  variant?: 'full' | 'icon';
}

export function SonelgazLogo({ className = '', variant = 'full' }: SonelgazLogoProps) {
  // The uploaded Sonelgaz logo is square with proper branding
  // Using object-fit: contain to maintain aspect ratio and prevent distortion
  // Added rounded corners (12px) to match the design system
  
  return (
    <img
      src={sonelgazLogo}
      alt="Sonelgaz"
      className={className}
      style={{
        objectFit: 'contain',
        maxWidth: '100%',
        height: 'auto',
        borderRadius: '12px'
      }}
    />
  );
}