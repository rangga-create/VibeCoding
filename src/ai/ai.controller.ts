import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { OpportunityAgent } from './agents/opportunity.agent';
import { FeasibilityAgent } from './agents/feasibility.agent';
import { BrandingAgent } from './agents/branding.agent';
import { FinancialProjectionAgent } from './agents/financial-projection.agent';
import { MentorAdviceAgent } from './agents/mentor-advice.agent';
import { BusinessScoreAgent } from './agents/business-score.agent';
import { ActionPlanAgent } from './agents/action-plan.agent';
import { MarketInsightAgent } from './agents/market-insight.agent';
import { PitchDeckAgent } from './agents/pitch-deck.agent';
import { finalAiOutputSchema } from './schemas/groq-validation.schema';

class GenerateBusinessDto {
  modal: number;
  kota: string;
  targetMarket: string;
  skill: string;
  waktuTersedia: string;
}

@Controller('ai')
export class AiController {
  constructor(
    private readonly opportunityAgent: OpportunityAgent,
    private readonly feasibilityAgent: FeasibilityAgent,
    private readonly brandingAgent: BrandingAgent,
    private readonly financialProjectionAgent: FinancialProjectionAgent,
    private readonly mentorAdviceAgent: MentorAdviceAgent,
    private readonly businessScoreAgent: BusinessScoreAgent,
    private readonly actionPlanAgent: ActionPlanAgent,
    private readonly marketInsightAgent: MarketInsightAgent,
    private readonly pitchDeckAgent: PitchDeckAgent,
  ) {}

  @Post('generate-business')
  @HttpCode(HttpStatus.OK)
  async generateBusiness(@Body() body: GenerateBusinessDto): Promise<any> {
    const { modal, kota, targetMarket, skill, waktuTersedia } = body;

    try {
      // 1. Opportunity Phase
      console.log('Starting Opportunity Agent...');
      const opportunityResult = await this.opportunityAgent.generateIdeas(
        modal,
        kota,
        targetMarket,
        skill,
        waktuTersedia,
      );
      console.log('Opportunity Agent completed:', opportunityResult);

      // 2. Feasibility Phase
      console.log('Starting Feasibility Agent...');
      const feasibilityResult = await this.feasibilityAgent.selectBestIdea(opportunityResult.ideas);
      const selectedBusiness = feasibilityResult.selectedBusiness;
      console.log('Feasibility Agent completed:', selectedBusiness);

      // 3. Financial Projection Phase
      console.log('Starting Financial Projection Agent...');
      const financialProjection = await this.financialProjectionAgent.generateProjection(
        modal,
        kota,
        targetMarket,
        skill,
        waktuTersedia,
        selectedBusiness,
      );
      console.log('Financial Projection Agent completed:', financialProjection);

      // 4. Branding Phase
      console.log('Starting Branding Agent...');
      const brandingResult = await this.brandingAgent.generateBranding(selectedBusiness);
      console.log('Branding Agent completed:', brandingResult);

      // 5. Mentor Advice Phase
      console.log('Starting Mentor Advice Agent...');
      const mentorAdvice = await this.mentorAdviceAgent.generateAdvice(
        modal,
        kota,
        targetMarket,
        skill,
        waktuTersedia,
        selectedBusiness,
        brandingResult,
        financialProjection,
      );
      console.log('Mentor Advice Agent completed:', mentorAdvice);

      // 6. Business Score Phase
      console.log('Starting Business Score Agent...');
      const businessScore = await this.businessScoreAgent.generateScore(
        modal,
        kota,
        targetMarket,
        skill,
        waktuTersedia,
        selectedBusiness,
        brandingResult,
        financialProjection,
        mentorAdvice,
      );
      console.log('Business Score Agent completed:', businessScore);

      // 7. Action Plan Phase
      console.log('Starting Action Plan Agent...');
      const actionPlan = await this.actionPlanAgent.generatePlan(
        modal,
        kota,
        targetMarket,
        skill,
        waktuTersedia,
        selectedBusiness,
        brandingResult,
        financialProjection,
        mentorAdvice,
        businessScore,
      );
      console.log('Action Plan Agent completed:', actionPlan);

      // 8. Market Insight Phase
      console.log('Starting Market Insight Agent...');
      const marketInsight = await this.marketInsightAgent.generateInsight(
        modal,
        kota,
        targetMarket,
        skill,
        waktuTersedia,
        selectedBusiness,
        brandingResult,
        financialProjection,
        mentorAdvice,
        businessScore,
        actionPlan,
      );
      console.log('Market Insight Agent completed:', marketInsight);

      // 9. Pitch Deck Phase
      console.log('Starting Pitch Deck Agent...');
      const pitchDeck = await this.pitchDeckAgent.generateDeck(
        modal,
        kota,
        targetMarket,
        skill,
        waktuTersedia,
        selectedBusiness,
        brandingResult,
        financialProjection,
        mentorAdvice,
        businessScore,
        actionPlan,
        marketInsight,
      );
      console.log('Pitch Deck Agent completed:', pitchDeck);

      // Assembly Final Output
      const finalOutput = {
        selectedBusiness,
        branding: brandingResult,
        financialProjection,
        mentorAdvice,
        businessScore,
        actionPlan,
        marketInsight,
        pitchDeck,
      };

      // Validate with Zod (strict)
      const parsed = finalAiOutputSchema.safeParse(finalOutput);
      if (!parsed.success) {
        console.error('Final output validation failed:', parsed.error.format());
        return { error: 'AI generation failed', detail: 'Invalid output shape from AI agents' };
      }

      console.log('AI pipeline completed successfully.');
      return parsed.data;

    } catch (error: any) {
      console.error('AI pipeline error:', error?.message || error);
      return { error: 'AI generation failed', detail: error?.message || 'Unknown error' };
    }
  }
}
