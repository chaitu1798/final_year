import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { apiRequest } from '../services/api';
import { 
  Search, 
  Building2, 
  Layers, 
  ChevronRight
} from 'lucide-react';

export const SchemesPage: React.FC = () => {
  const { i18n } = useTranslation();
  const navigate = useNavigate();

  const [schemes, setSchemes] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedState, setSelectedState] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [compareList, setCompareList] = useState<string[]>([]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await apiRequest('/schemes/categories');
        setCategories(res.categories || []);
      } catch (err) {
        console.error('Failed to load categories', err);
      }
    };
    fetchCategories();
  }, []);

  useEffect(() => {
    const fetchSchemes = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (selectedState !== 'All') params.append('state', selectedState);
        if (selectedCategory !== 'All') params.append('category', selectedCategory);
        if (selectedStatus !== 'All') params.append('status', selectedStatus);
        if (searchQuery.trim()) params.append('search', searchQuery.trim());

        const res = await apiRequest(`/schemes?${params.toString()}`);
        setSchemes(res.schemes || []);
      } catch (err) {
        setError('Failed to fetch schemes. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchSchemes();
  }, [selectedState, selectedCategory, selectedStatus, searchQuery]);

  const toggleCompare = (schemeId: string) => {
    if (compareList.includes(schemeId)) {
      setCompareList(compareList.filter((id) => id !== schemeId));
    } else {
      if (compareList.length >= 3) {
        alert('You can compare a maximum of 3 schemes simultaneously.');
        return;
      }
      setCompareList([...compareList, schemeId]);
    }
  };

  const currentLang = i18n.language as 'en' | 'hi' | 'te';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded-md bg-stone-100 text-stone-700 text-[11px] font-mono font-bold uppercase tracking-wider mb-2 border border-stone-200">
            <Building2 className="w-3.5 h-3.5 text-[#0F2942]" />
            <span>Government Welfare Catalog</span>
          </div>
          <h1 className="text-3xl font-extrabold text-stone-950 tracking-[-0.025em]">
            Central & Andhra Pradesh Schemes Directory
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Browse verified welfare schemes with official provenance URLs, benefits, and deterministic eligibility rules.
          </p>
        </div>

        {compareList.length > 0 && (
          <button
            onClick={() => navigate(`/compare?ids=${compareList.join(',')}`)}
            className="flex items-center space-x-2 px-5 py-2.5 rounded-lg text-xs font-bold text-white bg-[#0F2942] hover:bg-[#163a5c] transition-colors"
          >
            <Layers className="w-4 h-4" />
            <span>Compare Selected ({compareList.length})</span>
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl p-4 sm:p-5 border border-stone-200 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Search Input */}
          <div className="relative md:col-span-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search scheme name, department..."
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-[#0F2942] text-sm"
            />
          </div>

          {/* State Filter */}
          <div>
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 text-sm bg-white font-semibold text-slate-800"
            >
              <option value="All">All States / Central Government</option>
              <option value="Andhra Pradesh">Andhra Pradesh State Schemes</option>
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 text-sm bg-white font-semibold text-slate-800"
            >
              <option value="All">All Categories ({categories.length})</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 pt-1 scrollbar-none">
          <button
            onClick={() => setSelectedCategory('All')}
            className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
              selectedCategory === 'All'
                ? 'bg-[#0F2942] text-white'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#0F2942] text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 pt-2 scrollbar-none border-t border-stone-100">
          <span className="text-[11px] font-mono font-bold text-stone-500 uppercase mr-1">Status:</span>
          {['All', 'ACTIVE', 'HISTORICAL', 'UNDER_VERIFICATION'].map((st) => (
            <button
              key={st}
              onClick={() => setSelectedStatus(st)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap transition-colors ${
                selectedStatus === st
                  ? 'bg-amber-700 text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {st === 'All' ? 'All Statuses' : st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Schemes Grid */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="w-10 h-10 border-4 border-amber-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-sm font-semibold text-slate-500">Loading verified government schemes...</p>
        </div>
      ) : error ? (
        <div className="p-6 bg-red-50 text-red-700 rounded-2xl text-center text-sm font-semibold border border-red-200">
          {error}
        </div>
      ) : schemes.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-3">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-lg font-bold text-slate-800">No schemes found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try adjusting your search query, state, or category filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {schemes.map((scheme) => {
            const isCompared = compareList.includes(scheme.schemeId);
            const localizedName = scheme.name[currentLang] || scheme.name.en;
            const localizedDesc = scheme.shortDescription[currentLang] || scheme.shortDescription.en;

            return (
              <div
                key={scheme.schemeId}
                className="bg-white rounded-xl p-5 border border-stone-200 hover:border-stone-400 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start mb-3 gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider ${
                          scheme.state === 'Andhra Pradesh'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}
                      >
                        {scheme.state === 'Andhra Pradesh' ? 'AP State Scheme' : 'Central Govt'}
                      </span>

                      {scheme.status === 'HISTORICAL' && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-purple-100 text-purple-800 border border-purple-200 uppercase">
                          Historical
                        </span>
                      )}
                      {scheme.status === 'UNDER_VERIFICATION' && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200 uppercase">
                          Under Verification
                        </span>
                      )}
                      {(!scheme.status || scheme.status === 'ACTIVE') && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase">
                          Active
                        </span>
                      )}
                    </div>

                    <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {scheme.category}
                    </span>
                  </div>

                  <Link to={`/schemes/${scheme.schemeId}`}>
                    <h3 className="text-lg font-bold text-slate-900 hover:text-amber-600 transition-colors mb-1.5 leading-snug">
                      {localizedName}
                    </h3>
                  </Link>

                  {currentLang !== 'en' && (
                    <div className="text-xs font-semibold text-slate-400 mb-2">
                      {scheme.name.en}
                    </div>
                  )}

                  {scheme.status === 'HISTORICAL' && (
                    <div className="mb-3 p-2.5 bg-purple-50 text-purple-900 rounded-xl border border-purple-200 text-xs space-y-1">
                      <div className="font-bold flex items-center space-x-1">
                        <span>⚠️ Historical Programme (Applications Closed)</span>
                      </div>
                      {scheme.successorSchemeId && (
                        <div className="text-[11px]">
                          Successor Programme:{' '}
                          <Link to={`/schemes/${scheme.successorSchemeId}`} className="font-bold underline text-purple-700 hover:text-purple-900">
                            View {scheme.successorSchemeId} &rarr;
                          </Link>
                        </div>
                      )}
                    </div>
                  )}
                  {scheme.status === 'UNDER_VERIFICATION' && (
                    <div className="mb-3 p-2.5 bg-amber-50 text-amber-900 rounded-xl border border-amber-200 text-xs">
                      <span className="font-bold">⏳ Under Administrative Verification</span>: Awaiting official 2024-2025 continuation Government Order.
                    </div>
                  )}

                  <div className="text-xl font-extrabold text-stone-950 tabular-nums mb-3">
                    {scheme.benefitAmountINR
                      ? `₹${scheme.benefitAmountINR.toLocaleString('en-IN')}`
                      : scheme.benefitType}
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-3 mb-4 leading-relaxed">
                    {localizedDesc}
                  </p>

                  <div className="space-y-1.5 text-[11px] text-slate-500 pb-3 border-b border-slate-100">
                    <div>
                      <strong className="text-slate-700">Department:</strong> {scheme.department}
                    </div>
                    <div>
                      <strong className="text-slate-700">Beneficiaries:</strong>{' '}
                      {scheme.targetBeneficiaries?.join(', ') || 'Citizens'}
                    </div>
                    <div>
                      <strong className="text-slate-700">Verification:</strong>{' '}
                      <span className="font-mono text-emerald-700 font-semibold">{scheme.verificationStatus}</span>
                      {scheme.ruleEffectivePeriod && (
                        <span className="text-slate-400 ml-1">({scheme.ruleEffectivePeriod})</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-between gap-2">
                  <button
                    onClick={() => toggleCompare(scheme.schemeId)}
                    className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg border transition-colors ${
                      isCompared
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {isCompared ? 'Comparing' : '+ Compare'}
                  </button>

                  <Link
                    to={`/schemes/${scheme.schemeId}`}
                    className="flex items-center space-x-1 text-xs font-bold text-amber-600 hover:text-amber-700"
                  >
                    <span>Details & Rules</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
