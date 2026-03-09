import { Injectable, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { CreateBusinessDto } from './dto/create-business.dto';
import { AiService } from '../ai/ai.service';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class BusinessService {
  constructor(
    private readonly aiService: AiService,
    private readonly supabaseService: SupabaseService,
  ) {}

  async buildBusiness(dto: CreateBusinessDto) {
    // 1. Call AI Service to generate the plan
    const aiResult = await this.aiService.generateBusinessPlan(dto);
    
    // 2. Prepare payload for Supabase
    const payload = {
      user_input: dto,
      ai_result: aiResult,
    };

    // 3. Save to Supabase
    try {
      const savedBusiness = await this.supabaseService.insertBusiness(payload);
      return savedBusiness;
    } catch (error) {
      console.error('Error saving business to Supabase:', error);
      throw new InternalServerErrorException('Failed to save the business plan');
    }
  }

  async getBusinessById(id: string) {
    try {
      const business = await this.supabaseService.getBusinessById(id);
      return business;
    } catch (error: any) {
      if (error?.code === 'PGRST116') {
        throw new NotFoundException(`Business with ID ${id} not found`);
      }
      console.error('Error fetching business from Supabase:', error);
      throw new InternalServerErrorException('Failed to retrieve the business plan');
    }
  }
}
