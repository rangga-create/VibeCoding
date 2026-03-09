import { Injectable, BadRequestException } from '@nestjs/common';
import { GroqService } from '../groq.service';
import {
  pitchDeckSchema,
  PitchDeckOutput,
  FeasibilityOutput,
  BrandingOutput,
  MentorAdviceOutput,
  BusinessScoreOutput,
  ActionPlanOutput,
  MarketInsightOutput,
} from '../schemas/groq-validation.schema';

@Injectable()
export class PitchDeckAgent {
  constructor(private readonly groqService: GroqService) {}

  private async requestDeck(
    prompt: string,
    retryCount: number,
  ): Promise<PitchDeckOutput> {
    const response = await this.groqService.generateJSON(prompt);
    const parsed = pitchDeckSchema.safeParse(response);

    if (!parsed.success) {
      if (retryCount > 0) {
        return this.requestDeck(prompt, retryCount - 1);
      }
      throw new BadRequestException(
        'PitchDeckAgent failed to generate valid JSON structure.',
      );
    }

    return parsed.data;
  }

  async generateDeck(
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
    marketInsight: MarketInsightOutput['marketInsight'],
  ): Promise<PitchDeckOutput['pitchDeck']> {
    const prompt = `
You are a startup pitch deck writer.
Create a concise pitch deck summary for the business.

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
- Market Insight: ${JSON.stringify(marketInsight)}

Rules:
- Keep each field to 1-2 sentences.
- Return ONLY valid JSON. No explanation text.

Output strictly in JSON format:
{
  "pitchDeck": {
    "problem": "string",
    "solution": "string",
    "marketOpportunity": "string",
    "product": "string",
    "revenueModel": "string",
    "financialHighlight": "string",
    "goToMarket": "string"
  }
}
`;

    const result = await this.requestDeck(prompt, 1);
    return result.pitchDeck;
  }
}
