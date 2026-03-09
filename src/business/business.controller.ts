import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { BusinessService } from './business.service';
import { CreateBusinessDto } from './dto/create-business.dto';

@Controller('business')
export class BusinessController {
  constructor(private readonly businessService: BusinessService) {}

  @Post('build')
  async build(@Body() createBusinessDto: CreateBusinessDto) {
    return await this.businessService.buildBusiness(createBusinessDto);
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    return await this.businessService.getBusinessById(id);
  }
}
