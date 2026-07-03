import { Router } from 'express';
import {
  getDashboardStats, getUsers, approveLeave, getAllLeaves,
  getReports, getAuditLogs, manageSpecializations, getAppointments,
} from '../controllers/adminController';
import { authenticate, authorize } from '../middlewares/auth';

const router = Router();

router.get('/dashboard', authenticate, authorize('ADMIN'), getDashboardStats);
router.get('/users', authenticate, authorize('ADMIN'), getUsers);

router.get('/leaves', authenticate, authorize('ADMIN'), getAllLeaves);
router.put('/leaves/:id', authenticate, authorize('ADMIN'), approveLeave);

router.get('/appointments', authenticate, authorize('ADMIN'), getAppointments);
router.get('/reports', authenticate, authorize('ADMIN'), getReports);
router.get('/audit-logs', authenticate, authorize('ADMIN'), getAuditLogs);

// Specialization management
router.get('/specializations', manageSpecializations);
router.post('/specializations', authenticate, authorize('ADMIN'), manageSpecializations);
router.delete('/specializations/:id', authenticate, authorize('ADMIN'), manageSpecializations);

export default router;
