// dto/update-stock.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsInt, Min } from 'class-validator';

export enum StockOperation {
  INCREMENT = 'increment', // إضافة كمية
  DECREMENT = 'decrement', // خصم كمية
  SET = 'set', // تعيين قيمة محددة
}

export class UpdateStockDto {
  @ApiProperty({
    enum: StockOperation,
    example: StockOperation.INCREMENT,
    description: 'increment: إضافة | decrement: خصم | set: تعيين',
  })
  @IsEnum(StockOperation)
  operation: StockOperation;

  @ApiProperty({
    example: 10,
    description: 'الكمية',
  })
  @IsInt()
  @Min(0)
  quantity: number;
}
