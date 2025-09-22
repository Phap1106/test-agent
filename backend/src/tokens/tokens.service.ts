//src/tokens/tokens.service.ts
import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { google } from 'googleapis';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TokensService {
  private oauth2: any;

  constructor(private cfg: ConfigService, private prisma: PrismaService) {
    this.oauth2 = new google.auth.OAuth2(
      this.cfg.get('GOOGLE_CLIENT_ID'),
      this.cfg.get('GOOGLE_CLIENT_SECRET'),
      this.cfg.get('GOOGLE_REDIRECT_URI'),
    );
  }

  async getAccessTokenForUser(userId: string) {
    const row = await this.prisma.userToken.findUnique({ where: { userId } });
    if (!row) throw new NotFoundException('User token not found');

    if (!row.refreshToken) {
      // user chưa consent hoặc đã revoke -> yêu cầu reconnect
      throw new UnauthorizedException('User not connected or refresh token missing, please connect again.');
    }

    try {
      this.oauth2.setCredentials({ refresh_token: row.refreshToken });
      const { token } = await this.oauth2.getAccessToken();

      // nếu email rỗng -> bổ sung từ Gmail profile
      let email = row.email;
      if (!email) {
        try {
          const gmail = google.gmail({ version: 'v1', auth: this.oauth2 });
          const { data } = await gmail.users.getProfile({ userId: 'me' });
          if (data.emailAddress) {
            email = data.emailAddress!;
            await this.prisma.userToken.update({
              where: { userId },
              data: { email },
            });
          }
        } catch {}
      }

      return { accessToken: token, email };
    } catch (e: any) {
      // invalid_grant thường do refresh_token hết hiệu lực → phải reconnect
      if (String(e?.message).includes('invalid_grant')) {
        await this.prisma.userToken.update({
          where: { userId },
          data: { refreshToken: null, accessToken: null, expiryDate: null },
        });
        throw new UnauthorizedException(
          'Refresh token invalid. Please reconnect.',
        );
      }
      throw e;
    }
  }
}
