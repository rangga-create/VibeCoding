import { Injectable, InternalServerErrorException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { aiOutputSchema, AiOutput } from './schemas/ai-output.schema';
import { FinancialProjection } from './types/financial-projection';
import { MentorAdvice } from './types/mentor-advice';
import { BusinessScore } from './types/business-score';
import { ActionPlan } from './types/action-plan';
import { MarketInsight } from './types/market-insight';
import { PitchDeck } from './types/pitch-deck';

const aiCache = new Map<string, any>();

@Injectable()
export class AiService {
  private openai: OpenAI;

  constructor(private configService: ConfigService) {
    this.createOpenAIClient();
  }

  private createOpenAIClient() {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    this.openai = new OpenAI({ apiKey });
  }

  private async callAgentWithRetry(systemPrompt: string, userPrompt: string, isDemoMode: boolean, retryCount = 1): Promise<any> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini', // Faster model preferred
        temperature: isDemoMode ? 0.5 : 0.7,
        max_tokens: isDemoMode ? 800 : undefined,
        messages: [
          { role: 'system', content: isDemoMode ? `${systemPrompt} STRICTLY OUTPUT ONLY VALID JSON. KEEP RESPONSES CONCISE.` : systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        response_format: { type: 'json_object' }
      }, { signal: controller.signal as any });

      clearTimeout(timeoutId);

      const content = response.choices[0].message.content;
      if (!content) {
        throw new Error("No content received from OpenAI");
      }
      
      return JSON.parse(content);
    } catch (error: any) {
      clearTimeout(timeoutId);
      
      if (error.name === 'AbortError') {
         throw new InternalServerErrorException("AI Timeout – please retry");
      }

      if (retryCount > 0) {
        console.warn(`AI processing or parsing failed, retrying... (${retryCount} retry left)`);
        return this.callAgentWithRetry(systemPrompt, userPrompt, isDemoMode, retryCount - 1);
      }
      throw error;
    }
  }

  private calculateConfidenceScore({ riskLevel, estimatedDemand, marginPercent }: any): number {
    let score = 60; // Base score

    // Demand evaluation
    const demandLower = (estimatedDemand || '').toLowerCase();
    if (demandLower.includes('tinggi') || demandLower.includes('high')) {
      score += 10;
    } else if (demandLower.includes('sedang') || demandLower.includes('medium')) {
      score += 5;
    } else if (demandLower.includes('rendah') || demandLower.includes('low')) {
      score -= 5;
    }

    // Risk evaluation
    const riskLower = (riskLevel || '').toLowerCase();
    if (riskLower.includes('rendah') || riskLower.includes('low')) {
      score += 10;
    } else if (riskLower.includes('sedang') || riskLower.includes('medium')) {
      score += 0;
    } else if (riskLower.includes('tinggi') || riskLower.includes('high')) {
      score -= 15;
    }

    // Margin evaluation
    const margin = Number(marginPercent);
    if (!isNaN(margin)) {
      if (margin > 40) {
        score += 10;
      } else if (margin >= 25 && margin <= 40) {
        score += 5;
      } else if (margin < 20) {
        score -= 10;
      }
    }

    // Clamp between 0-100
    return Math.max(0, Math.min(100, score));
  }

  private async runOpportunityAgent(userInput: any, isDemoMode: boolean) {
    const systemPrompt = `You are a business opportunity expert. 
Generate exactly 3 business ideas based on the user's profile.
Output JSON strictly in this format: 
{ "ideas": [ { "name": "...", "description": "...", "estimatedDemand": "...", "difficulty": "..." } ] }`;
    const userPrompt = JSON.stringify(userInput);
    return this.callAgentWithRetry(systemPrompt, userPrompt, isDemoMode);
  }

  private async runFeasibilityAgent(userInput: any, ideas: any, isDemoMode: boolean) {
    const systemPrompt = `You are a business feasibility expert.
Evaluate the following 3 ideas and pick ONLY ONE best idea for the user.
Output JSON strictly in this format:
{ "selectedBusiness": { "name": "...", "reason": "...", "riskLevel": "...", "estimatedDemand": "..." } }`;
    const userPrompt = JSON.stringify({ userInput, ideas });
    return this.callAgentWithRetry(systemPrompt, userPrompt, isDemoMode);
  }

  private isValidFinancialProjection(value: any): value is FinancialProjection {
    return (
      value &&
      typeof value.modalAwal === 'number' &&
      typeof value.biayaProduksiPerHari === 'number' &&
      typeof value.hargaJualPerItem === 'number' &&
      typeof value.estimasiTerjualPerHari === 'number' &&
      typeof value.revenuePerHari === 'number' &&
      typeof value.profitPerHari === 'number' &&
      typeof value.profit30Hari === 'number' &&
      !Number.isNaN(value.modalAwal) &&
      !Number.isNaN(value.biayaProduksiPerHari) &&
      !Number.isNaN(value.hargaJualPerItem) &&
      !Number.isNaN(value.estimasiTerjualPerHari) &&
      !Number.isNaN(value.revenuePerHari) &&
      !Number.isNaN(value.profitPerHari) &&
      !Number.isNaN(value.profit30Hari)
    );
  }

  private async runFinancialProjectionAgent(
    userInput: any,
    selectedBusiness: any,
    isDemoMode: boolean,
    retryCount = 1,
  ): Promise<FinancialProjection> {
    const systemPrompt = `You are a financial analyst specializing in Ramadan micro-businesses.
Create a realistic 30-day Ramadan financial simulation for the selected business.
Return strictly numeric values. DO NOT use strings for numbers.
You MUST return ONLY valid JSON in the exact format below:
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
}`;
    const userPrompt = JSON.stringify({ userInput, selectedBusiness });
    const result = await this.callAgentWithRetry(systemPrompt, userPrompt, isDemoMode);
    const projection = result?.financialProjection ?? result;

    if (!this.isValidFinancialProjection(projection)) {
      if (retryCount > 0) {
        return this.runFinancialProjectionAgent(userInput, selectedBusiness, isDemoMode, retryCount - 1);
      }
      throw new BadRequestException('AI financial projection output invalid format');
    }

    return projection;
  }

  private async runBrandingAgent(selectedBusiness: any, targetMarket: string, isDemoMode: boolean) {
    const systemPrompt = `You are a branding expert.
Create branding materials for the selected business targeting the given market.
Output JSON strictly in this format:
{ "brandName": "...", "tagline": "...", "positioning": "...", "salesCopy": "..." }`;
    const userPrompt = JSON.stringify({ selectedBusiness, targetMarket });
    return this.callAgentWithRetry(systemPrompt, userPrompt, isDemoMode);
  }

  private isValidMentorAdvice(value: any): value is MentorAdvice {
    return (
      value &&
      typeof value.firstStep === 'string' &&
      Array.isArray(value.marketingStrategy) &&
      value.marketingStrategy.every((item: any) => typeof item === 'string' && item.length > 0) &&
      Array.isArray(value.dailyOperationTips) &&
      value.dailyOperationTips.every((item: any) => typeof item === 'string' && item.length > 0) &&
      typeof value.scaleStrategy === 'string'
    );
  }

  private async runMentorAdviceAgent(
    userInput: any,
    selectedBusiness: any,
    branding: any,
    financialProjection: FinancialProjection,
    isDemoMode: boolean,
    retryCount = 1,
  ): Promise<MentorAdvice> {
    const systemPrompt = `You are an experienced business mentor for Ramadan micro-businesses.
Provide step-by-step guidance based on the user's context and financial projection.
Return ONLY valid JSON in the exact format below:
{
  "mentorAdvice": {
    "firstStep": "string",
    "marketingStrategy": ["string"],
    "dailyOperationTips": ["string"],
    "scaleStrategy": "string"
  }
}`;
    const userPrompt = JSON.stringify({ userInput, selectedBusiness, branding, financialProjection });
    const result = await this.callAgentWithRetry(systemPrompt, userPrompt, isDemoMode);
    const advice = result?.mentorAdvice ?? result;

    if (!this.isValidMentorAdvice(advice)) {
      if (retryCount > 0) {
        return this.runMentorAdviceAgent(
          userInput,
          selectedBusiness,
          branding,
          financialProjection,
          isDemoMode,
          retryCount - 1,
        );
      }
      throw new BadRequestException('AI mentor advice output invalid format');
    }

    return advice;
  }

  private isValidBusinessScore(value: any): value is BusinessScore {
    const validLevels = ['Low', 'Medium', 'High'];
    return (
      value &&
      typeof value.successProbability === 'number' &&
      typeof value.businessScore === 'number' &&
      validLevels.includes(value.riskLevel) &&
      validLevels.includes(value.competitionLevel) &&
      validLevels.includes(value.demandLevel) &&
      !Number.isNaN(value.successProbability) &&
      !Number.isNaN(value.businessScore)
    );
  }

  private async runBusinessScoreAgent(
    userInput: any,
    selectedBusiness: any,
    branding: any,
    financialProjection: FinancialProjection,
    mentorAdvice: MentorAdvice,
    isDemoMode: boolean,
    retryCount = 1,
  ): Promise<BusinessScore> {
    const systemPrompt = `You are a business feasibility analyst.
Evaluate the business viability and success probability.
Return ONLY valid JSON in the exact format below:
{
  "businessScore": {
    "successProbability": 0,
    "riskLevel": "Low",
    "competitionLevel": "Low",
    "demandLevel": "Low",
    "businessScore": 0
  }
}`;
    const userPrompt = JSON.stringify({
      userInput,
      selectedBusiness,
      branding,
      financialProjection,
      mentorAdvice,
    });
    const result = await this.callAgentWithRetry(systemPrompt, userPrompt, isDemoMode);
    const score = result?.businessScore ?? result;

    if (!this.isValidBusinessScore(score)) {
      if (retryCount > 0) {
        return this.runBusinessScoreAgent(
          userInput,
          selectedBusiness,
          branding,
          financialProjection,
          mentorAdvice,
          isDemoMode,
          retryCount - 1,
        );
      }
      throw new BadRequestException('AI business score output invalid format');
    }

    return score;
  }

  private isValidActionPlan(value: any): value is ActionPlan {
    return (
      value &&
      typeof value.day1 === 'string' &&
      typeof value.day2 === 'string' &&
      typeof value.day3 === 'string' &&
      typeof value.day4 === 'string' &&
      typeof value.day5 === 'string' &&
      typeof value.day6 === 'string' &&
      typeof value.day7 === 'string'
    );
  }

  private async runActionPlanAgent(
    userInput: any,
    selectedBusiness: any,
    branding: any,
    financialProjection: FinancialProjection,
    mentorAdvice: MentorAdvice,
    businessScore: BusinessScore,
    isDemoMode: boolean,
    retryCount = 1,
  ): Promise<ActionPlan> {
    const systemPrompt = `You are a startup launch mentor.
Create a 7-day launch plan for the selected business.
Return ONLY valid JSON in the exact format below:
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
}`;
    const userPrompt = JSON.stringify({
      userInput,
      selectedBusiness,
      branding,
      financialProjection,
      mentorAdvice,
      businessScore,
    });
    const result = await this.callAgentWithRetry(systemPrompt, userPrompt, isDemoMode);
    const plan = result?.actionPlan ?? result;

    if (!this.isValidActionPlan(plan)) {
      if (retryCount > 0) {
        return this.runActionPlanAgent(
          userInput,
          selectedBusiness,
          branding,
          financialProjection,
          mentorAdvice,
          businessScore,
          isDemoMode,
          retryCount - 1,
        );
      }
      throw new BadRequestException('AI action plan output invalid format');
    }

    return plan;
  }

  private isValidMarketInsight(value: any): value is MarketInsight {
    return (
      value &&
      typeof value.ramadanTrend === 'string' &&
      Array.isArray(value.targetCustomers) &&
      value.targetCustomers.every((item: any) => typeof item === 'string' && item.length > 0) &&
      Array.isArray(value.bestSellingLocations) &&
      value.bestSellingLocations.every((item: any) => typeof item === 'string' && item.length > 0) &&
      typeof value.peakSellingTime === 'string' &&
      typeof value.differentiationStrategy === 'string'
    );
  }

  private async runMarketInsightAgent(
    userInput: any,
    selectedBusiness: any,
    branding: any,
    financialProjection: FinancialProjection,
    mentorAdvice: MentorAdvice,
    businessScore: BusinessScore,
    actionPlan: ActionPlan,
    isDemoMode: boolean,
    retryCount = 1,
  ): Promise<MarketInsight> {
    const systemPrompt = `You are a market research analyst focusing on Ramadan seasonal demand.
Analyze local market conditions based on the user's city and target market.
Return ONLY valid JSON in the exact format below:
{
  "marketInsight": {
    "ramadanTrend": "string",
    "targetCustomers": ["string"],
    "bestSellingLocations": ["string"],
    "peakSellingTime": "string",
    "differentiationStrategy": "string"
  }
}`;
    const userPrompt = JSON.stringify({
      userInput,
      selectedBusiness,
      branding,
      financialProjection,
      mentorAdvice,
      businessScore,
      actionPlan,
    });
    const result = await this.callAgentWithRetry(systemPrompt, userPrompt, isDemoMode);
    const insight = result?.marketInsight ?? result;

    if (!this.isValidMarketInsight(insight)) {
      if (retryCount > 0) {
        return this.runMarketInsightAgent(
          userInput,
          selectedBusiness,
          branding,
          financialProjection,
          mentorAdvice,
          businessScore,
          actionPlan,
          isDemoMode,
          retryCount - 1,
        );
      }
      throw new BadRequestException('AI market insight output invalid format');
    }

    return insight;
  }

  private isValidPitchDeck(value: any): value is PitchDeck {
    return (
      value &&
      typeof value.problem === 'string' &&
      typeof value.solution === 'string' &&
      typeof value.marketOpportunity === 'string' &&
      typeof value.product === 'string' &&
      typeof value.revenueModel === 'string' &&
      typeof value.financialHighlight === 'string' &&
      typeof value.goToMarket === 'string'
    );
  }

  private async runPitchDeckAgent(
    userInput: any,
    selectedBusiness: any,
    branding: any,
    financialProjection: FinancialProjection,
    mentorAdvice: MentorAdvice,
    businessScore: BusinessScore,
    actionPlan: ActionPlan,
    marketInsight: MarketInsight,
    isDemoMode: boolean,
    retryCount = 1,
  ): Promise<PitchDeck> {
    const systemPrompt = `You are a startup pitch deck writer.
Create a concise pitch deck summary for the business.
Return ONLY valid JSON in the exact format below:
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
}`;
    const userPrompt = JSON.stringify({
      userInput,
      selectedBusiness,
      branding,
      financialProjection,
      mentorAdvice,
      businessScore,
      actionPlan,
      marketInsight,
    });
    const result = await this.callAgentWithRetry(systemPrompt, userPrompt, isDemoMode);
    const deck = result?.pitchDeck ?? result;

    if (!this.isValidPitchDeck(deck)) {
      if (retryCount > 0) {
        return this.runPitchDeckAgent(
          userInput,
          selectedBusiness,
          branding,
          financialProjection,
          mentorAdvice,
          businessScore,
          actionPlan,
          marketInsight,
          isDemoMode,
          retryCount - 1,
        );
      }
      throw new BadRequestException('AI pitch deck output invalid format');
    }

    return deck;
  }

  private async generateDecisionInsight(selectedBusiness: any, financialProjection: any, isDemoMode: boolean) {
    const systemPrompt = `You are a business strategy advisor.
Based on the selected business and its financials, provide a concise decision insight.
Keep each field to 1-2 sentences maximum.
Output JSON strictly in this format:
{ "whyThisBusinessWins": "...", "mainRiskFactor": "...", "criticalSuccessAction": "..." }`;
    const userPrompt = JSON.stringify({ selectedBusiness, financialProjection });
    return this.callAgentWithRetry(systemPrompt, userPrompt, isDemoMode);
  }

  private calculateMarginPercent(financialProjection: FinancialProjection): number {
    const revenue = Number(financialProjection?.revenuePerHari);
    const profit = Number(financialProjection?.profitPerHari);
    if (!isFinite(revenue) || revenue <= 0 || !isFinite(profit)) {
      return 0;
    }
    return (profit / revenue) * 100;
  }

  async generateBusinessPlan(userInput: Record<string, any>): Promise<AiOutput> {
    const cacheKey = JSON.stringify(userInput);
    
    // In-Memory Cache Check
    if (aiCache.has(cacheKey)) {
      console.log('AI cache hit');
      return aiCache.get(cacheKey);
    } else {
      console.log('AI cache miss');
    }

    const isDemoMode = this.configService.get<string>('DEMO_MODE') === 'true';
    if (isDemoMode) {
      console.log("Running in DEMO MODE");
    }

    try {
      // 1. Opportunity
      const opportunityResult = await this.runOpportunityAgent(userInput, isDemoMode);
      console.log('Opportunity Agent completed');

      // 2. Feasibility
      const feasibilityResult = await this.runFeasibilityAgent(userInput, opportunityResult.ideas, isDemoMode);
      console.log('Feasibility Agent completed');
      
      const selectedBusiness = feasibilityResult.selectedBusiness;

      // 3. Financial Projection
      const financialProjection = await this.runFinancialProjectionAgent(userInput, selectedBusiness, isDemoMode);
      console.log('Financial Projection Agent completed');

      // 4. Branding
      const brandingResult = await this.runBrandingAgent(selectedBusiness, userInput.targetMarket || 'Umum', isDemoMode);
      console.log('Branding Agent completed');

      // 5. Mentor Advice
      const mentorAdvice = await this.runMentorAdviceAgent(
        userInput,
        selectedBusiness,
        brandingResult,
        financialProjection,
        isDemoMode,
      );
      console.log('Mentor Advice generated');

      // 6. Business Score
      const businessScore = await this.runBusinessScoreAgent(
        userInput,
        selectedBusiness,
        brandingResult,
        financialProjection,
        mentorAdvice,
        isDemoMode,
      );
      console.log('Business Score generated');

      // 7. Action Plan
      const actionPlan = await this.runActionPlanAgent(
        userInput,
        selectedBusiness,
        brandingResult,
        financialProjection,
        mentorAdvice,
        businessScore,
        isDemoMode,
      );
      console.log('Action Plan generated');

      // 8. Market Insight
      const marketInsight = await this.runMarketInsightAgent(
        userInput,
        selectedBusiness,
        brandingResult,
        financialProjection,
        mentorAdvice,
        businessScore,
        actionPlan,
        isDemoMode,
      );
      console.log('Market Insight generated');

      // 9. Pitch Deck
      const pitchDeck = await this.runPitchDeckAgent(
        userInput,
        selectedBusiness,
        brandingResult,
        financialProjection,
        mentorAdvice,
        businessScore,
        actionPlan,
        marketInsight,
        isDemoMode,
      );
      console.log('Pitch Deck generated');

      // 10. Decision Insight Layer
      const decisionInsightResult = await this.generateDecisionInsight(selectedBusiness, financialProjection, isDemoMode);
      console.log('Decision Insight generated');

      // Add Deterministic Confidence Score
      const marginPercent = this.calculateMarginPercent(financialProjection);
      const confidenceScore = this.calculateConfidenceScore({
        riskLevel: selectedBusiness.riskLevel,
        estimatedDemand: selectedBusiness.estimatedDemand,
        marginPercent,
      });

      // 11. Final Merged Output
      const mergedFinal = {
        selectedBusiness: selectedBusiness,
        financialProjection,
        mentorAdvice,
        businessScore,
        actionPlan,
        marketInsight,
        pitchDeck,
        branding: brandingResult,
        decisionInsight: decisionInsightResult,
        confidenceScore: confidenceScore,
      };

      console.log('AI pipeline completed');

      // Validate with Zod
      const validationResult = aiOutputSchema.safeParse(mergedFinal);

      if (!validationResult.success) {
        console.error('Final payload validation failed:', validationResult.error.format());
        throw new BadRequestException('AI output invalid format');
      }

      // Store in Cache
      aiCache.set(cacheKey, validationResult.data);

      return validationResult.data;

    } catch (error) {
      console.error('OpenAI Error:', error);
      
      if (error instanceof InternalServerErrorException || error instanceof BadRequestException) {
        throw error; // Includes Timeout and validation failures
      }
      throw new InternalServerErrorException("AI processing failed");
    }
  }
}
