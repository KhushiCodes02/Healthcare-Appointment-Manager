import { Router } from 'express';
import {
  createPrescription, getPrescription, generateAiSummary, getAiSummary,
} from '../controllers/prescriptionController';
import { authenticate, authorize } from '../middlewares/auth';

const router = Router();

router.post('/', authenticate, authorize('DOCTOR'), createPrescription);
router.get('/:id', authenticate, getPrescription);

router.post('/:appointmentId/ai-summary', authenticate, generateAiSummary);
router.get('/:appointmentId/ai-summary', authenticate, getAiSummary);

export default router;
