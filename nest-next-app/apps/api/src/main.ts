import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common/pipes';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  app.enableCors({
    origin: ['http://localhost:3000', 'https://myfrontend.com'], // السماح لأصول محددة فقط
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE', // تحديد أنواع الطلبات المسموح بها
    credentials: true, // إذا كنت تستخدم cookies
  });

  const config = new DocumentBuilder()
    .setTitle('My App API')
    .setDescription('API documentation for my NestJS app')
    .setVersion('1.0')
    .addBearerAuth() // إضافة Authorization header JWT
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document); // متاح على /api

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
