import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'path';
import config from './config';
import { errorHandler } from './middlewares/errorHandler';
import { startReminderJob } from './jobs/reminderJob';

// Route imports
import authRoutes from './routes/authRoutes';
import appointmentRoutes from './routes/appointmentRoutes';
import doctorRoutes from './routes/doctorRoutes';
import adminRoutes from './routes/adminRoutes';
import patientRoutes from './routes/patientRoutes';
import publicRoutes from './routes/publicRoutes';
import prescriptionRoutes from './routes/prescriptionRoutes';

const app = express();

// ---------- Security Middleware ----------
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin: config.frontendUrl,
  credentials: true,
}));

// ---------- Rate Limiting ----------
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { success: false, message: 'Too many requests. Please slow down.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many login attempts. Try again later.' },
});

// ---------- Body Parsing ----------
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ---------- Logging ----------
if (config.nodeEnv === 'development') {
  app.use(morgan('dev'));
}

// ---------- Static Files ----------
app.use('/uploads', express.static(path.join(__dirname, '..', config.upload.dir)));

// ---------- Apply Rate Limits ----------
app.use('/api', generalLimiter);
app.use('/api/auth', authLimiter);

// ---------- Routes ----------
app.use('/api/auth', authRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/patient', patientRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/prescriptions', prescriptionRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Healthcare API is running',
    timestamp: new Date().toISOString(),
  });
});

// ---------- Error Handler ----------
app.use(errorHandler);

// ---------- Start Server ----------
app.listen(config.port, () => {
  console.log('');
  console.log('  ⚕️  Healthcare Appointment Manager API');
  console.log(`  📡  Server running on http://localhost:${config.port}`);
  console.log(`  🌍  Environment: ${config.nodeEnv}`);
  console.log('');

  // Start background jobs
  startReminderJob();
});

export default app;
