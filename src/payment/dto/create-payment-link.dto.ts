import { IsNumber, IsString, Min } from 'class-validator';

export class CreatePaymentLinkDto {
  @IsNumber()
  @Min(1)
  amount: number;

  @IsString()
  description: string;
}
