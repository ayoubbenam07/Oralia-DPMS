import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requireRole, allStaff } from '../../middlewares/rbac.middleware.js';
import { validate, uuidParam } from '../../middlewares/validate.middleware.js';
import {
  createUserSchema,
  updateUserStatusSchema,
  securityPolicySchema,
  permissionMatrixSchema,
  backupLogSchema,
} from './admin.validation.js';
import * as controller from './admin.controller.js';

const router = Router();

router.get('/users', authenticate, requireRole('DENTIST'), controller.listUsers);
router.post('/users', authenticate, requireRole('DENTIST'), validate(createUserSchema), controller.createUser);
router.patch('/users/:id/status', authenticate, requireRole('DENTIST'), uuidParam('id'), validate(updateUserStatusSchema), controller.updateUserStatus);
router.post('/users/:id/reset-password', authenticate, requireRole('DENTIST'), uuidParam('id'), controller.resetUserPassword);
router.post('/users/:id/unlock', authenticate, requireRole('DENTIST'), uuidParam('id'), controller.unlockUser);

router.get('/permissions', authenticate, allStaff, controller.getPermissions);
router.put('/permissions', authenticate, requireRole('DENTIST'), validate(permissionMatrixSchema), controller.updatePermissions);

router.get('/security-policy', authenticate, allStaff, controller.getSecurityPolicy);
router.put('/security-policy', authenticate, requireRole('DENTIST'), validate(securityPolicySchema), controller.updateSecurityPolicy);
router.get('/security/login-attempts', authenticate, requireRole('DENTIST'), controller.getLoginAttempts);

router.get('/audit-logs', authenticate, requireRole('DENTIST'), controller.getAuditLogs);
router.get('/backups', authenticate, requireRole('DENTIST'), controller.getBackups);
router.post('/backups', authenticate, requireRole('DENTIST'), validate(backupLogSchema), controller.createBackupLog);

export default router;
