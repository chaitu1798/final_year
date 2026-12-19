import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import {
  Building2,
  Search,
  CheckCircle2,
  MessageSquare,
  FileLock2,
  Layers,
  UserCircle,
  LogOut,
  Languages,
  Menu,
  X,
  Compass,
  ShieldCheck,
  Bookmark,
} from 'lucide-react';
import { NotificationCenter } from './NotificationCenter';

export const Navbar: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const changeLanguage = (lang: string) => {
    i18n.changeLanguage(lang);
  };

  const isPublicLanding = ['/', '/login', '/register'].includes(location.pathname);

  const navLinks = [
    { name: t('nav.schemes'), path: '/schemes', icon: Compass },
    { name: t('nav.checkEligibility'), path: '/eligibility', icon: CheckCircle2 },
    { name: t('nav.compare'), path: '/compare', icon: Search },
    { name: t('nav.assistant') || 'AI Assistant', path: '/assistant', icon: MessageSquare },
    ...(user
      ? [
          { name: t('nav.vault') || 'Vault', path: '/vault', icon: FileLock2 },
          { name: t('nav.tracker') || 'Tracker', path: '/tracker', icon: Layers },
          { name: 'Saved', path: '/saved-schemes', icon: Bookmark },
        ]
      : []),
    ...(user?.role === 'admin' ? [{ name: t('nav.admin'), path: '/admin', icon: ShieldCheck }] : []),
  ];

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-zinc-200">
      <div className="bg-gradient-to-r from-[#FF9933] via-zinc-200 to-[#138808] h-[2px]" />

      <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-14">
          {/* Logo & Brand */}
          <Link to="/" className="flex items-center space-x-2.5 group">
            <div className="w-8 h-8 rounded-md bg-zinc-900 flex items-center justify-center text-white group-hover:bg-zinc-800 transition-colors">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="font-bold text-base tracking-tight text-zinc-950">
                {t('appName')}
              </span>
              <span className="hidden md:inline-block text-[10px] font-mono font-medium text-zinc-400 uppercase tracking-wider">
                DPI Welfare Portal
              </span>
            </div>
          </Link>

          {/* Top Navigation shown on public landing/auth pages (workspace uses AppSidebar) */}
          {isPublicLanding && (
            <nav className="hidden lg:flex items-center space-x-1">
              {navLinks.slice(0, 4).map((link) => {
                const isActive = location.pathname === link.path;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                      isActive ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100'
                    }`}
                  >
                    {link.name}
                  </Link>
                );
              })}
            </nav>
          )}

          {/* Language Switcher & User Actions */}
          <div className="hidden sm:flex items-center space-x-3">
            <div className="flex items-center bg-zinc-100 border border-zinc-200 rounded-md p-0.5 text-[11px] font-semibold">
              <Languages className="w-3.5 h-3.5 text-zinc-500 ml-1.5 mr-1" />
              {(['en', 'hi', 'te'] as const).map((lang) => (
                <button
                  key={lang}
                  onClick={() => changeLanguage(lang)}
                  className={`px-2 py-0.5 rounded transition-colors ${
                    i18n.language === lang
                      ? 'bg-white text-zinc-950 shadow-sm'
                      : 'text-zinc-500 hover:text-zinc-950'
                  }`}
                >
                  {lang === 'en' ? 'EN' : lang === 'hi' ? 'हिन्दी' : 'తెలుగు'}
                </button>
              ))}
            </div>

            {user ? (
              <div className="flex items-center space-x-2">
                <NotificationCenter />
                <Link
                  to="/dashboard"
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-zinc-100 border border-zinc-200 text-zinc-900 hover:bg-zinc-200/70 transition-colors"
                >
                  <UserCircle className="w-3.5 h-3.5 text-zinc-700" />
                  <span className="max-w-[120px] truncate">{user.name}</span>
                </Link>
                <button
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  className="p-1.5 text-zinc-500 hover:text-rose-600 rounded-md hover:bg-rose-50 transition-colors"
                  title={t('nav.logout')}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 rounded-md transition-colors"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-md transition-colors"
                >
                  {t('nav.register')}
                </Link>
              </div>
            )}
          </div>

          {/* Mobile hamburger */}
          <div className="flex lg:hidden items-center space-x-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 rounded-md"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-zinc-200 bg-white px-4 pt-2 pb-5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
            <span className="text-[11px] font-mono font-semibold text-zinc-500 uppercase">Language</span>
            <div className="flex space-x-1">
              {(['en', 'hi', 'te'] as const).map((lang) => (
                <button
                  key={lang}
                  onClick={() => changeLanguage(lang)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded ${
                    i18n.language === lang ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-700'
                  }`}
                >
                  {lang === 'en' ? 'English' : lang === 'hi' ? 'हिन्दी' : 'తెలుగు'}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center space-x-3 px-3 py-2 rounded-md text-sm font-medium text-zinc-700 hover:bg-zinc-100"
                >
                  <Icon className="w-4 h-4 text-zinc-600" />
                  <span>{link.name}</span>
                </Link>
              );
            })}
          </div>
          <div className="pt-2 border-t border-zinc-100">
            {user ? (
              <div className="flex items-center justify-between">
                <Link
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center space-x-2 text-xs font-semibold text-zinc-900"
                >
                  <UserCircle className="w-4 h-4 text-zinc-700" />
                  <span>{user.name} (Dashboard)</span>
                </Link>
                <button
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                    navigate('/');
                  }}
                  className="text-xs font-semibold text-rose-600"
                >
                  {t('nav.logout')}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2 text-xs font-semibold text-zinc-700 bg-zinc-100 rounded-md"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2 text-xs font-semibold text-white bg-zinc-900 rounded-md"
                >
                  {t('nav.register')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
