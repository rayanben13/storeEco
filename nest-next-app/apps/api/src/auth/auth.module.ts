import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PassportModule } from '@nestjs/passport';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { JwtStrategy } from './jwt.strategy';
import { JwtGuard } from './guards/auth.guard';

@Module({
  imports: [
    PrismaModule,
    // forwardRef(() => UserModule), // <-- forwardRef
    // forwardRef(() => CategoryModule),
    PassportModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '5m' },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, JwtGuard, JwtService], // <-- أضف JwtGuard هنا
  exports: [AuthService, JwtGuard, JwtService],
})
export class AuthModule {}
