import { Injectable } from '@nestjs/common';
import { CreatePaymentLinkDto } from './dto/create-payment-link.dto';

@Injectable()
export class PaymentService {
  async createPaymentLink(dto: CreatePaymentLinkDto) {
    // Mocking the payment link generation process
    return {
      paymentUrl: 'https://mock-mayar.com/pay/demo123',
    };
  }
}
