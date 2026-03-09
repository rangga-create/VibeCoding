import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { GroqService } from './groq.service';
import { OpportunityAgent } from './agents/opportunity.agent';
import { FeasibilityAgent } from './agents/feasibility.agent';
import { BrandingAgent } from './agents/branding.agent';
import { FinancialProjectionAgent } from './agents/financial-projection.agent';
import { MentorAdviceAgent } from './agents/mentor-advice.agent';
import { BusinessScoreAgent } from './agents/business-score.agent';
import { ActionPlanAgent } from './agents/action-plan.agent';
import { MarketInsightAgent } from './agents/market-insight.agent';
import { PitchDeckAgent } from './agents/pitch-deck.agent';
import { AiController } from './ai.controller';

@Module({
  controllers: [AiController],
  providers: [
    AiService,
    GroqService,
    OpportunityAgent,
    FeasibilityAgent,
    BrandingAgent,
    FinancialProjectionAgent,
    MentorAdviceAgent,
    BusinessScoreAgent,
    ActionPlanAgent,
    MarketInsightAgent,
    PitchDeckAgent,
  ],
  exports: [
    AiService,
    GroqService,
    OpportunityAgent,
    FeasibilityAgent,
    BrandingAgent,
    FinancialProjectionAgent,
    MentorAdviceAgent,
    BusinessScoreAgent,
    ActionPlanAgent,
    MarketInsightAgent,
    PitchDeckAgent,
  ],
})
export class AiModule {}
