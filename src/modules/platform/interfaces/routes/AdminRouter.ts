import { Router } from 'express';
import { container } from 'tsyringe';
import { AuthMiddleware } from '../../../../shared/middleware/AuthMiddleware.js';
import { RoleMiddleware } from '../../../../shared/middleware/RoleMiddleware.js';
import { AdminController } from '../controllers/AdminController.js';
import { SubscriptionController } from '../../../subscription/interfaces/controllers/SubscriptionController.js';

export function createAdminRouter(): Router {
  const router = Router();
  const controller = container.resolve(AdminController);
  const subscriptionController = container.resolve(SubscriptionController);

  router.use(AuthMiddleware);
  router.use(RoleMiddleware(['SUPER_ADMIN']));

  router.get('/dashboard', controller.getDashboard);
  router.get('/institutions', controller.listInstitutions);
  router.post('/institutions', controller.createInstitution);
  router.patch('/institutions/:id/status', controller.updateInstitutionStatus);
  router.post('/institutions/:id/director', controller.assignDirector);

  router.get('/subscriptions/summary', subscriptionController.getSummary);
  router.get('/subscriptions/plans', subscriptionController.listPlans);
  router.get('/subscriptions', subscriptionController.listSubscriptions);
  router.post('/subscriptions', subscriptionController.upsertSubscription);
  router.patch('/subscriptions/:id', subscriptionController.updateStatus);

  return router;
}
