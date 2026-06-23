import { Router } from 'express';
import { createAuthRouter } from '../modules/auth/interfaces/routes/AuthRouter.js';
import { createAdminRouter } from '../modules/platform/interfaces/routes/AdminRouter.js';

export function createApiRouter(): Router {
  const router = Router();

  router.use('/auth', createAuthRouter());
  router.use('/admin', createAdminRouter());

  router.get('/health', (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'NeuroTrack Admin API is healthy',
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
