import { IsString, IsOptional, IsBoolean, IsNotEmpty } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Electronics', description: 'Category name' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({
    example: 'Devices and gadgets',
    description: 'Category description',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    example: 'electronics',
    description: 'URL-friendly category slug',
  })
  @IsString()
  slug: string;

  @ApiPropertyOptional({
    example: 'https://example.com/image.png',
    description: 'Image URL for category',
  })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiProperty({
    example: true,
    description: 'Whether the category is active',
  })
  @IsBoolean()
  isActive: boolean;
}
