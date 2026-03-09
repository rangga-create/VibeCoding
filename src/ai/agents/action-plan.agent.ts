import { Injectable, BadRequestException } from '@nestjs/common';
import { GroqService } from '../groq.service';
import {
  actionPlanSchema,
  ActionPlanOutput,
  FeasibilityOutput,
  BrandingOutput,
  MentorAdviceOutput,
  BusinessScoreOutput,
} from '../schemas/groq-validation.schema';

@Injectable()
export class ActionPlanAgent {
  constructor(private readonly groqService: GroqService) {}

  private async requestPlan(
    prompt: string,
    retryCount: number,
  ): Promise<ActionPlanOutput> {
    const response = await this.groqService.generateJSON(prompt);
    const parsed = actionPlanSchema.safeParse(response);

    if (!parsed.success) {
      if (retryCount > 0) {
        return this.requestPlan(prompt, retryCount - 1);
      }
      throw new BadRequestException(
        'ActionPlanAgent failed to generate valid JSON structure.',
      );
    }

    return parsed.data;
  }

  async generatePlan(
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
  ): Promise<ActionPlanOutput['actionPlan']> {
    const prompt = `
You are a startup launch mentor.
Create a 7-day launch plan for the selected business.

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

Rules:
- Day 1 to Day 7 must be concise, actionable steps.
- Return ONLY valid JSON. No explanation text.

Output strictly in JSON format:
{
  "actionPlan": {
    "day1": "string",
    "day2": "string",
    "day3": "string",
    "day4": "string",
    "day5": "string",
    "day6": "string",
    "day7": "string"
  }
}
`;

    const result = await this.requestPlan(prompt, 1);
    return result.actionPlan;
  }
}
