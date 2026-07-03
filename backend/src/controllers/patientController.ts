import { Response } from 'express';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/response';
import { parsePagination } from '../utils/helpers';
import { AuthRequest } from '../middlewares/auth';

// PUT /api/patient/profile
// Update patient's personal details
export async function updatePatientProfile(req: AuthRequest, res: Response) {
  try {
    const {
      dateOfBirth, gender, bloodGroup, address,
      city, state, zipCode, emergencyContact,
    } = req.body;

    const patient = await prisma.patient.update({
      where: { userId: req.user!.id },
      data: {
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
        gender, bloodGroup, address, city, state,
        zipCode, emergencyContact,
      },
    });

    sendSuccess(res, patient, 'Profile updated successfully');
  } catch (error) {
    sendError(res, 'Failed to update profile', 500);
  }
}

// GET /api/patient/profile
// Get patient's full profile
export async function getPatientProfile(req: AuthRequest, res: Response) {
  try {
    const patient = await prisma.patient.findUnique({
      where: { userId: req.user!.id },
      include: {
        user: { select: { name: true, email: true, phone: true } },
      },
    });

    if (!patient) {
      return sendError(res, 'Patient profile not found', 404);
    }

    sendSuccess(res, patient);
  } catch (error) {
    sendError(res, 'Failed to fetch profile', 500);
  }
}

// POST /api/appointments/symptoms (routes in appointmentRoutes)
// Submit symptoms for an upcoming appointment
export async function submitSymptoms(req: AuthRequest, res: Response) {
  try {
    const { appointmentId, description, severity, duration } = req.body;

    const patient = await prisma.patient.findUnique({
      where: { userId: req.user!.id },
    });

    if (!patient) {
      return sendError(res, 'Patient profile not found', 404);
    }

    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!appointment || appointment.patientId !== patient.id) {
      return sendError(res, 'Appointment not found or unauthorized', 404);
    }

    const symptom = await prisma.symptom.create({
      data: {
        appointmentId,
        patientId: patient.id,
        doctorId: appointment.doctorId,
        description,
        severity,
        duration,
      },
    });

    sendSuccess(res, symptom, 'Symptoms submitted successfully', 201);
  } catch (error) {
    sendError(res, 'Failed to submit symptoms', 500);
  }
}

// GET /api/appointments/:appointmentId/symptoms
// Get symptoms for a specific appointment
export async function getSymptoms(req: AuthRequest, res: Response) {
  try {
    const { appointmentId } = req.params;

    // Check if user has access to this appointment's symptoms
    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        patient: { select: { userId: true } },
        doctor: { select: { userId: true } },
      },
    });

    if (!appointment) {
      return sendError(res, 'Appointment not found', 404);
    }

    const isPatient = appointment.patient.userId === req.user!.id;
    const isDoctor = appointment.doctor?.userId === req.user!.id;
    const isAdmin = req.user!.role === 'ADMIN';

    if (!isPatient && !isDoctor && !isAdmin) {
      return sendError(res, 'Not authorized to view these symptoms', 403);
    }

    const symptoms = await prisma.symptom.findMany({
      where: { appointmentId },
      orderBy: { createdAt: 'desc' },
    });

    sendSuccess(res, symptoms);
  } catch (error) {
    sendError(res, 'Failed to fetch symptoms', 500);
  }
}

// GET /api/patient/notifications
// Get notifications with pagination
export async function getNotifications(req: AuthRequest, res: Response) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { unreadOnly } = req.query;

    const where: any = { userId: req.user!.id };
    if (unreadOnly === 'true') where.isRead = false;

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.notification.count({ where: { userId: req.user!.id } }),
      prisma.notification.count({
        where: { userId: req.user!.id, isRead: false },
      }),
    ]);

    sendSuccess(res, {
      notifications,
      unreadCount,
      total,
    }, 'Notifications fetched', 200, {
      page, limit, total, totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    sendError(res, 'Failed to fetch notifications', 500);
  }
}

// PUT /api/patient/notifications/read-all
// Mark all notifications as read
export async function markAllNotificationsRead(req: AuthRequest, res: Response) {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user!.id, isRead: false },
      data: { isRead: true },
    });

    sendSuccess(res, null, 'All notifications marked as read');
  } catch (error) {
    sendError(res, 'Failed to mark notifications as read', 500);
  }
}

// PUT /api/patient/notifications/:id/read
// Mark a notification as read
export async function markNotificationRead(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;

    await prisma.notification.updateMany({
      where: { id, userId: req.user!.id },
      data: { isRead: true },
    });

    sendSuccess(res, null, 'Notification marked as read');
  } catch (error) {
    sendError(res, 'Failed to mark notification as read', 500);
  }
}

// GET /api/patient/medications
// Get all medication reminders for the patient
export async function getMedicationReminders(req: AuthRequest, res: Response) {
  try {
    const patient = await prisma.patient.findUnique({
      where: { userId: req.user!.id },
    });

    if (!patient) {
      return sendError(res, 'Patient not found', 404);
    }

    const reminders = await prisma.medicationReminder.findMany({
      where: { patientId: patient.id },
      orderBy: { createdAt: 'desc' },
    });

    sendSuccess(res, reminders);
  } catch (error) {
    sendError(res, 'Failed to fetch medications', 500);
  }
}

// GET /api/patient/ai-summaries
// Get all AI-generated health summaries
export async function getAiSummaries(req: AuthRequest, res: Response) {
  try {
    const patient = await prisma.patient.findUnique({
      where: { userId: req.user!.id },
    });

    if (!patient) {
      return sendError(res, 'Patient not found', 404);
    }

    const summaries = await prisma.aISummary.findMany({
      where: { patientId: patient.id },
      orderBy: { generatedAt: 'desc' },
      include: {
        appointment: {
          select: {
            slotDate: true,
            slotTime: true,
            doctor: {
              include: {
                user: { select: { name: true } },
                specialization: true,
              },
            },
          },
        },
      },
    });

    sendSuccess(res, summaries);
  } catch (error) {
    sendError(res, 'Failed to fetch AI summaries', 500);
  }
}

// POST /api/patient/reports/upload
// Upload a medical report file
export async function uploadReport(req: AuthRequest, res: Response) {
  try {
    const patient = await prisma.patient.findUnique({
      where: { userId: req.user!.id },
    });

    if (!patient) {
      return sendError(res, 'Patient not found', 404);
    }

    if (!req.file) {
      return sendError(res, 'No file uploaded', 400);
    }

    const report = await prisma.medicalReport.create({
      data: {
        patientId: patient.id,
        fileName: req.file.originalname,
        fileType: req.file.mimetype,
        fileUrl: `/uploads/${req.file.filename}`,
      },
    });

    sendSuccess(res, report, 'Report uploaded successfully', 201);
  } catch (error) {
    sendError(res, 'Failed to upload report', 500);
  }
}

// GET /api/patient/reports
// Get all uploaded medical reports
export async function getReports(req: AuthRequest, res: Response) {
  try {
    const patient = await prisma.patient.findUnique({
      where: { userId: req.user!.id },
    });

    if (!patient) {
      return sendError(res, 'Patient not found', 404);
    }

    const reports = await prisma.medicalReport.findMany({
      where: { patientId: patient.id },
      orderBy: { uploadedAt: 'desc' },
    });

    sendSuccess(res, reports);
  } catch (error) {
    sendError(res, 'Failed to fetch reports', 500);
  }
}
