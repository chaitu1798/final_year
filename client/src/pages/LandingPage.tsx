import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { apiRequest } from '../services/api';
import { VantaBackground } from '../components/ui/VantaBackground';
import { BlurText, ShinyText, SpotlightCard, CountUp, Magnet } from '../components/ui/ReactBits';
import {
  ArrowRight,
  ShieldCheck,
  FileText,
  Sparkles,
  Scale,
  BellRing,
  Lock,
  Building,
  MapPin,
  ChevronRight,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

export const LandingPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const currentLang = (i18n.language as 'en' | 'hi' | 'te') || 'en';

  const [liveSchemes, setLiveSchemes] = useState<any[]>([]);
  const [stats, setStats] = useState({ total: 0, active: 0, central: 0, ap: 0 });
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const featuresRef = useRef<HTMLDivElement>(null);
  const workflowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    const loadRealtimeSchemes = async () => {
      setLoading(true);
      setFetchError(null);
      try {
        const res = await apiRequest('/schemes?limit=50');
        if (!active) return;
        const all: any[] = res.schemes || [];
        const activeOnly = all.filter((s) => s.status === 'ACTIVE');
        setStats({
          total: res.total ?? all.length,
          active: activeOnly.length,
          central: activeOnly.filter((s) => s.level === 'Central').length,
          ap: activeOnly.filter((s) => s.state === 'Andhra Pradesh').length,
        });
        setLiveSchemes(activeOnly.slice(0, 6));
      } catch (err) {
        if (active) {
          setFetchError((err as Error).message || 'Unable to connect to live scheme catalog API.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadRealtimeSchemes();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (featuresRef.current) {
        gsap.fromTo(
          featuresRef.current.querySelectorAll('.feature-row'),
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.5,
            stagger: 0.06,
            ease: 'power2.out',
            scrollTrigger: { trigger: featuresRef.current, start: 'top 85%' },
          }
        );
      }
      if (workflowRef.current) {
        gsap.fromTo(
          workflowRef.current.querySelectorAll('.step-item'),
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.5,
            stagger: 0.08,
            ease: 'power2.out',
            scrollTrigger: { trigger: workflowRef.current, start: 'top 85%' },
          }
        );
      }
    });
    return () => ctx.revert();
  }, []);

  const coreCapabilities = [
    {
      icon: Scale,
      tag: '01 / RULE ENGINE',
      title: 'Deterministic 3-Valued Logic',
      description:
        'Kleene ternary AST evaluation checks admin-approved clauses and flags external departmental verification requirements instead of guessing.',
    },
    {
      icon: Sparkles,
      tag: '02 / HYBRID RAG',
      title: 'Grounded Trilingual Assistant',
      description:
        'Converse in English, Hindi, or Telugu. BM25 + semantic retrieval grounds every explanation in verified government gazettes.',
    },
    {
      icon: FileText,
      tag: '03 / OCR GATE',
      title: 'Citizen-Confirmed OCR',
      description:
        'Tesseract.js parses Aadhaar, Income, and Land records with PII masking and requires explicit citizen confirmation before profile sync.',
    },
    {
      icon: Lock,
      tag: '04 / ZERO-TRUST VAULT',
      title: 'AES-256-GCM Encrypted Storage',
      description:
        'Identity documents are encrypted at rest with per-document IVs, authentication tags, and strict owner authorization checks.',
    },
    {
      icon: BellRing,
      tag: '05 / LIFECYCLE',
      title: 'Application & Deadline Tracking',
      description:
        'Track submissions from draft to disbursement with automated deadline reminders via node-cron and Nodemailer.',
    },
    {
      icon: Building,
      tag: '06 / PROVENANCE',
      title: 'Central & AP Policy Isolation',
      description:
        'Separates active programmes from historical predecessors and flags conflicting benefit tiers transparently.',
    },
  ];

  return (
    <div className="pb-20">
      {/* Asymmetric Editorial Split Hero */}
      <section className="border-b border-zinc-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left: Editorial Typography & Actions */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center space-x-2 text-[11px] font-bold uppercase tracking-widest text-amber-800 bg-amber-50 border border-amber-200/80 px-3 py-1 rounded-md">
                <span>{t('hero.badge')}</span>
              </div>

              <BlurText
                text={t('hero.title')}
                className="text-3xl sm:text-5xl font-extrabold text-stone-950 tracking-[-0.03em] leading-[1.1]"
              />

              <p className="text-base sm:text-lg text-stone-600 leading-relaxed max-w-2xl">
                {t('hero.subtitle')}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Magnet>
                  <Link
                    to="/eligibility"
                    className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-zinc-900 hover:bg-zinc-800 transition-colors"
                  >
                    <span>{t('hero.ctaCheck')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </Magnet>

                <Magnet>
                  <Link
                    to="/assistant"
                    className="inline-flex items-center space-x-2 px-5 py-3 rounded-lg text-sm font-semibold text-stone-800 bg-stone-100 hover:bg-stone-200 border border-stone-200 transition-colors"
                  >
                    <Sparkles className="w-4 h-4 text-amber-700" />
                    <span>{t('hero.ctaChat')}</span>
                  </Link>
                </Magnet>

                <Link
                  to="/schemes"
                  className="inline-flex items-center space-x-1 px-3 py-3 text-sm font-semibold text-stone-600 hover:text-stone-950 transition-colors"
                >
                  <span>Browse Directory</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="pt-4 border-t border-stone-200 flex flex-wrap gap-x-6 gap-y-2 text-xs text-stone-500 font-medium">
                <span>• Zero-hallucination statutory engine</span>
                <span>• Official MyScheme & AP G.O. provenance</span>
                <span>• English, हिन्दी & తెలుగు</span>
              </div>
            </div>

            {/* Right: Framed Vanta.js Civic Telemetry Panel */}
            <div className="lg:col-span-5">
              <VantaBackground className="rounded-xl border border-[#1e3a5f] p-6 sm:p-8 text-white shadow-sm">
                <div className="relative z-10 space-y-6">
                  <div className="flex items-center justify-between border-b border-white/15 pb-4">
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
                        LIVE CATALOG TELEMETRY
                      </div>
                      <ShinyText text="MongoDB Scheme Registry" className="text-sm font-bold mt-0.5" />
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                      REAL-TIME
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                      <div className="text-3xl font-extrabold text-white">
                        <CountUp to={stats.total} />
                      </div>
                      <div className="text-[11px] text-stone-300 mt-1">Total Catalogued</div>
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                      <div className="text-3xl font-extrabold text-emerald-400">
                        <CountUp to={stats.active} />
                      </div>
                      <div className="text-[11px] text-stone-300 mt-1">Active Programmes</div>
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                      <div className="text-3xl font-extrabold text-amber-300">
                        <CountUp to={stats.central} />
                      </div>
                      <div className="text-[11px] text-stone-300 mt-1">Central Govt</div>
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                      <div className="text-3xl font-extrabold text-sky-300">
                        <CountUp to={stats.ap} />
                      </div>
                      <div className="text-[11px] text-stone-300 mt-1">Andhra Pradesh</div>
                    </div>
                  </div>

                  <div className="text-[11px] text-stone-300 leading-relaxed border-t border-white/15 pt-4 flex items-start space-x-2">
                    <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      Historical schemes (2019–2024) are isolated from active eligibility checks and linked to official successors.
                    </span>
                  </div>
                </div>
              </VantaBackground>
            </div>
          </div>
        </div>
      </section>

      {/* Live Active Schemes Directory Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-8 pb-4 border-b border-stone-200">
          <div>
            <div className="text-[11px] font-mono font-bold text-amber-800 uppercase tracking-widest mb-1">
              ACTIVE STATUTORY PROGRAMMES
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-950 tracking-[-0.02em]">
              Central & Andhra Pradesh Scheme Ledger
            </h2>
          </div>
          <Link
            to="/schemes"
            className="mt-3 sm:mt-0 inline-flex items-center space-x-1 text-xs font-bold text-[#0F2942] hover:text-amber-700"
          >
            <span>View Full Directory ({stats.total})</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-52 rounded-xl bg-stone-200/70 animate-pulse" />
            ))}
          </div>
        ) : fetchError ? (
          <div className="p-5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm flex items-center space-x-3">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>{fetchError} Start the backend server to load real-time schemes.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {liveSchemes.map((scheme) => (
              <SpotlightCard
                key={scheme.schemeId}
                className="group bg-white rounded-xl p-5 border border-stone-200 hover:border-stone-400 transition-colors"
              >
                <div className="flex flex-col justify-between h-full space-y-4">
                  <div>
                    <div className="flex justify-between items-center gap-2 mb-3">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider border ${
                          scheme.state === 'Andhra Pradesh'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-slate-100 text-[#0F2942] border-slate-200'
                        }`}
                      >
                        {scheme.level === 'State' ? 'AP Active' : 'Central'}
                      </span>
                      <span className="text-[11px] font-medium text-stone-500 truncate">
                        {scheme.category}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-stone-950 group-hover:text-amber-800 transition-colors leading-snug mb-2">
                      {scheme.name?.[currentLang] || scheme.name?.en}
                    </h3>

                    <div className="flex items-baseline gap-2 mb-2.5">
                      <span className="text-xl font-extrabold text-stone-900 tabular-nums">
                        {scheme.benefitAmountINR
                          ? `₹${scheme.benefitAmountINR.toLocaleString('en-IN')}`
                          : scheme.benefitType}
                      </span>
                      {scheme.benefitDiscrepancy?.status === 'CONFLICTING' && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 uppercase">
                          Tier Conflict
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-stone-600 leading-relaxed line-clamp-2">
                      {scheme.shortDescription?.[currentLang] || scheme.shortDescription?.en}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs">
                    <span className="text-stone-500 flex items-center">
                      <MapPin className="w-3.5 h-3.5 mr-1 text-stone-400" />
                      {scheme.state}
                    </span>
                    <Link
                      to={`/schemes/${scheme.schemeId}`}
                      className="font-bold text-[#0F2942] hover:text-amber-700 inline-flex items-center"
                    >
                      <span>Inspect Rules</span>
                      <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                    </Link>
                  </div>
                </div>
              </SpotlightCard>
            ))}
          </div>
        )}
      </section>

      {/* Architectural Capabilities Grid (Editorial Hairline Matrix) */}
      <section ref={featuresRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <div className="text-[11px] font-mono font-bold text-stone-500 uppercase tracking-widest mb-1">
            SYSTEM ARCHITECTURE
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-950 tracking-[-0.02em]">
            Built for Statutory Accuracy & Citizen Privacy
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-stone-200 bg-white rounded-xl overflow-hidden">
          {coreCapabilities.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <div
                key={idx}
                className="feature-row p-6 border-r border-b border-stone-200 hover:bg-stone-50/70 transition-colors space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold text-stone-400 tracking-wider">
                    {feat.tag}
                  </span>
                  <Icon className="w-4 h-4 text-[#0F2942]" />
                </div>
                <h3 className="text-base font-bold text-stone-950">{feat.title}</h3>
                <p className="text-xs text-stone-600 leading-relaxed">{feat.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4-Step Verification Ledger */}
      <section ref={workflowRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="bg-zinc-950 text-white rounded-lg p-8 sm:p-10 border border-zinc-800">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 pb-6 border-b border-white/15 gap-4">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-widest text-amber-300 mb-1">
                VERIFICATION PIPELINE
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                How Entitlements Are Verified
              </h2>
            </div>
            <Link
              to="/eligibility"
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-colors"
            >
              <span>Run Eligibility Check</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                title: 'Citizen Profile',
                desc: 'Provide demographics, income, and landholding via form, chat, or voice.',
              },
              {
                step: '02',
                title: 'OCR & Confirmation',
                desc: 'Upload documents for Tesseract OCR extraction, PII masking, and manual confirmation.',
              },
              {
                step: '03',
                title: 'Deterministic AST',
                desc: 'Approved statutory clauses evaluate under 3-valued logic and flag external checks.',
              },
              {
                step: '04',
                title: 'Official Submission',
                desc: 'Access official portal links, document checklists, and application tracking.',
              },
            ].map((item) => (
              <div key={item.step} className="step-item border-l-2 border-amber-500/60 pl-4 space-y-1.5">
                <div className="text-xs font-mono font-bold text-amber-300">{item.step}</div>
                <h3 className="text-sm font-bold text-white">{item.title}</h3>
                <p className="text-xs text-stone-300 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
