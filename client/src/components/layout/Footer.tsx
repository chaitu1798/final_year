import React from 'react';
import { Building2, ExternalLink, ShieldCheck } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-zinc-950 text-zinc-400 border-t border-zinc-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          {/* Brand Info */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center space-x-2.5">
              <div className="w-7 h-7 rounded-md bg-zinc-800 border border-zinc-700 flex items-center justify-center text-white">
                <Building2 className="w-4 h-4" />
              </div>
              <span className="text-base font-bold text-white tracking-tight">
                YojanaSahayak AI
              </span>
            </div>
            <p className="text-xs text-stone-300 max-w-md leading-relaxed">
              Civic welfare intelligence platform helping citizens discover, verify statutory eligibility for, and track Central and Andhra Pradesh Government programmes using deterministic rules and grounded RAG.
            </p>
            <div className="inline-flex items-center space-x-2 text-[11px] font-medium text-emerald-300 bg-emerald-950/50 border border-emerald-800/60 px-3 py-1.5 rounded-md">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Deterministic Rule Engine — AI Never Decides Legal Eligibility</span>
            </div>
          </div>

          {/* Official Portals */}
          <div>
            <h4 className="text-[11px] font-bold text-stone-400 uppercase tracking-widest mb-4">
              Primary Official Portals
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <a href="https://www.myscheme.gov.in" target="_blank" rel="noreferrer" className="inline-flex items-center space-x-1.5 hover:text-white transition-colors">
                  <span>MyScheme India</span>
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </a>
              </li>
              <li>
                <a href="https://www.india.gov.in" target="_blank" rel="noreferrer" className="inline-flex items-center space-x-1.5 hover:text-white transition-colors">
                  <span>National Portal of India</span>
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </a>
              </li>
              <li>
                <a href="https://www.ap.gov.in" target="_blank" rel="noreferrer" className="inline-flex items-center space-x-1.5 hover:text-white transition-colors">
                  <span>Govt of Andhra Pradesh</span>
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </a>
              </li>
              <li>
                <a href="https://annadathasukhibhava.ap.gov.in" target="_blank" rel="noreferrer" className="inline-flex items-center space-x-1.5 hover:text-white transition-colors">
                  <span>Annadata Sukhibhava Portal</span>
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </a>
              </li>
            </ul>
          </div>

          {/* Attribution */}
          <div>
            <h4 className="text-[11px] font-bold text-stone-400 uppercase tracking-widest mb-4">
              Research Provenance
            </h4>
            <p className="text-xs text-stone-400 mb-3 leading-relaxed">
              B.Tech Capstone Project informed by GovBot, YojanaMitra, Gramin Saathi, JanSahayak AI, and HaqDaar.
            </p>
            <div className="text-[11px] font-mono text-stone-400">
              MERN · TypeScript · Gemini · Tesseract · AES-256-GCM
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center text-[11px] text-stone-400">
          <p>© {new Date().getFullYear()} YojanaSahayak AI — Civic Eligibility Prototype.</p>
          <p className="mt-2 sm:mt-0">Verify final disbursements on official government portals.</p>
        </div>
      </div>
    </footer>
  );
};
