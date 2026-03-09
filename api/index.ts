import express from 'express';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';

const server = express();
let isInitialized = false;

const bootstrap = async () => {
  if (isInitialized) {
    return server;
  }

  const app = await NestFactory.create(AppModule, new ExpressAdapter(server));
  setupApp(app);
  await app.init();
  isInitialized = true;

  return server;
};

export default async function handler(req: express.Request, res: express.Response) {
  const app = await bootstrap();
  return app(req, res);
}
