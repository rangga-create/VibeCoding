export interface BusinessScore {
  successProbability: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  competitionLevel: 'Low' | 'Medium' | 'High';
  demandLevel: 'Low' | 'Medium' | 'High';
  businessScore: number;
}
