import { Injectable, BadRequestException } from '@nestjs/common';
import { GroqService } from '../groq.service';
import { feasibilitySchema, FeasibilityOutput, OpportunityOutput } from '../schemas/groq-validation.schema';

@Injectable()
export class FeasibilityAgent {
  constructor(private readonly groqService: GroqService) {}

  async selectBestIdea(ideas: OpportunityOutput['ideas']): Promise<FeasibilityOutput> {
    const prompt = `
You are an expert business analyst.
Evaluate the following 3 Ramadan business ideas.
Score them based on feasibility, risk, and demand.
Select exactly ONE best idea.

Ideas:
${JSON.stringify(ideas, null, 2)}

Output strictly in JSON format based on this schema:
{
  "selectedBusiness": {
    "name": "Name of best idea",
    "reason": "Why this is the best idea",
    "riskLevel": "Low/Medium/High",
    "estimatedDemand": "High/Medium/Low"
  }
}
`;

    const response = await this.groqService.generateJSON(prompt);
    
    // Validate with Zod
    const parsed = feasibilitySchema.safeParse(response);
    if (!parsed.success) {
      throw new BadRequestException('FeasibilityAgent failed to generate valid JSON structure.');
    }

    return parsed.data;
  }
}
