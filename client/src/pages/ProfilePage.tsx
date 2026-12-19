import React, { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { 
  UserCheck, 
  MapPin, 
  Briefcase, 
  Wheat, 
  Users, 
  Save, 
  AlertCircle, 
  CheckCircle2 
} from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    age: '' as number | '',
    gender: 'male',
    casteCategory: 'OBC',
    maritalStatus: 'married',
    state: 'Andhra Pradesh',
    district: 'Guntur',
    residenceArea: 'rural',
    occupation: 'farmer',
    annualIncomeINR: '' as number | '',
    isBPLCardHolder: true,
    rationCardType: 'BPL',
    isIncomeTaxPayer: false,
    isFarmer: true,
    landOwnershipAcres: '' as number | '',
    isTenantFarmer: false,
    educationLevel: 'secondary',
    isCurrentlyEnrolledStudent: false,
    familySize: 4,
    hasGirlChild: true,
    girlChildAge: 10,
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await apiRequest('/profile');
        const p = res.data.profile;
        if (p) {
          setFormData({
            age: p.age ?? '',
            gender: p.gender || 'male',
            casteCategory: p.casteCategory || 'OBC',
            maritalStatus: p.maritalStatus || 'married',
            state: p.state || 'Andhra Pradesh',
            district: p.district || 'Guntur',
            residenceArea: p.residenceArea || 'rural',
            occupation: p.occupation || 'farmer',
            annualIncomeINR: p.annualIncomeINR ?? '',
            isBPLCardHolder: p.isBPLCardHolder ?? true,
            rationCardType: p.rationCardType || 'BPL',
            isIncomeTaxPayer: p.isIncomeTaxPayer ?? false,
            isFarmer: p.isFarmer ?? true,
            landOwnershipAcres: p.landOwnershipAcres ?? '',
            isTenantFarmer: p.isTenantFarmer ?? false,
            educationLevel: p.educationLevel || 'secondary',
            isCurrentlyEnrolledStudent: p.isCurrentlyEnrolledStudent ?? false,
            familySize: p.familySize ?? 4,
            hasGirlChild: p.hasGirlChild ?? true,
            girlChildAge: p.girlChildAge ?? 10,
          });
        }
      } catch (err) {
        setErrorMsg('Failed to fetch existing profile');
      }
    };

    fetchProfile();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      const payload = {
        ...formData,
        age: formData.age === '' ? undefined : Number(formData.age),
        annualIncomeINR: formData.annualIncomeINR === '' ? undefined : Number(formData.annualIncomeINR),
        landOwnershipAcres: formData.landOwnershipAcres === '' ? 0 : Number(formData.landOwnershipAcres),
      };

      await apiRequest('/profile', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      setSuccessMsg('Citizen Profile successfully updated and saved!');
    } catch (err) {
      setErrorMsg((err as Error).message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="bg-white rounded-xl p-6 sm:p-10 border border-stone-200 space-y-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-950 tracking-tight flex items-center space-x-2.5">
            <UserCheck className="w-7 h-7 text-[#0F2942]" />
            <span>Citizen Profile & Eligibility Parameters</span>
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 mt-1">
            These parameters are used by our deterministic rule engine to verify your entitlement to government schemes.
          </p>
        </div>

        {successMsg && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center space-x-2 text-emerald-800 text-xs font-semibold">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center space-x-2 text-red-800 text-xs font-semibold">
            <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Section 1: Demographics */}
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2 pb-2 border-b border-slate-100">
              <UserCheck className="w-4 h-4 text-amber-600" />
              <span>Demographic Information</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Age (Years)</label>
                <input
                  type="number"
                  min="0"
                  max="120"
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: e.target.value === '' ? '' : Number(e.target.value) })}
                  placeholder="e.g. 42"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Gender</label>
                <select
                  value={formData.gender}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="transgender">Transgender</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Caste Category</label>
                <select
                  value={formData.casteCategory}
                  onChange={(e) => setFormData({ ...formData, casteCategory: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="General">General / OC</option>
                  <option value="OBC">BC / OBC (Backward Class)</option>
                  <option value="SC">SC (Scheduled Caste)</option>
                  <option value="ST">ST (Scheduled Tribe)</option>
                  <option value="EWS">EWS (Economically Weaker Section)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Location */}
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2 pb-2 border-b border-slate-100">
              <MapPin className="w-4 h-4 text-amber-600" />
              <span>Location & Residence</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">State / UT</label>
                <select
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white font-semibold text-slate-800"
                >
                  <option value="Andhra Pradesh">Andhra Pradesh</option>
                  <option value="Telangana">Telangana</option>
                  <option value="Karnataka">Karnataka</option>
                  <option value="Tamil Nadu">Tamil Nadu</option>
                  <option value="Maharashtra">Maharashtra</option>
                  <option value="Uttar Pradesh">Uttar Pradesh</option>
                  <option value="Bihar">Bihar</option>
                  <option value="All">Other State</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">District</label>
                <input
                  type="text"
                  value={formData.district}
                  onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                  placeholder="e.g. Guntur, Krishna"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Area Type</label>
                <select
                  value={formData.residenceArea}
                  onChange={(e) => setFormData({ ...formData, residenceArea: e.target.value as any })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="rural">Rural (Village / Gram Panchayat)</option>
                  <option value="urban">Urban (Town / City / Municipality)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 3: Occupation & Income */}
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2 pb-2 border-b border-slate-100">
              <Briefcase className="w-4 h-4 text-amber-600" />
              <span>Economic & Occupational Details</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Primary Occupation</label>
                <select
                  value={formData.occupation}
                  onChange={(e) => {
                    const occ = e.target.value;
                    setFormData({
                      ...formData,
                      occupation: occ,
                      isFarmer: occ === 'farmer',
                      isCurrentlyEnrolledStudent: occ === 'student',
                    });
                  }}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white capitalize"
                >
                  <option value="farmer">Farmer (రైతు / किसान)</option>
                  <option value="daily_wage">Daily Wage Worker / Labourer</option>
                  <option value="student">Student (విద్యార్థి / छात्र)</option>
                  <option value="artisan">Artisan / Weaver / Craftsman</option>
                  <option value="self_employed">Small Business / Street Vendor</option>
                  <option value="unemployed">Unemployed Youth</option>
                  <option value="homemaker">Homemaker</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Annual Household Income (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={formData.annualIncomeINR}
                  onChange={(e) => setFormData({ ...formData, annualIncomeINR: e.target.value === '' ? '' : Number(e.target.value) })}
                  placeholder="e.g. 120000"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Ration Card Type</label>
                <select
                  value={formData.rationCardType}
                  onChange={(e) => {
                    const rc = e.target.value as any;
                    setFormData({
                      ...formData,
                      rationCardType: rc,
                      isBPLCardHolder: rc === 'BPL' || rc === 'AAY',
                    });
                  }}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="BPL">White Card / BPL (Below Poverty Line)</option>
                  <option value="AAY">Antyodaya Anna Yojana (AAY)</option>
                  <option value="APL">Pink Card / APL (Above Poverty Line)</option>
                  <option value="None">No Ration Card</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-2 text-xs font-semibold text-slate-700">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isIncomeTaxPayer}
                  onChange={(e) => setFormData({ ...formData, isIncomeTaxPayer: e.target.checked })}
                  className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4"
                />
                <span>Household Pays Income Tax</span>
              </label>

              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isFarmer}
                  onChange={(e) => setFormData({ ...formData, isFarmer: e.target.checked })}
                  className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4"
                />
                <span>Household Engaged in Farming</span>
              </label>
            </div>
          </div>

          {/* Section 4: Agricultural Land Details (Crucial for AP Rythu Bharosa & PM Kisan) */}
          {formData.isFarmer && (
            <div className="space-y-4 p-5 bg-amber-50/50 rounded-2xl border border-amber-200/80">
              <h2 className="text-base font-bold text-amber-950 flex items-center space-x-2 pb-2 border-b border-amber-200">
                <Wheat className="w-4 h-4 text-amber-700" />
                <span>Agricultural Landholding Details</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-amber-900 uppercase mb-1">
                    Cultivable Land Owned (Acres)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={formData.landOwnershipAcres}
                    onChange={(e) => setFormData({ ...formData, landOwnershipAcres: e.target.value === '' ? '' : Number(e.target.value) })}
                    placeholder="e.g. 2.5"
                    className="w-full px-3.5 py-2 rounded-xl border border-amber-300 text-sm bg-white"
                  />
                  <p className="text-[11px] text-amber-800 mt-1">
                    Small/Marginal farmer status typically requires &le; 5.0 acres.
                  </p>
                </div>

                <div className="flex items-center pt-5">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isTenantFarmer}
                      onChange={(e) => setFormData({ ...formData, isTenantFarmer: e.target.checked })}
                      className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4"
                    />
                    <span className="text-xs font-bold text-amber-950">
                      I am a Tenant / Lease Farmer (CCRC holder)
                    </span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Section 5: Family & Dependents */}
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2 pb-2 border-b border-slate-100">
              <Users className="w-4 h-4 text-amber-600" />
              <span>Family & Children Information</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Total Family Members</label>
                <input
                  type="number"
                  min="1"
                  value={formData.familySize}
                  onChange={(e) => setFormData({ ...formData, familySize: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="sm:col-span-2 flex flex-col justify-center">
                <label className="flex items-center space-x-2 cursor-pointer mb-2">
                  <input
                    type="checkbox"
                    checked={formData.hasGirlChild}
                    onChange={(e) => setFormData({ ...formData, hasGirlChild: e.target.checked })}
                    className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4"
                  />
                  <span className="text-xs font-semibold text-slate-800">
                    Have Girl Child in Household (Eligible for Sukanya Samriddhi & Amma Vodi)
                  </span>
                </label>

                {formData.hasGirlChild && (
                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-slate-500">Girl child age:</span>
                    <input
                      type="number"
                      min="0"
                      max="25"
                      value={formData.girlChildAge}
                      onChange={(e) => setFormData({ ...formData, girlChildAge: Number(e.target.value) })}
                      className="w-20 px-2 py-1 rounded-lg border border-slate-300 text-xs"
                    />
                    <span className="text-xs text-slate-500">years</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center space-x-2 px-8 py-3 rounded-xl text-sm font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 transition-all shadow-md shadow-amber-600/20"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving Profile...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
