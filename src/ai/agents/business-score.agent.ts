import { Injectable, BadRequestException } from '@nestjs/common';
import { GroqService } from '../groq.service';
import {
  businessScoreSchema,
  BusinessScoreOutput,
  FeasibilityOutput,
  BrandingOutput,
  MentorAdviceOutput,
} from '../schemas/groq-validation.schema';

@Injectable()
export class BusinessScoreAgent {
  constructor(private readonly groqService: GroqService) {}

  private async requestScore(
    prompt: string,
    retryCount: number,
  ): Promise<BusinessScoreOutput> {
    const response = await this.groqService.generateJSON(prompt);
    const parsed = businessScoreSchema.safeParse(response);

    if (!parsed.success) {
      if (retryCount > 0) {
        return this.requestScore(prompt, retryCount - 1);
      }
      throw new BadRequestException(
        'BusinessScoreAgent failed to generate valid JSON structure.',
      );
    }

    return parsed.data;
  }

  async generateScore(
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
  ): Promise<BusinessScoreOutput['businessScore']> {
    const prompt = `
You are a business feasibility analyst.
Evaluate the business viability and success probability.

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

Rules:
- successProbability is 0-100.
- businessScore is 0-100.
- riskLevel, competitionLevel, demandLevel must be: Low, Medium, or High.
- Return ONLY valid JSON. No explanation text.

Output strictly in JSON format:
{
  "businessScore": {
    "successProbability": 0,
    "riskLevel": "Low",
    "competitionLevel": "Low",
    "demandLevel": "Low",
    "businessScore": 0
  }
}
`;

    const result = await this.requestScore(prompt, 1);
    return result.businessScore;
  }
}
