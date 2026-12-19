import { SchemeIngestionService } from '../services/schemeIngestionService';
import { verifiedSchemesSeedData } from './seedSchemes';

export async function seedVerifiedSchemes(): Promise<{ importedCount: number; updatedCount: number; totalRules: number }> {
  console.log('[Seed] Ingesting verified Central & Andhra Pradesh Government schemes dataset...');
  const result = await SchemeIngestionService.importSchemesBatch(verifiedSchemesSeedData);
  console.log(`[Seed] Ingested ${result.importedCount} new schemes, updated ${result.updatedCount} schemes, configured ${result.totalRules} approved eligibility rules.`);
  return result;
}

