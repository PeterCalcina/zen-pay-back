import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class InstallmentInputDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(120)
  number!: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount?: number;

  @IsOptional()
  @ValidateIf((_, value) => value != null && value !== '')
  @IsDateString()
  dueDate?: string | null;
}

export class CreateDebtDto {
  @IsOptional()
  @IsUUID()
  debtorId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Transform(trim)
  personName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  @Transform(trim)
  personPhone?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  @Transform(trim)
  description!: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  totalAmount!: number;

  @IsOptional()
  @ValidateIf((_, value) => value != null && value !== '')
  @IsDateString()
  dueDate?: string | null;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isInstallment?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(120)
  totalInstallments?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InstallmentInputDto)
  installments?: InstallmentInputDto[];
}

export class UpdateDebtDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  @Transform(trim)
  description?: string;

  @IsOptional()
  @ValidateIf((_, value) => value != null && value !== '')
  @IsDateString()
  dueDate?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  totalAmount?: number;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isInstallment?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(120)
  totalInstallments?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InstallmentInputDto)
  installments?: InstallmentInputDto[];
}
