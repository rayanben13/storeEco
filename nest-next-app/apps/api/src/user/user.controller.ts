import {
  Controller,
  Get,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { UserService } from './user.service';
import { UpdateProfileDto, UpdateUserDto } from './dto/update-user.dto';
import { UpdatePasswordDto } from './dto/update-password.dto';
import type { JwtUser } from 'src/types/jwt-user.type';
import { GetUser } from 'src/decorators/get-user.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/decorators/roles-decorator';
import { Role } from '@prisma/client';
import { JwtGuard } from 'src/auth/guards/auth.guard';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  // ======================== GET PROFILE ========================
  @Get('me')
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({ status: 200, description: 'Returns current user data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseGuards(JwtGuard)
  getProfile(@GetUser() user: JwtUser) {
    return this.userService.findOne(user.id);
  }

  // ======================== GET ALL USERS (ADMIN) ========================
  @Get()
  @ApiOperation({ summary: 'Get all users (Admin only)' })
  @ApiResponse({ status: 200, description: 'Returns all users' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @Roles(Role.ADMIN)
  @UseGuards(JwtGuard, RolesGuard)
  getAll() {
    return this.userService.getAll();
  }

  // ======================== GET USER BY ID (ADMIN) ========================
  @Get(':id')
  @ApiOperation({ summary: 'Get a user by ID (Admin only)' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: 200, description: 'Returns the user' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @Roles(Role.ADMIN)
  @UseGuards(JwtGuard, RolesGuard)
  findById(@Param('id') id: string) {
    return this.userService.findById(id);
  }

  // ======================== UPDATE USER (ADMIN) ========================
  @Patch(':id')
  @ApiOperation({ summary: 'Update a user (Admin only)' })
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: UpdateUserDto })
  @ApiResponse({ status: 200, description: 'User updated' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @Roles(Role.ADMIN)
  @UseGuards(JwtGuard, RolesGuard)
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.userService.update(id, updateUserDto);
  }

  // ======================== UPDATE OWN PROFILE ========================
  @Patch('me')
  @ApiOperation({ summary: 'Update own profile' })
  @ApiBody({ type: UpdateProfileDto })
  @ApiResponse({ status: 200, description: 'Profile updated' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseGuards(JwtGuard)
  updateProfile(
    @GetUser() user: JwtUser,
    @Body() updateUserDto: UpdateProfileDto,
  ) {
    return this.userService.update(user.id, updateUserDto);
  }

  // ======================== UPDATE OWN PASSWORD ========================
  @Patch('me/password')
  @ApiOperation({ summary: 'Update own password' })
  @ApiBody({ type: UpdatePasswordDto })
  @ApiResponse({ status: 200, description: 'Password updated' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseGuards(JwtGuard)
  updatePassword(@GetUser() user: JwtUser, @Body() dto: UpdatePasswordDto) {
    return this.userService.updatePassword(user.id, dto);
  }

  // ======================== DELETE USER (ADMIN) ========================
  @Delete(':id')
  @ApiOperation({ summary: 'Delete a user (Admin only)' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: 200, description: 'User deleted' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @Roles(Role.ADMIN)
  @UseGuards(JwtGuard, RolesGuard)
  delete(@Param('id') id: string) {
    return this.userService.delete(id);
  }

  // ======================== DELETE OWN ACCOUNT ========================
  @Delete('me')
  @ApiOperation({ summary: 'Delete own account' })
  @ApiResponse({ status: 200, description: 'Account deleted' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseGuards(JwtGuard)
  deleteMe(@GetUser() user: JwtUser) {
    return this.userService.delete(user.id);
  }
}
