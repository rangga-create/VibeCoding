import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const LOCALHOST_ORIGIN = /^http:\/\/localhost(:\d+)?$/;

const parseOrigins = (raw?: string): string[] =>
  (raw ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

const isAllowedOrigin = (origin: string, allowedOrigins: string[]): boolean => {
  if (LOCALHOST_ORIGIN.test(origin)) {
    return true;
  }

  return allowedOrigins.includes(origin);
};

export const setupApp = (app: INestApplication) => {
  const configService = app.get(ConfigService);
  const primaryOrigin = configService.get<string>('FRONTEND_URL');
  const additionalOrigins = parseOrigins(
    configService.get<string>('FRONTEND_URLS'),
  );
  const allowedOrigins = [
    ...(primaryOrigin ? [primaryOrigin] : []),
    ...additionalOrigins,
  ];

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (error: Error | null, allow?: boolean) => void,
    ) => {
      if (!origin || isAllowedOrigin(origin, allowedOrigins)) {
        callback(null, true);
        return;
      }
      callback(new Error('Not allowed by CORS'), false);
    },
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  return app;
};
