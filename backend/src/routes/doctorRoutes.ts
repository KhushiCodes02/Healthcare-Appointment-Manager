import { Router } from 'express';
import {
  getDoctorProfile, updateDoctorProfile, setAvailability,
  getAvailability, applyLeave, getLeaves, cancelLeave, getPatients,
} from '../controllers/doctorController';
import { authenticate, authorize } from '../middlewares/auth';

const router = Router();

router.get('/profile', authenticate, authorize('DOCTOR'), getDoctorProfile);
router.put('/profile', authenticate, authorize('DOCTOR'), updateDoctorProfile);

router.get('/availability', authenticate, authorize('DOCTOR'), getAvailability);
router.post('/availability', authenticate, authorize('DOCTOR'), setAvailability);

router.get('/leaves', authenticate, authorize('DOCTOR'), getLeaves);
router.post('/leaves', authenticate, authorize('DOCTOR'), applyLeave);
router.delete('/leaves/:id', authenticate, authorize('DOCTOR'), cancelLeave);

router.get('/patients', authenticate, authorize('DOCTOR'), getPatients);

export default router;
