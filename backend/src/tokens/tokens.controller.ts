//src/tokens/tokens.controller.ts
import { Controller, Get, Param } from '@nestjs/common';
import { TokensService } from './tokens.service';

@Controller('tokens')
export class TokensController {
  constructor(private readonly svc: TokensService) {}

  @Get(':userId')
  getToken(@Param('userId') userId: string) {
    return this.svc.getAccessTokenForUser(userId);
  }
}
