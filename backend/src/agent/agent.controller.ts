//src/agent/agent.controller.ts
import { Body, Controller, InternalServerErrorException, Post } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Controller('agent')
export class AgentController {
  constructor(private readonly config: ConfigService) {}

  @Post('chat')
  async chat(@Body() body: { userId: string; message: string }) {
    // Lấy webhook URL của n8n từ .env
    const url =
      this.config.get<string>('N8N_WEBHOOK_URL') ||
      'http://localhost:5678/webhook/email-agent'; // fallback

    try {
      // Forward body của FE sang webhook n8n
      const resp = await axios.post(url, body, { timeout: 60_000 });
      return resp.data; // trả về kết quả cho FE hiển thị
    } catch (e: any) {
      // Log để debug
      console.error('[n8n webhook error]', {
        url,
        status: e?.response?.status,
        data: e?.response?.data,
        message: e?.message,
      });
      throw new InternalServerErrorException(
        e?.response?.data || 'n8n webhook failed',
      );
    }
  }
}
