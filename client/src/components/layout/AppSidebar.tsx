import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Compass,
  CheckCircle2,
  GitCompare,
  MessageSquare,
  FileLock2,
  Layers,
  Bookmark,
  UserCircle,
  ShieldCheck,
  Building2,
} from 'lucide-react';

export const AppSidebar: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const location = useLocation();

  const primaryNav = [
    ...(user ? [{ name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard }] : []),
    { name: t('nav.schemes') || 'Schemes', path: '/schemes', icon: Compass },
    { name: t('nav.checkEligibility') || 'Eligibility', path: '/eligibility', icon: CheckCircle2 },
    { name: t('nav.compare') || 'Compare', path: '/compare', icon: GitCompare },
    { name: t('nav.assistant') || 'AI Assistant', path: '/assistant', icon: MessageSquare },
  ];

  const workspaceNav = user
    ? [
        { name: t('nav.vault') || 'Document Vault', path: '/vault', icon: FileLock2 },
        { name: t('nav.tracker') || 'App Tracker', path: '/tracker', icon: Layers },
        { name: 'Saved Schemes', path: '/saved-schemes', icon: Bookmark },
        { name: 'Citizen Profile', path: '/profile', icon: UserCircle },
        ...(user.role === 'admin'
          ? [{ name: t('nav.admin') || 'Admin Portal', path: '/admin', icon: ShieldCheck }]
          : []),
      ]
    : [];

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-zinc-200 bg-white min-h-[calc(100vh-3.5rem)]">
      <div className="p-4 space-y-6 flex-1">
        {/* Workspace Group */}
        <div>
          <div className="px-3 mb-2 text-[11px] font-mono font-semibold uppercase tracking-wider text-zinc-400">
            Discovery & Engine
          </div>
          <nav className="space-y-1">
            {primaryNav.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-zinc-900 text-white'
                      : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Citizen / Admin Tools */}
        {workspaceNav.length > 0 && (
          <div>
            <div className="px-3 mb-2 text-[11px] font-mono font-semibold uppercase tracking-wider text-zinc-400">
              Citizen Workspace
            </div>
            <nav className="space-y-1">
              {workspaceNav.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center space-x-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-zinc-900 text-white'
                        : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </div>

      {/* Bottom Governance Status Card */}
      <div className="p-4 border-t border-zinc-200">
        <div className="rounded-lg bg-zinc-50 border border-zinc-200 p-3 space-y-1">
          <div className="flex items-center space-x-1.5 text-[11px] font-bold text-zinc-900">
            <Building2 className="w-3.5 h-3.5 text-amber-700" />
            <span>Central & AP Registry</span>
          </div>
          <p className="text-[11px] text-zinc-500 leading-snug">
            Deterministic 3-valued AST rules & AES-256-GCM GridFS Vault.
          </p>
        </div>
      </div>
    </aside>
  );
};
