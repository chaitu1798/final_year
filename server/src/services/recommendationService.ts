import { Scheme, ISchemeDocument } from '../models/Scheme';
import { EligibilityRule, IEligibilityRuleDocument } from '../models/EligibilityRule';
import { DeterministicEligibilityEngine } from './eligibilityEngine';
import { RecommendationResult, SchemeMatchResult } from '../types';

export class RecommendationService {
  /**
   * Generates prioritized personalized scheme recommendations for a citizen profile.
   * Recommendation ranking is strictly decoupled from the legal eligibility gate.
   */
  static async getRecommendations(
    profile: Record<string, any>,
    options: {
      category?: string;
      state?: string;
      includeIneligible?: boolean;
      limit?: number;
    } = {}
  ): Promise<RecommendationResult[]> {
    const userState = options.state || profile.state || 'Andhra Pradesh';
    const query: any = { isActive: true };

    // State filter: Schemes for "All" (Central) or specific state
    if (userState && userState !== 'All') {
      query.state = { $in: ['All', userState] };
    }

    if (options.category && options.category !== 'All') {
      query.category = options.category;
    }

    const schemes: ISchemeDocument[] = await Scheme.find(query);
    const schemeIds = schemes.map((s) => s._id);

    // Fetch all approved eligibility rules for these schemes
    const rules: IEligibilityRuleDocument[] = await EligibilityRule.find({
      schemeId: { $in: schemeIds },
      status: 'approved',
    });

    const rulesBySchemeId = new Map<string, IEligibilityRuleDocument[]>();
    for (const r of rules) {
      const idStr = r.schemeId.toString();
      if (!rulesBySchemeId.has(idStr)) {
        rulesBySchemeId.set(idStr, []);
      }
      rulesBySchemeId.get(idStr)!.push(r);
    }

    const recommendations: RecommendationResult[] = [];

    for (const scheme of schemes) {
      const schemeRules = rulesBySchemeId.get(scheme._id.toString()) || [];
      const matchResult: SchemeMatchResult = DeterministicEligibilityEngine.evaluateScheme(
        scheme,
        schemeRules,
        profile
      );

      // Unless specifically asked, we exclude hard-failing schemes from top recommendations
      if (!options.includeIneligible && matchResult.verdict === 'NOT_ELIGIBLE') {
        continue;
      }

      const { relevanceScore, reasons } = this.calculateRelevanceScore(scheme, matchResult, profile);

      recommendations.push({
        scheme: matchResult,
        relevanceScore,
        relevanceReasons: reasons,
        priorityRank: 0, // Assigned after sorting
      });
    }

    // Sort by relevance score descending
    recommendations.sort((a, b) => b.relevanceScore - a.relevanceScore);

    // Assign 1-based ranks
    recommendations.forEach((rec, idx) => {
      rec.priorityRank = idx + 1;
    });

    if (options.limit && options.limit > 0) {
      return recommendations.slice(0, options.limit);
    }

    return recommendations;
  }

  private static calculateRelevanceScore(
    scheme: ISchemeDocument,
    match: SchemeMatchResult,
    profile: Record<string, any>
  ): { relevanceScore: number; reasons: string[] } {
    let score = 0;
    const reasons: string[] = [];

    // 1. Eligibility status weighting (Primary Gate)
    switch (match.verdict) {
      case 'ELIGIBLE':
        score += 60;
        reasons.push('Verified eligible under official statutory criteria');
        break;
      case 'OFFICIAL_VERIFICATION_REQUIRED':
        score += 50;
        reasons.push('Profile matches statutory criteria; external departmental verification pending');
        break;
      case 'POTENTIALLY_ELIGIBLE':
        score += 40;
        reasons.push('High qualification likelihood; minor profile fields pending confirmation');
        break;
      case 'REQUIRES_MANUAL_VERIFICATION':
        score += 30;
        reasons.push('Requires departmental desk verification');
        break;
      case 'INSUFFICIENT_INFO':
        score += 20;
        reasons.push('Profile details partially match target demographics');
        break;
      case 'NOT_ELIGIBLE':
        score += 5;
        reasons.push('One or more criteria disqualified');
        break;
    }

    // Status weighting: Prioritize active programmes over historical/under-verification
    if (scheme.status === 'HISTORICAL') {
      score -= 30;
      reasons.push('Historical programme (replaced by current successor scheme)');
    } else if (scheme.status === 'UNDER_VERIFICATION') {
      score -= 15;
      reasons.push('Under administrative verification by state department');
    }

    // 2. Demographic & Occupational alignment bonus
    if (profile.occupation && scheme.targetBeneficiaries) {
      const occ = String(profile.occupation).toLowerCase();
      const matchOcc = scheme.targetBeneficiaries.some((b) => b.toLowerCase().includes(occ));
      if (matchOcc) {
        score += 15;
        reasons.push(`Directly targets your occupation (${profile.occupation})`);
      }
    }

    // 3. State affinity bonus (AP State schemes get extra focus for AP residents)
    if (scheme.state === profile.state && scheme.level === 'State') {
      score += 10;
      reasons.push(`Flagship state initiative for ${profile.state} residents`);
    }

    // 4. Financial Benefit magnitude
    if (scheme.benefitAmountINR && scheme.benefitAmountINR > 10000) {
      score += 10;
      reasons.push(`High financial impact (₹${scheme.benefitAmountINR.toLocaleString('en-IN')})`);
    } else if (scheme.benefitType === 'Direct Benefit Transfer') {
      score += 5;
      reasons.push('Direct Benefit Transfer directly to bank account');
    }

    // 5. Special vulnerability bonuses
    if (profile.isBPLCardHolder && scheme.targetBeneficiaries?.some((b) => b.toLowerCase().includes('bpl') || b.toLowerCase().includes('poor'))) {
      score += 8;
      reasons.push('Prioritized for BPL / Antyodaya ration card holders');
    }

    if (profile.hasGirlChild && scheme.tags?.some((t) => t.toLowerCase().includes('girl') || t.toLowerCase().includes('women'))) {
      score += 8;
      reasons.push('Special incentive for families with girl children');
    }

    return {
      relevanceScore: Math.min(score, 100),
      reasons,
    };
  }
}

