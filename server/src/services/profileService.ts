import { CitizenProfile, ICitizenProfileDocument } from '../models/CitizenProfile';

export class ProfileService {
  static async getProfileByUserId(userId: string): Promise<ICitizenProfileDocument | null> {
    let profile = await CitizenProfile.findOne({ userId });
    if (!profile) {
      profile = await CitizenProfile.create({
        userId,
        state: 'Andhra Pradesh',
        profileCompletenessPercentage: 10,
      });
    }
    return profile;
  }

  static async updateProfile(userId: string, updateData: Partial<ICitizenProfileDocument>) {
    let profile = await CitizenProfile.findOne({ userId });
    if (!profile) {
      profile = new CitizenProfile({ userId });
    }

    // Apply allowed fields
    const allowedFields: (keyof ICitizenProfileDocument)[] = [
      'age',
      'gender',
      'casteCategory',
      'maritalStatus',
      'isPhysicallyDisabled',
      'disabilityPercentage',
      'state',
      'district',
      'residenceArea',
      'occupation',
      'annualIncomeINR',
      'isBPLCardHolder',
      'rationCardType',
      'isIncomeTaxPayer',
      'isFarmer',
      'landOwnershipAcres',
      'isTenantFarmer',
      'educationLevel',
      'isCurrentlyEnrolledStudent',
      'familySize',
      'hasGirlChild',
      'girlChildAge',
      'dependents',
    ];

    allowedFields.forEach((field) => {
      if (field in updateData && (updateData as any)[field] !== undefined) {
        (profile as any)[field] = (updateData as any)[field];
      }
    });

    // Recompute completeness percentage
    profile.profileCompletenessPercentage = this.calculateCompleteness(profile);

    await profile.save();
    return profile;
  }

  static calculateCompleteness(profile: ICitizenProfileDocument): number {
    const trackedKeys = [
      'age',
      'gender',
      'casteCategory',
      'state',
      'district',
      'occupation',
      'annualIncomeINR',
      'isBPLCardHolder',
      'isFarmer',
      'educationLevel',
      'familySize',
    ];

    let filledCount = 0;
    trackedKeys.forEach((key) => {
      const val = (profile as any)[key];
      if (val !== undefined && val !== null && val !== '') {
        filledCount++;
      }
    });

    return Math.round((filledCount / trackedKeys.length) * 100);
  }
}

