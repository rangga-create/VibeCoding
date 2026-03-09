import { Controller, Post, Body } from '@nestjs/common';
import { PaymentService } from './payment.service';
import { CreatePaymentLinkDto } from './dto/create-payment-link.dto';

@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('link')
  async createLink(@Body() createPaymentLinkDto: CreatePaymentLinkDto) {
    return await this.paymentService.createPaymentLink(createPaymentLinkDto);
  }
}
