import { Injectable, BadRequestException } from '@nestjs/common';
import { GroqService } from '../groq.service';
import {
  mentorAdviceSchema,
  MentorAdviceOutput,
  FeasibilityOutput,
  BrandingOutput,
} from '../schemas/groq-validation.schema';

@Injectable()
export class MentorAdviceAgent {
  constructor(private readonly groqService: GroqService) {}

  private async requestAdvice(
    prompt: string,
    retryCount: number,
  ): Promise<MentorAdviceOutput> {
    const response = await this.groqService.generateJSON(prompt);
    const parsed = mentorAdviceSchema.safeParse(response);

    if (!parsed.success) {
      if (retryCount > 0) {
        return this.requestAdvice(prompt, retryCount - 1);
      }
      throw new BadRequestException(
        'MentorAdviceAgent failed to generate valid JSON structure.',
      );
    }

    return parsed.data;
  }

  async generateAdvice(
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
  ): Promise<MentorAdviceOutput['mentorAdvice']> {
    const prompt = `
You are an experienced business mentor for Ramadan micro-businesses.
Provide step-by-step guidance based on the user's context and financial projection.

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

Rules:
- Keep steps practical and concise.
- Use arrays for marketingStrategy and dailyOperationTips (3-5 items).
- Return ONLY valid JSON. No explanation text.

Output strictly in JSON format:
{
  "mentorAdvice": {
    "firstStep": "string",
    "marketingStrategy": ["string"],
    "dailyOperationTips": ["string"],
    "scaleStrategy": "string"
  }
}
`;

    const result = await this.requestAdvice(prompt, 1);
    return result.mentorAdvice;
  }
}
