import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface VantaBackgroundProps {
  className?: string;
  children?: React.ReactNode;
}

export const VantaBackground: React.FC<VantaBackgroundProps> = ({ className = '', children }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let vantaEffect: any = null;
    let mounted = true;

    const initVanta = async () => {
      try {
        const VANTA = await import('vanta/dist/vanta.fog.min');
        const FOG = VANTA.default || (window as any).VANTA?.FOG;
        if (mounted && containerRef.current && typeof FOG === 'function') {
          vantaEffect = FOG({
            el: containerRef.current,
            THREE,
            mouseControls: true,
            touchControls: true,
            gyroControls: false,
            minHeight: 200.0,
            minWidth: 200.0,
            highlightColor: 0xb45309, // Muted civic amber
            midtoneColor: 0x0f2942,   // Deep Government Navy
            lowlightColor: 0x091929,  // Dark slate navy
            baseColor: 0x07111d,      // Deep ink
            blurFactor: 0.72,
            speed: 0.85,
            zoom: 1.0,
          });
        }
      } catch {
        // Graceful fallback to CSS gradient when WebGL is unavailable
      }
    };

    initVanta();

    return () => {
      mounted = false;
      if (vantaEffect && typeof vantaEffect.destroy === 'function') {
        vantaEffect.destroy();
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-gradient-to-br from-[#07111d] via-[#0F2942] to-[#0a1d2e] ${className}`}
    >
      {children}
    </div>
  );
};
