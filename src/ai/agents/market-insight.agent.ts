import { Injectable, BadRequestException } from '@nestjs/common';
import { GroqService } from '../groq.service';
import {
  marketInsightSchema,
  MarketInsightOutput,
  FeasibilityOutput,
  BrandingOutput,
  MentorAdviceOutput,
  BusinessScoreOutput,
  ActionPlanOutput,
} from '../schemas/groq-validation.schema';

@Injectable()
export class MarketInsightAgent {
  constructor(private readonly groqService: GroqService) {}

  private async requestInsight(
    prompt: string,
    retryCount: number,
  ): Promise<MarketInsightOutput> {
    const response = await this.groqService.generateJSON(prompt);
    const parsed = marketInsightSchema.safeParse(response);

    if (!parsed.success) {
      if (retryCount > 0) {
        return this.requestInsight(prompt, retryCount - 1);
      }
      throw new BadRequestException(
        'MarketInsightAgent failed to generate valid JSON structure.',
      );
    }

    return parsed.data;
  }

  async generateInsight(
    modal: number,
    kota: string,
    targetMarket: string,
    skill: string,
    waktuTersedia: string,
    selectedBusiness: FeasibilityOutput['selectedBusiness'],
    branding: BrandingOutput,
    financialProjection: {
      modalAwal: number;
      biayaProduksiPerHari: number;
      hargaJualPerItem: number;
      estimasiTerjualPerHari: number;
      revenuePerHari: number;
      profitPerHari: number;
      profit30Hari: number;
    },
    mentorAdvice: MentorAdviceOutput['mentorAdvice'],
    businessScore: BusinessScoreOutput['businessScore'],
    actionPlan: ActionPlanOutput['actionPlan'],
  ): Promise<MarketInsightOutput['marketInsight']> {
    const prompt = `
You are a market research analyst focusing on Ramadan seasonal demand.
Analyze local market conditions based on the user's city and target market.

Context:
- Modal Awal (Capital): ${modal}
- Kota (City): ${kota}
- Target Market: ${targetMarket}
- Skill/Experience: ${skill}
- Waktu Tersedia (Available Time): ${waktuTersedia}
- Selected Business: ${selectedBusiness.name}
- Business Reason: ${selectedBusiness.reason}
- Branding: ${branding.brandName} | ${branding.tagline} | ${branding.positioning}
- Financial Projection: ${JSON.stringify(financialProjection)}
- Mentor Advice: ${JSON.stringify(mentorAdvice)}
- Business Score: ${JSON.stringify(businessScore)}
- Action Plan: ${JSON.stringify(actionPlan)}

Rules:
- Return ONLY valid JSON. No explanation text.
- Use concise, actionable insights.

Output strictly in JSON format:
{
  "marketInsight": {
    "ramadanTrend": "string",
    "targetCustomers": ["string"],
    "bestSellingLocations": ["string"],
    "peakSellingTime": "string",
    "differentiationStrategy": "string"
  }
}
`;

    const result = await this.requestInsight(prompt, 1);
    return result.marketInsight;
  }
}
