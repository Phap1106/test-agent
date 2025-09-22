//src/auth/auth.controlloer.ts
import { Controller, Get, Post, Query, Res, Body } from '@nestjs/common';
import type { Response } from 'express';
import { AuthService } from './auth.service';

@Controller('auth/google')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get('url')
  getUrl(@Query('userId') userId: string) {
    return { url: this.auth.getAuthUrl(userId) };
  }

  @Get('callback')
  async callback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Res() res: Response,
  ) {
    const row = await this.auth.handleOAuthCallback(code, state);
    const html = `
      <script>
        window.opener?.postMessage({ type: 'oauth-success', userId: '${row.userId}' }, '*');
        window.close();
      </script>`;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  }

  // Cho phép user re-consent (khi thêm scope mới)
  @Post('revoke')
  async revoke(@Body('userId') userId: string) {
    return this.auth.revoke(userId);
  }
}
