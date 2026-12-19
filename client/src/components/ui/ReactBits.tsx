import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const BlurText: React.FC<{
  text: string;
  className?: string;
  delay?: number;
}> = ({ text, className = '', delay = 0 }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const words = ref.current.querySelectorAll('.rb-word');
    gsap.fromTo(
      words,
      { opacity: 0, y: 14, filter: 'blur(6px)' },
      {
        opacity: 1,
        y: 0,
        filter: 'blur(0px)',
        duration: 0.55,
        stagger: 0.035,
        delay,
        ease: 'power3.out',
      }
    );
  }, [text, delay]);

  return (
    <div ref={ref} className={className}>
      {text.split(' ').map((word, idx) => (
        <span key={idx} className="rb-word inline-block mr-[0.26em]">
          {word}
        </span>
      ))}
    </div>
  );
};

export const ShinyText: React.FC<{
  text: string;
  className?: string;
}> = ({ text, className = '' }) => {
  return (
    <span
      className={`inline-block bg-gradient-to-r from-amber-200 via-white to-amber-200 bg-clip-text text-transparent animate-civic-shimmer ${className}`}
    >
      {text}
    </span>
  );
};

export const SpotlightCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
}> = ({ children, className = '', spotlightColor = 'rgba(180, 83, 9, 0.07)' }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0, opacity: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top, opacity: 1 });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setPos((p) => ({ ...p, opacity: 0 }))}
      className={`relative overflow-hidden ${className}`}
    >
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity: pos.opacity,
          background: `radial-gradient(320px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 70%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
};

export const CountUp: React.FC<{
  to: number;
  suffix?: string;
  className?: string;
}> = ({ to, suffix = '', className = '' }) => {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const obj = { val: 0 };
    const tween = gsap.to(obj, {
      val: to,
      duration: 1.0,
      ease: 'power2.out',
      onUpdate: () => setDisplay(Math.round(obj.val)),
    });
    return () => {
      tween.kill();
    };
  }, [to]);

  return (
    <span className={`tabular-nums ${className}`}>
      {display.toLocaleString('en-IN')}
      {suffix}
    </span>
  );
};

export const Magnet: React.FC<{
  children: React.ReactNode;
  className?: string;
  strength?: number;
}> = ({ children, className = '', strength = 0.16 }) => {
  const ref = useRef<HTMLDivElement>(null);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    gsap.to(ref.current, { x: dx, y: dy, duration: 0.25, ease: 'power2.out' });
  };

  const handleLeave = () => {
    if (!ref.current) return;
    gsap.to(ref.current, { x: 0, y: 0, duration: 0.35, ease: 'power3.out' });
  };

  return (
    <div ref={ref} onMouseMove={handleMove} onMouseLeave={handleLeave} className={`inline-block ${className}`}>
      {children}
    </div>
  );
};
