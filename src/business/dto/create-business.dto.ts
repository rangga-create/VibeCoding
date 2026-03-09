import { IsNumber, IsString, Min } from 'class-validator';

export class CreateBusinessDto {
  @IsNumber()
  @Min(0)
  modal: number;

  @IsString()
  kota: string;

  @IsString()
  targetMarket: string;

  @IsString()
  skill: string;

  @IsString()
  waktuTersedia: string;
}
