import { Injectable } from '@nestjs/common';
import { google } from 'googleapis';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import * as jwt from 'jsonwebtoken';

const SCOPES = [
  'openid',
  'email',
  'profile',
  // Gmail
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.modify',
  // Drive
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  // Calendar
  'https://www.googleapis.com/auth/calendar.events',
];

@Injectable()
export class AuthService {
  private oauth2Client: any;

  constructor(private cfg: ConfigService, private prisma: PrismaService) {
    this.oauth2Client = new google.auth.OAuth2(
      this.cfg.get('GOOGLE_CLIENT_ID'),
      this.cfg.get('GOOGLE_CLIENT_SECRET'),
      this.cfg.get('GOOGLE_REDIRECT_URI'),
    );
  }

  getAuthUrl(userId: string) {
    const url = this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: true,       // ⇐ incremental auth
      scope: SCOPES,
      state: JSON.stringify({ userId }),
    });
    console.log('[OAuth URL]', url);
    console.log('[Redirect URI]', this.cfg.get('GOOGLE_REDIRECT_URI'));
    return url;
  }

  async handleOAuthCallback(code: string, state: string) {
    const { tokens } = await this.oauth2Client.getToken(code);
    this.oauth2Client.setCredentials(tokens);

    let email: string | null = null;

    // 1) userinfo
    try {
      const oauth2 = google.oauth2({ version: 'v2', auth: this.oauth2Client });
      const { data } = await oauth2.userinfo.get();
      email = (data.email as string) ?? null;
    } catch {}

    // 2) gmail profile (fallback)
    if (!email) {
      try {
        const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
        const { data } = await gmail.users.getProfile({ userId: 'me' });
        email = (data.emailAddress as string) ?? null;
      } catch {}
    }

    // 3) decode id_token (fallback)
    if (!email && tokens.id_token) {
      try {
        const decoded: any = jwt.decode(tokens.id_token as string);
        email = decoded?.email ?? null;
      } catch {}
    }

    const s = JSON.parse(state || '{}');
    const userId: string = s.userId;

    const row = await this.prisma.userToken.upsert({
      where: { userId },
      update: {
        accessToken: tokens.access_token ?? null,
        refreshToken: tokens.refresh_token ?? undefined, // chỉ cập nhật khi có
        expiryDate: (tokens.expiry_date as any) ?? null,
        email: email ?? undefined,
      },
      create: {
        userId,
        accessToken: tokens.access_token ?? null,
        refreshToken: tokens.refresh_token ?? null,
        expiryDate: (tokens.expiry_date as any) ?? null,
        email: email ?? null,
      },
    });

    return row;
  }

  async revoke(userId: string) {
    const row = await this.prisma.userToken.findUnique({ where: { userId } });
    if (!row?.refreshToken) return { ok: true };

    await this.oauth2Client.revokeToken(row.refreshToken);
    await this.prisma.userToken.update({
      where: { userId },
      data: { refreshToken: null, accessToken: null, expiryDate: null },
    });
    return { ok: true };
  }
}
