const fs = require('fs');
const path = require('path');

const seedScriptPath = path.join(__dirname, 'generate_seed_schemes.js');
let code = fs.readFileSync(seedScriptPath, 'utf8');

const schemeEvidence = {
  'pm-kisan': {
    effectiveFrom: '2019-02-24',
    effectiveTo: 'Present',
    sourceDocumentReference: 'PM-KISAN Operational Guidelines, Ministry of Agriculture & Farmers Welfare, GoI',
    ruleEffectivePeriod: '2019-02-24 to Present',
  },
  'pmay-g': {
    effectiveFrom: '2016-11-20',
    effectiveTo: 'Present',
    sourceDocumentReference: 'PMAY-G Framework for Implementation, Ministry of Rural Development, GoI',
    ruleEffectivePeriod: '2016-11-20 to Present',
  },
  'pm-jay': {
    effectiveFrom: '2018-09-23',
    effectiveTo: 'Present',
    sourceDocumentReference: 'National Health Authority (NHA) Guidelines & Chapter 3 Operational Framework, GoI',
    ruleEffectivePeriod: '2018-09-23 to Present',
  },
  'sukanya-samriddhi': {
    effectiveFrom: '2015-01-22',
    effectiveTo: 'Present',
    sourceDocumentReference: 'Sukanya Samriddhi Account Rules 2019 (GSR 914(E)), Ministry of Finance, GoI',
    ruleEffectivePeriod: '2015-01-22 to Present',
  },
  'pm-sym': {
    effectiveFrom: '2019-02-15',
    effectiveTo: 'Present',
    sourceDocumentReference: 'Notification No. S.O. 764(E), Ministry of Labour and Employment, GoI',
    ruleEffectivePeriod: '2019-02-15 to Present',
  },
  'pm-svanidhi': {
    effectiveFrom: '2020-06-01',
    effectiveTo: 'Present',
    sourceDocumentReference: 'PM SVANidhi Scheme Guidelines, Ministry of Housing and Urban Affairs, GoI',
    ruleEffectivePeriod: '2020-06-01 to Present',
  },
  'ignoaps': {
    effectiveFrom: '1995-08-15',
    effectiveTo: 'Present',
    sourceDocumentReference: 'National Social Assistance Programme (NSAP) Guidelines 2014, MoRD, GoI',
    ruleEffectivePeriod: '1995-08-15 to Present',
  },
  'annadata-sukhibhava': {
    effectiveFrom: '2025-08-02',
    effectiveTo: 'Present',
    sourceDocumentReference: 'Annadata Sukhibhava Operational Framework 2024 / Implementation Order dated 02.08.2025, Dept of Agriculture & Cooperation, AP',
    ruleEffectivePeriod: '2025-08-02 to Present (Launched 2 August 2025)',
  },
  'ysr-rythu-bharosa': {
    effectiveFrom: '2019-10-15',
    effectiveTo: '2024-05-31',
    sourceDocumentReference: 'G.O.Ms.No. 113 Agriculture & Cooperation Dept AP dated 09.10.2019',
    ruleEffectivePeriod: '2019-10-15 to 2024-05-31 (Historical)',
  },
  'thalliki-vandanam': {
    effectiveFrom: '2025-06-01',
    effectiveTo: 'Present',
    sourceDocumentReference: 'Department of School Education Guidelines 2024-25 / Super Six Initiative, Govt of AP',
    ruleEffectivePeriod: 'Academic Year 2025-26 to 2026-27 (Commenced AY 2025-26)',
  },
  'jagananna-amma-vodi': {
    effectiveFrom: '2020-01-09',
    effectiveTo: '2024-05-31',
    sourceDocumentReference: 'G.O.Ms.No. 79 School Education Dept, Govt of AP dated 04.11.2019',
    ruleEffectivePeriod: '2020-01-09 to 2024-05-31 (Historical)',
  },
  'ntr-bharosa-pension': {
    effectiveFrom: '2024-07-01',
    effectiveTo: 'Present',
    sourceDocumentReference: 'G.O.Ms.No. 43 Panchayat Raj and Rural Development Department, Government of Andhra Pradesh, dated 13.06.2024',
    ruleEffectivePeriod: '2024-07-01 to Present (G.O.Ms.No. 43 dated 13.06.2024)',
  },
  'ysr-pension-kanuka': {
    effectiveFrom: '2019-06-01',
    effectiveTo: '2024-06-30',
    sourceDocumentReference: 'G.O.Ms.No. 103 Panchayat Raj & Rural Development Dept, AP dated 30.05.2019',
    ruleEffectivePeriod: '2019-06-01 to 2024-06-30 (Historical)',
  },
  'ysr-aarogyasri': {
    effectiveFrom: '2023-12-18',
    effectiveTo: 'Present',
    sourceDocumentReference: 'G.O.Ms.No. 154 HM&FW Dept dated 18.12.2023 & Universal Health Policy G.O.Ms.No. 122 HM&FW Dept, AP',
    ruleEffectivePeriod: '2023-12-18 to Present (Universal Limit ₹25 Lakhs)',
  },
  'ysr-cheyutha': {
    effectiveFrom: '2020-08-12',
    effectiveTo: '2024-05-31 (Under Review)',
    sourceDocumentReference: 'G.O.Ms.No. 59 Social Welfare Dept, AP (Awaiting 2024-2025 continuation G.O.)',
    ruleEffectivePeriod: '2020-08-12 to 2024-05-31 (Under Review)',
  },
  'ysr-sunna-vaddi': {
    effectiveFrom: '2019-10-01',
    effectiveTo: '2024-05-31 (Under Review)',
    sourceDocumentReference: 'G.O.Ms.No. 33 PR&RD Dept AP (Awaiting review)',
    ruleEffectivePeriod: '2019-10-01 to 2024-05-31 (Under Review)',
  },
};

// Update G.O. references in code
code = code.replace(/G\.O\.Ms\.No\. ?37/g, 'G.O.Ms.No. 43');

// For each scheme, find its block and add effectiveFrom, effectiveTo, sourceDocumentReference right after ruleEffectivePeriod
for (const [sId, meta] of Object.entries(schemeEvidence)) {
  const schemeMarker = `schemeId: '${sId}',`;
  const idx = code.indexOf(schemeMarker);
  if (idx === -1) {
    console.warn('Scheme not found:', sId);
    continue;
  }
  
  // Find ruleEffectivePeriod after this marker
  const ruleEffIdx = code.indexOf('ruleEffectivePeriod:', idx);
  const endLineIdx = code.indexOf('\n', ruleEffIdx);
  
  const originalLine = code.substring(ruleEffIdx, endLineIdx);
  const replacement = `ruleEffectivePeriod: '${meta.ruleEffectivePeriod.replace(/'/g, "\\'")}',\n    effectiveFrom: '${meta.effectiveFrom}',\n    effectiveTo: '${meta.effectiveTo}',\n    sourceDocumentReference: '${meta.sourceDocumentReference.replace(/'/g, "\\'")}',`;
  
  code = code.substring(0, ruleEffIdx) + replacement + code.substring(endLineIdx + 1);
  console.log('Successfully updated scheme:', sId);
}

fs.writeFileSync(seedScriptPath, code, 'utf8');
console.log('Successfully updated generate_seed_schemes.js with exact evidence fields.');

