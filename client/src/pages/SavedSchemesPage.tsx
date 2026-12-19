import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Trash2,
  ExternalLink,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';

interface SavedSchemeItem {
  _id: string;
  schemeId: {
    _id: string;
    schemeId: string;
    name: { en: string; hi: string; te: string };
    shortDescription: { en: string; hi: string; te: string };
    category: string;
    level: string;
    financialBenefitDetails: { en: string; hi: string; te: string };
    officialPortalUrl: string;
  };
  savedAt: string;
}

export const SavedSchemesPage: React.FC = () => {
  const { i18n } = useTranslation();
  const { token } = useAuth();
  const [savedSchemes, setSavedSchemes] = useState<SavedSchemeItem[]>([]);
  const [loading, setLoading] = useState(true);

  const lang = (i18n.language as 'en' | 'hi' | 'te') || 'en';

  const fetchSavedSchemes = async () => {
    try {
      setLoading(true);
      const data = await apiRequest('/saved-schemes');
      setSavedSchemes(data.savedSchemes || []);
    } catch (err) {
      console.error('Failed to load saved schemes', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchSavedSchemes();
    }
  }, [token]);

  const handleRemove = async (schemeMongoId: string) => {
    try {
      await apiRequest(`/saved-schemes/${schemeMongoId}`, { method: 'DELETE' });
      setSavedSchemes(savedSchemes.filter((s) => s.schemeId._id !== schemeMongoId));
    } catch (err) {
      console.error('Failed to remove bookmark', err);
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-10 px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="bg-[#0F2942] rounded-xl p-6 sm:p-8 text-white border border-[#1e3a5f] flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
            BOOKMARKED REGISTRY
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Saved Government Schemes</h1>
          <p className="text-stone-300 text-xs sm:text-sm max-w-xl">
            Revisit saved Central and Andhra Pradesh schemes, review required documents, and run deterministic checks.
          </p>
        </div>

        <Link
          to="/schemes"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs transition-colors shrink-0"
        >
          <span>Explore All Schemes</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {loading ? (
        <div className="py-20 text-center text-stone-400 space-y-3">
          <div className="w-8 h-8 border-4 border-[#0F2942] border-t-transparent rounded-full animate-spin mx-auto" />
          <div className="text-xs font-medium">Loading saved schemes...</div>
        </div>
      ) : savedSchemes.length === 0 ? (
        <div className="bg-white rounded-xl p-14 text-center border border-stone-200 space-y-4">
          <Bookmark className="w-10 h-10 text-stone-300 mx-auto" />
          <h2 className="text-base font-bold text-stone-900">No Saved Schemes Yet</h2>
          <p className="text-xs text-stone-500 max-w-md mx-auto">
            Browse the government catalog and bookmark schemes to track them here.
          </p>
          <Link
            to="/schemes"
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#0F2942] hover:bg-[#163a5c] text-white font-bold text-xs transition-colors"
          >
            <span>Browse Scheme Catalog</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {savedSchemes.map((item) => {
            const scheme = item.schemeId;
            if (!scheme) return null;
            const name = scheme.name?.[lang] || scheme.name?.en || 'Scheme';
            const desc = scheme.shortDescription?.[lang] || scheme.shortDescription?.en || '';
            const benefit = scheme.financialBenefitDetails?.[lang] || scheme.financialBenefitDetails?.en || '';

            return (
              <div
                key={item._id}
                className="bg-white rounded-xl p-6 border border-stone-200 hover:border-stone-400 transition-colors flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-stone-100 text-[#0F2942] border border-stone-200">
                        {scheme.level}
                      </span>
                      <span className="text-xs font-medium text-stone-500">{scheme.category}</span>
                    </div>

                    <button
                      onClick={() => handleRemove(scheme._id)}
                      className="text-stone-400 hover:text-rose-600 p-1.5 rounded-md hover:bg-rose-50 transition-colors"
                      title="Remove bookmark"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <h2 className="text-base font-bold text-stone-950 leading-snug">
                    <Link to={`/schemes/${scheme.schemeId || scheme._id}`} className="hover:text-amber-800 transition-colors">
                      {name}
                    </Link>
                  </h2>

                  <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed">{desc}</p>

                  {benefit && (
                    <div className="bg-stone-50 border border-stone-200 rounded-lg p-3 text-xs text-stone-800">
                      <strong className="text-stone-950">Benefit:</strong> {benefit}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-stone-100">
                  <Link
                    to="/eligibility"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F2942] hover:text-amber-700"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Check Qualification</span>
                  </Link>

                  <a
                    href={scheme.officialPortalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-stone-700 hover:text-stone-950 bg-stone-100 hover:bg-stone-200 px-3 py-1.5 rounded-md transition-colors"
                  >
                    <span>Official Portal</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
