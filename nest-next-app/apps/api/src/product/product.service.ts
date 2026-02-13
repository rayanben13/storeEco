import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { QueryProductDto } from './dto/query-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { StockOperation, UpdateStockDto } from './dto/update-stock.dto';

@Injectable()
export class ProductService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateProductDto) {
    // ✅ التحقق من وجود الـ Category إذا تم إرسالها
    if (dto.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: dto.categoryId },
      });
      if (!category) {
        throw new NotFoundException(
          `Category with id ${dto.categoryId} not found`,
        );
      }
    }

    // ✅ استخدام try/catch للتعامل مع الـ unique constraint
    try {
      return await this.prisma.product.create({
        data: dto, // ✅ Prisma يتعامل مع الـ DTO مباشرة
        include: {
          category: true, // ✅ إرجاع بيانات الـ category مع المنتج
        },
      });
    } catch (error) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      if (error.code === 'P2002') {
        // ✅ Prisma unique constraint error
        throw new ConflictException('Product with this SKU already exists');
      }
      throw error;
    }
  }

  async getAll(query: QueryProductDto) {
    const {
      page = 1,
      limit = 10,
      search,
      categoryId,
      isActive,
      minPrice,
      maxPrice,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const where: Record<string, any> = {};

    if (search) {
      where.name = {
        contains: search,
        mode: 'insensitive', // بحث بدون حساسية لحالة الأحرف
      };
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {} as Record<string, number>;
      if (minPrice !== undefined) where.price.gte = minPrice;
      if (maxPrice !== undefined) where.price.lte = maxPrice;
    }

    // ✅ حساب الـ skip للـ pagination
    const skip = (page - 1) * limit;

    // ✅ جلب البيانات والعدد الكلي بشكل متوازي
    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        include: {
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
        },
        skip,
        take: limit,
        orderBy: {
          [sortBy]: sortOrder,
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data: products,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page < Math.ceil(total / limit),
        hasPreviousPage: page > 1,
      },
    };
  }

  async getById(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with id ${id} not found`);
    }

    return product;
  }

  async update(id: string, dto: UpdateProductDto) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException(`Product with id ${id} not found`);
    }

    // التحقق من الـ SKU لو تم تغييره
    if (dto.sku && dto.sku !== product.sku) {
      const existingProduct = await this.prisma.product.findUnique({
        where: { sku: dto.sku },
      });
      if (existingProduct) {
        throw new ConflictException('Product with this SKU already exists');
      }
    }

    // التحقق من الـ Category لو تم تغييرها
    if (dto.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: dto.categoryId },
      });
      if (!category) {
        throw new NotFoundException(
          `Category with id ${dto.categoryId} not found`,
        );
      }
    }

    return this.prisma.product.update({
      where: { id },
      data: dto,
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });
  }

  // ✅ تحديث الـ Stock بشكل منفصل وآمن
  async updateStock(id: string, dto: UpdateStockDto) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException(`Product with id ${id} not found`);
    }

    let updateData: any;

    switch (dto.operation) {
      case StockOperation.INCREMENT:
        updateData = {
          stock: { increment: dto.quantity },
        };
        break;

      case StockOperation.DECREMENT:
        // ✅ التحقق إن الكمية المطلوبة متوفرة
        if (product.stock < dto.quantity) {
          throw new BadRequestException(
            `Insufficient stock. Available: ${product.stock}, Requested: ${dto.quantity}`,
          );
        }
        updateData = {
          stock: { decrement: dto.quantity },
        };
        break;

      case StockOperation.SET:
        updateData = {
          stock: dto.quantity,
        };
        break;
    }

    // ✅ Atomic operation - آمن من الـ Race Condition
    return this.prisma.product.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        sku: true,
        stock: true,
        updatedAt: true,
      },
    });
  }

  async delete(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        orderItems: { take: 1 }, // ✅ نجيب واحد فقط للتحقق
        cartItems: { take: 1 },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with id ${id} not found`);
    }

    if (product.orderItems.length > 0) {
      throw new BadRequestException(
        'Cannot delete product. It is associated with existing orders',
      );
    }

    // ✅ Transaction: نحذف CartItems والمنتج في عملية واحدة
    await this.prisma.$transaction([
      this.prisma.cartItem.deleteMany({
        where: { productId: id },
      }),
      this.prisma.product.delete({
        where: { id },
      }),
    ]);

    return { message: 'Product deleted successfully' };
  }
}
