import { Router } from 'express';
import {
  bookAppointment, cancelAppointment, rescheduleAppointment,
  getPatientAppointments, getDoctorAppointments, completeAppointment, getAvailableSlots,
} from '../controllers/appointmentController';
import { submitSymptoms, getSymptoms } from '../controllers/patientController';
import { authenticate, authorize } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { bookAppointmentSchema, rescheduleSchema, symptomSchema } from '../validators/appointment';

const router = Router();

// Public slot checking (no auth needed for viewing availability)
router.get('/slots', getAvailableSlots);

// Patient routes
router.post('/', authenticate, authorize('PATIENT'), validate(bookAppointmentSchema), bookAppointment);
router.get('/patient', authenticate, authorize('PATIENT'), getPatientAppointments);

// Doctor routes
router.get('/doctor', authenticate, authorize('DOCTOR'), getDoctorAppointments);
router.put('/:id/complete', authenticate, authorize('DOCTOR'), completeAppointment);

// Shared routes
router.put('/:id/cancel', authenticate, cancelAppointment);
router.put('/:id/reschedule', authenticate, authorize('PATIENT'), validate(rescheduleSchema), rescheduleAppointment);

// Symptoms
router.post('/symptoms', authenticate, authorize('PATIENT'), submitSymptoms);
router.get('/:appointmentId/symptoms', authenticate, getSymptoms);

export default router;
