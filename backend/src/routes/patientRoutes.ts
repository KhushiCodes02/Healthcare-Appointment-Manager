import { Router } from 'express';
import {
  updatePatientProfile, getPatientProfile, getNotifications,
  markNotificationRead, markAllNotificationsRead, getMedicationReminders, getAiSummaries, uploadReport, getReports,
} from '../controllers/patientController';
import { authenticate, authorize } from '../middlewares/auth';
import multer from 'multer';
import config from '../config';
import path from 'path';
import fs from 'fs';

// Ensure upload directory exists
if (!fs.existsSync(config.upload.dir)) {
  fs.mkdirSync(config.upload.dir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, config.upload.dir);
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueName + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: config.upload.maxFileSize },
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.jpg', '.jpeg', '.png', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, images, and document files are allowed'));
    }
  },
});

const router = Router();

router.get('/profile', authenticate, authorize('PATIENT'), getPatientProfile);
router.put('/profile', authenticate, authorize('PATIENT'), updatePatientProfile);

router.get('/notifications', authenticate, getNotifications);
router.put('/notifications/read-all', authenticate, markAllNotificationsRead);
router.put('/notifications/:id/read', authenticate, markNotificationRead);

router.get('/medications', authenticate, authorize('PATIENT'), getMedicationReminders);
router.get('/ai-summaries', authenticate, authorize('PATIENT'), getAiSummaries);

router.post('/reports/upload', authenticate, authorize('PATIENT'), upload.single('file'), uploadReport);
router.get('/reports', authenticate, authorize('PATIENT'), getReports);

export default router;
