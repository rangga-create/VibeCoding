import { Injectable, BadRequestException } from '@nestjs/common';
import { GroqService } from '../groq.service';
import { opportunitySchema, OpportunityOutput } from '../schemas/groq-validation.schema';

@Injectable()
export class OpportunityAgent {
  constructor(private readonly groqService: GroqService) {}

  async generateIdeas(
    modal: number,
    kota: string,
    targetMarket: string,
    skill: string,
    waktuTersedia: string,
  ): Promise<OpportunityOutput> {
    const prompt = `
You are an expert business consultant specializing in Ramadan opportunities.
Based on the following user profile, generate exactly 3 business ideas suitable for Ramadan.

User Profile:
- Modal (Capital): ${modal}
- Kota (City): ${kota}
- Target Market: ${targetMarket}
- Skill/Experience: ${skill}
- Waktu Tersedia (Available Time): ${waktuTersedia}

Output strictly in JSON format based on this schema:
{
  "ideas": [
    {
      "name": "Business Name",
      "description": "Short explanation of the business",
      "estimatedDemand": "High/Medium/Low with brief reason",
      "difficulty": "Easy/Medium/Hard"
    }
  ]
}
`;

    const response = await this.groqService.generateJSON(prompt);
    
    // Validate with Zod
    const parsed = opportunitySchema.safeParse(response);
    if (!parsed.success) {
      throw new BadRequestException('OpportunityAgent failed to generate valid JSON structure.');
    }

    return parsed.data;
  }
}
