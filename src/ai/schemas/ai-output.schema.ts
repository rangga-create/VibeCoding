import { z } from 'zod';

export const aiOutputSchema = z.object({
  selectedBusiness: z.object({
    name: z.string().min(1, 'Name is required'),
    reason: z.string().min(1, 'Reason is required'),
    riskLevel: z.string().min(1, 'Risk Level is required'),
    estimatedDemand: z.string().min(1, 'Estimated Demand is required'),
  }),
  financialProjection: z.object({
    modalAwal: z.number().min(0),
    biayaProduksiPerHari: z.number().min(0),
    hargaJualPerItem: z.number().min(0),
    estimasiTerjualPerHari: z.number().min(0),
    revenuePerHari: z.number().min(0),
    profitPerHari: z.number().min(0),
    profit30Hari: z.number().min(0),
  }),
  mentorAdvice: z.object({
    firstStep: z.string().min(1, 'First step is required'),
    marketingStrategy: z.array(z.string().min(1)).min(1),
    dailyOperationTips: z.array(z.string().min(1)).min(1),
    scaleStrategy: z.string().min(1, 'Scale strategy is required'),
  }),
  businessScore: z.object({
    successProbability: z.number().min(0).max(100),
    riskLevel: z.enum(['Low', 'Medium', 'High']),
    competitionLevel: z.enum(['Low', 'Medium', 'High']),
    demandLevel: z.enum(['Low', 'Medium', 'High']),
    businessScore: z.number().min(0).max(100),
  }),
  actionPlan: z.object({
    day1: z.string().min(1, 'Day 1 is required'),
    day2: z.string().min(1, 'Day 2 is required'),
    day3: z.string().min(1, 'Day 3 is required'),
    day4: z.string().min(1, 'Day 4 is required'),
    day5: z.string().min(1, 'Day 5 is required'),
    day6: z.string().min(1, 'Day 6 is required'),
    day7: z.string().min(1, 'Day 7 is required'),
  }),
  marketInsight: z.object({
    ramadanTrend: z.string().min(1, 'Ramadan trend is required'),
    targetCustomers: z.array(z.string().min(1)).min(1),
    bestSellingLocations: z.array(z.string().min(1)).min(1),
    peakSellingTime: z.string().min(1, 'Peak selling time is required'),
    differentiationStrategy: z.string().min(1, 'Differentiation strategy is required'),
  }),
  pitchDeck: z.object({
    problem: z.string().min(1, 'Problem is required'),
    solution: z.string().min(1, 'Solution is required'),
    marketOpportunity: z.string().min(1, 'Market opportunity is required'),
    product: z.string().min(1, 'Product is required'),
    revenueModel: z.string().min(1, 'Revenue model is required'),
    financialHighlight: z.string().min(1, 'Financial highlight is required'),
    goToMarket: z.string().min(1, 'Go-to-market is required'),
  }),
  branding: z.object({
    brandName: z.string().min(1, 'Brand Name is required'),
    tagline: z.string().min(1, 'Tagline is required'),
    positioning: z.string().min(1, 'Positioning is required'),
    salesCopy: z.string().min(1, 'Sales Copy is required'),
  }),
  decisionInsight: z.object({
    whyThisBusinessWins: z.string(),
    mainRiskFactor: z.string(),
    criticalSuccessAction: z.string(),
  }),
  confidenceScore: z.number().min(0).max(100),
});

export type AiOutput = z.infer<typeof aiOutputSchema>;
