import { Injectable, BadRequestException } from '@nestjs/common';
import { GroqService } from '../groq.service';
import { brandingSchema, BrandingOutput, FeasibilityOutput } from '../schemas/groq-validation.schema';

@Injectable()
export class BrandingAgent {
  constructor(private readonly groqService: GroqService) {}

  async generateBranding(selectedBusiness: FeasibilityOutput['selectedBusiness']): Promise<BrandingOutput> {
    const prompt = `
You are an expert branding copywriter specializing in Ramadan businesses.
Create short, punchy branding for the following selected business:

Business Name: ${selectedBusiness.name}
Reason to select: ${selectedBusiness.reason}

Output strictly in JSON format based on this schema:
{
  "brandName": "Catchy short name",
  "tagline": "Short memorable tagline",
  "positioning": "How this business stands out",
  "salesCopy": "1-2 sentences of persuasive sales copy"
}
`;

    const response = await this.groqService.generateJSON(prompt);
    
    // Validate with Zod
    const parsed = brandingSchema.safeParse(response);
    if (!parsed.success) {
      throw new BadRequestException('BrandingAgent failed to generate valid JSON structure.');
    }

    return parsed.data;
  }
}
