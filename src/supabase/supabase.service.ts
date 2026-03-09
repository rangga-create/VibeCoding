import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseService {
  private supabase: SupabaseClient;

  constructor(private configService: ConfigService) {
    const supabaseUrl = this.configService.get<string>('SUPABASE_URL');
    const supabaseKey = this.configService.get<string>('SUPABASE_SERVICE_ROLE_KEY');

    if (supabaseUrl && supabaseKey) {
      this.supabase = createClient(supabaseUrl, supabaseKey);
    }
  }

  getClient(): SupabaseClient {
    return this.supabase;
  }

  async insertBusiness(data: any): Promise<any> {
    const { data: business, error } = await this.supabase
      .from('businesses')
      .insert(data)
      .select()
      .single();

    if (error) {
      throw error;
    }
    return business;
  }

  async getBusinessById(id: string): Promise<any> {
    const { data: business, error } = await this.supabase
      .from('businesses')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      throw error;
    }
    return business;
  }
}
