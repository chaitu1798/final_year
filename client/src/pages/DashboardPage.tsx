import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import {
  UserCircle,
  Sparkles,
  FileLock2,
  Layers,
  Compass,
  Scale,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [counts, setCounts] = useState({ applications: 0, documents: 0, saved: 0 });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [profRes, appRes, vaultRes, savedRes] = await Promise.allSettled([
          apiRequest('/profile'),
          apiRequest('/applications'),
          apiRequest('/vault'),
          apiRequest('/saved-schemes'),
        ]);
        if (profRes.status === 'fulfilled') setProfile(profRes.value.data?.profile);
        setCounts({
          applications: appRes.status === 'fulfilled' ? (appRes.value.applications || []).length : 0,
          documents: vaultRes.status === 'fulfilled' ? (vaultRes.value.documents || []).length : 0,
          saved: savedRes.status === 'fulfilled' ? (savedRes.value.savedSchemes || []).length : 0,
        });
      } catch (err) {
        console.error('Failed to load dashboard data', err);
      }
    };
    fetchDashboardData();
  }, []);

  const completeness = profile?.profileCompletenessPercentage || 10;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* shadcn / TailAdmin Workspace Header */}
      <div className="bg-white rounded-lg p-6 border border-zinc-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider mb-1">
            CITIZEN PORTAL / OVERVIEW
          </div>
          <h1 className="text-2xl font-bold text-zinc-950 tracking-tight">
            Welcome back, {user?.name || 'Citizen'}
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Real-time MongoDB summary of your eligibility profile, encrypted vault, and active submissions.
          </p>
        </div>

        <Link
          to="/eligibility"
          className="inline-flex items-center space-x-2 px-4 py-2 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-xs transition-colors shrink-0"
        >
          <Scale className="w-3.5 h-3.5" />
          <span>Run Eligibility Engine</span>
        </Link>
      </div>

      {/* Tremor-style KPI Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg p-5 border border-zinc-200">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Tracked Applications</span>
            <Layers className="w-4 h-4 text-zinc-400" />
          </div>
          <div data-testid="dash-app-count" className="text-2xl font-bold text-zinc-950 tabular-nums mt-2">
            {counts.applications}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">Active lifecycle records</div>
        </div>

        <div className="bg-white rounded-lg p-5 border border-zinc-200">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Vault Documents</span>
            <FileLock2 className="w-4 h-4 text-zinc-400" />
          </div>
          <div data-testid="dash-doc-count" className="text-2xl font-bold text-zinc-950 tabular-nums mt-2">
            {counts.documents}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">AES-256-GCM in GridFS</div>
        </div>

        <div className="bg-white rounded-lg p-5 border border-zinc-200">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Saved Schemes</span>
            <Compass className="w-4 h-4 text-zinc-400" />
          </div>
          <div data-testid="dash-saved-count" className="text-2xl font-bold text-zinc-950 tabular-nums mt-2">
            {counts.saved}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">Bookmarked for review</div>
        </div>

        <div className="bg-white rounded-lg p-5 border border-zinc-200">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Profile Completeness</span>
            <TrendingUp className="w-4 h-4 text-zinc-400" />
          </div>
          <div className="text-2xl font-bold text-zinc-950 tabular-nums mt-2">{completeness}%</div>
          <div className="w-full bg-zinc-100 rounded-full h-1.5 mt-2 overflow-hidden">
            <div className="bg-zinc-900 h-1.5 rounded-full transition-all" style={{ width: `${completeness}%` }} />
          </div>
        </div>
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { to: '/schemes', icon: Compass, title: 'Explore Schemes', desc: 'Filter Central & AP government schemes.' },
          { to: '/assistant', icon: Sparkles, title: 'Trilingual AI Chat', desc: 'Ask in English, Hindi, or Telugu.' },
          { to: '/vault', icon: FileLock2, title: 'Document Vault', desc: 'OCR scan & encrypted GridFS storage.' },
          { to: '/tracker', icon: Layers, title: 'Application Tracker', desc: 'Track submissions & deadlines.' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="group bg-white rounded-lg p-5 border border-zinc-200 hover:border-zinc-400 transition-colors space-y-2"
            >
              <div className="flex items-center justify-between">
                <Icon className="w-4 h-4 text-zinc-700" />
                <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <h3 className="text-sm font-semibold text-zinc-950">{item.title}</h3>
              <p className="text-xs text-zinc-500">{item.desc}</p>
            </Link>
          );
        })}
      </div>

      {/* Active Profile Snapshot Table */}
      <div className="bg-white rounded-lg border border-zinc-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 flex justify-between items-center">
          <h2 className="text-sm font-semibold text-zinc-950 flex items-center space-x-2">
            <UserCircle className="w-4 h-4 text-zinc-600" />
            <span>Active Profile Parameters</span>
          </h2>
          <Link to="/profile" className="text-xs font-semibold text-zinc-900 hover:underline">
            Edit Profile &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 text-xs">
          <div className="p-4">
            <span className="text-zinc-500 block text-[11px]">State</span>
            <span className="text-sm font-semibold text-zinc-950">{profile?.state || 'Andhra Pradesh'}</span>
          </div>
          <div className="p-4">
            <span className="text-zinc-500 block text-[11px]">Occupation</span>
            <span className="text-sm font-semibold text-zinc-950 capitalize">
              {profile?.occupation || 'Not specified'}
            </span>
          </div>
          <div className="p-4">
            <span className="text-zinc-500 block text-[11px]">Annual Income</span>
            <span className="text-sm font-semibold text-zinc-950 tabular-nums">
              {profile?.annualIncomeINR ? `₹${profile.annualIncomeINR.toLocaleString('en-IN')}` : 'Not specified'}
            </span>
          </div>
          <div className="p-4">
            <span className="text-zinc-500 block text-[11px]">Landholding</span>
            <span className="text-sm font-semibold text-zinc-950 tabular-nums">
              {profile?.landOwnershipAcres ? `${profile.landOwnershipAcres} Acres` : '0 Acres'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
