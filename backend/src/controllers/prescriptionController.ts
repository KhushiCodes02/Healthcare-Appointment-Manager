import { Response } from 'express';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/response';
import { AuthRequest } from '../middlewares/auth';
import { generatePreVisitSummary, generatePostVisitSummary } from '../services/aiService';

// POST /api/prescriptions
// Doctor creates a prescription for a completed appointment
// Also generates medication reminders and AI post-visit summary
export async function createPrescription(req: AuthRequest, res: Response) {
  try {
    const {
      appointmentId, diagnosis, clinicalNotes,
      medicines, followUpAdvice, followUpDate,
    } = req.body;

    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        patient: { include: { user: { select: { name: true, email: true, id: true } } } },
      },
    });

    if (!appointment) {
      return sendError(res, 'Appointment not found', 404);
    }

    // Create the prescription
    const prescription = await prisma.prescription.create({
      data: {
        appointmentId,
        patientId: appointment.patientId,
        diagnosis,
        clinicalNotes,
        medicines,
        followUpAdvice,
        followUpDate: followUpDate ? new Date(followUpDate) : null,
      },
    });

    // Create medication reminders for each medicine prescribed
    if (medicines && Array.isArray(medicines)) {
      for (const med of medicines) {
        const endDate = med.durationDays
          ? new Date(Date.now() + med.durationDays * 24 * 60 * 60 * 1000)
          : null;

        await prisma.medicationReminder.create({
          data: {
            patientId: appointment.patientId,
            prescriptionId: prescription.id,
            medicineName: med.name,
            dosage: med.dosage,
            frequency: med.frequency || [],
            customTimes: med.customTimes || [],
            startDate: new Date(),
            endDate,
          },
        });
      }
    }

    // Generate AI post-visit summary asynchronously
    // Don't block the response - the summary will be available later
    generatePostVisitSummary(
      diagnosis,
      clinicalNotes || '',
      JSON.stringify(medicines || []),
      followUpAdvice || ''
    ).then(async (aiContent) => {
      await prisma.aISummary.create({
        data: {
          appointmentId,
          patientId: appointment.patientId,
          type: 'POST_VISIT',
          content: aiContent as any,
        },
      });
    }).catch((err) => {
      console.error('Failed to generate AI summary:', err);
      // Create a fallback summary so the patient still gets something
      prisma.aISummary.create({
        data: {
          appointmentId,
          patientId: appointment.patientId,
          type: 'POST_VISIT',
          content: {
            easyExplanation: 'Your doctor has provided a diagnosis and treatment plan.',
            medicationSchedule: 'Take medications as prescribed.',
            dietRecommendations: ['Maintain a balanced diet', 'Stay hydrated'],
            lifestyleRecommendations: ['Get adequate rest'],
            followUpInstructions: 'Follow your doctor\'s advice.',
            warningSigns: ['If symptoms worsen, seek medical attention'],
          },
        },
      }).catch((e) => console.error('Fallback summary error:', e));
    });

    // Mark appointment as completed
    await prisma.appointment.update({
      where: { id: appointmentId },
      data: { status: 'COMPLETED' },
    });

    // Notify patient that prescription is ready
    await prisma.notification.create({
      data: {
        userId: appointment.patient.user.id,
        type: 'PRESCRIPTION_READY',
        title: 'Prescription Ready',
        message: 'Your prescription from your recent appointment is now available.',
        data: { prescriptionId: prescription.id },
      },
    });

    sendSuccess(res, prescription, 'Prescription created successfully', 201);
  } catch (error) {
    console.error('Prescription creation error:', error);
    sendError(res, 'Failed to create prescription', 500);
  }
}

// GET /api/prescriptions/:id
// Get a specific prescription by ID
export async function getPrescription(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;

    const prescription = await prisma.prescription.findUnique({
      where: { id },
      include: {
        appointment: {
          include: {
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

    if (!prescription) {
      return sendError(res, 'Prescription not found', 404);
    }

    sendSuccess(res, prescription);
  } catch (error) {
    sendError(res, 'Failed to fetch prescription', 500);
  }
}

// POST /api/prescriptions/:appointmentId/ai-summary
// Generate or regenerate AI summary for an appointment
export async function generateAiSummary(req: AuthRequest, res: Response) {
  try {
    const { appointmentId } = req.params;

    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        patient: { include: { user: { select: { name: true } } } },
        symptoms: true,
      },
    });

    if (!appointment) {
      return sendError(res, 'Appointment not found', 404);
    }

    const symptomsText = appointment.symptoms.map((s) => s.description).join('\n');
    const patientName = appointment.patient.user.name;

    const aiSummary = await generatePreVisitSummary(symptomsText, patientName);

    const summary = await prisma.aISummary.upsert({
      where: { appointmentId },
      update: { content: aiSummary as any, type: 'PRE_VISIT' },
      create: {
        appointmentId,
        patientId: appointment.patientId,
        doctorId: appointment.doctorId,
        type: 'PRE_VISIT',
        content: aiSummary as any,
      },
    });

    sendSuccess(res, summary, 'AI summary generated');
  } catch (error) {
    console.error('AI summary generation error:', error);
    sendError(res, 'Failed to generate AI summary. Please try again.', 500);
  }
}

// GET /api/prescriptions/:appointmentId/ai-summary
// Get AI summary for a specific appointment
export async function getAiSummary(req: AuthRequest, res: Response) {
  try {
    const { appointmentId } = req.params;

    const summary = await prisma.aISummary.findUnique({
      where: { appointmentId },
    });

    if (!summary) {
      return sendSuccess(res, null, 'No AI summary available for this appointment yet');
    }

    sendSuccess(res, summary);
  } catch (error) {
    sendError(res, 'Failed to fetch AI summary', 500);
  }
}
