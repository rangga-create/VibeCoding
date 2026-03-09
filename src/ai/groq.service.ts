import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class GroqService {
  private readonly logger = new Logger(GroqService.name);
  private readonly apiUrl = 'https://api.groq.com/openai/v1/chat/completions';

  constructor(private configService: ConfigService) {}

  async generateJSON(prompt: string, retryCount = 1): Promise<any> {
    const apiKey = this.configService.get<string>('GROQ_API_KEY');
    const modelName =
      this.configService.get<string>('GROQ_MODEL') || 'llama-3.3-70b-versatile';

    if (!apiKey) {
      throw new InternalServerErrorException(
        'GROQ_API_KEY is not defined in environment variables.',
      );
    }

    let content: string;

    // ── Step 1: HTTP call to Groq ──────────────────────────────────────────
    try {
      const response = await axios.post(
        this.apiUrl,
        {
          model: modelName,
          messages: [
            {
              role: 'system',
              content:
                'Return ONLY valid JSON. No explanation. No markdown. No code fences.',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          response_format: { type: 'json_object' },
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 20000,
        },
      );

      content = response.data.choices[0].message.content;
      console.log('AI RAW RESPONSE:', content);
    } catch (error: any) {
      const errMsg =
        error?.response?.data?.error?.message ||
        error?.message ||
        'Unknown error';
      this.logger.error(`Groq API HTTP Error: ${errMsg}`);

      if (retryCount > 0) {
        this.logger.warn(`Retrying Groq API call... (${retryCount} retries left)`);
        return this.generateJSON(prompt, retryCount - 1);
      }

      throw new InternalServerErrorException(
        'Failed to get response from Groq API',
      );
    }

    // ── Step 2: Parse JSON (separate from HTTP to get distinct error) ──────
    try {
      return JSON.parse(content);
    } catch (parseErr) {
      this.logger.error(`JSON parse failed for Groq response. Content: ${content}`);

      if (retryCount > 0) {
        this.logger.warn(`Retrying due to JSON parse error... (${retryCount} retries left)`);
        return this.generateJSON(prompt, retryCount - 1);
      }

      throw new InternalServerErrorException(
        'Failed to parse JSON from Groq API response',
      );
    }
  }
}
