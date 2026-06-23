import { Router } from 'express';
import { container } from 'tsyringe';
import { AuthController } from '../controllers/AuthController.js';

export function createAuthRouter(): Router {
  const router = Router();
  const controller = container.resolve(AuthController);

  router.post('/login', controller.login);
  router.post('/refresh', controller.refresh);

  return router;
}
