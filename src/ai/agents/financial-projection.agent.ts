import { Injectable, BadRequestException } from '@nestjs/common';
import { GroqService } from '../groq.service';
import { financialProjectionSchema, FinancialProjectionOutput, FeasibilityOutput } from '../schemas/groq-validation.schema';

@Injectable()
export class FinancialProjectionAgent {
  constructor(private readonly groqService: GroqService) {}

  private async requestProjection(
    prompt: string,
    retryCount: number,
  ): Promise<FinancialProjectionOutput> {
    const response = await this.groqService.generateJSON(prompt);
    const parsed = financialProjectionSchema.safeParse(response);

    if (!parsed.success) {
      if (retryCount > 0) {
        return this.requestProjection(prompt, retryCount - 1);
      }
      throw new BadRequestException(
        'FinancialProjectionAgent failed to generate valid JSON structure.',
      );
    }

    return parsed.data;
  }

  async generateProjection(
    modal: number,
    kota: string,
    targetMarket: string,
    skill: string,
    waktuTersedia: string,
    selectedBusiness: FeasibilityOutput['selectedBusiness'],
  ): Promise<FinancialProjectionOutput['financialProjection']> {
    const prompt = `
You are a financial analyst specializing in Ramadan micro-businesses.
Create a realistic 30-day Ramadan financial simulation for the selected business.

Context:
- Modal Awal (Capital): ${modal}
- Kota (City): ${kota}
- Target Market: ${targetMarket}
- Skill/Experience: ${skill}
- Waktu Tersedia (Available Time): ${waktuTersedia}
- Selected Business: ${selectedBusiness.name}
- Reason: ${selectedBusiness.reason}

Rules:
- Use ONLY numbers (no currency symbols, no strings).
- Use Modal Awal equal to the provided capital.
- Calculate:
  revenuePerHari = hargaJualPerItem * estimasiTerjualPerHari
  profitPerHari = revenuePerHari - biayaProduksiPerHari
  profit30Hari = profitPerHari * 30

Output strictly in JSON format:
{
  "financialProjection": {
    "modalAwal": 0,
    "biayaProduksiPerHari": 0,
    "hargaJualPerItem": 0,
    "estimasiTerjualPerHari": 0,
    "revenuePerHari": 0,
    "profitPerHari": 0,
    "profit30Hari": 0
  }
}
`;

    const result = await this.requestProjection(prompt, 1);
    return result.financialProjection;
  }
}
