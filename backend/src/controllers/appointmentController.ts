import { Response } from 'express';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/response';
import { parsePagination } from '../utils/helpers';
import { AuthRequest } from '../middlewares/auth';

// POST /api/appointments
// Book a new appointment slot
// Checks for double booking before creating
export async function bookAppointment(req: AuthRequest, res: Response) {
  try {
    const { doctorId, slotDate, slotTime, reason } = req.body;

    const patient = await prisma.patient.findUnique({
      where: { userId: req.user!.id },
    });

    if (!patient) {
      return sendError(res, 'Patient profile not found', 404);
    }

    const parsedDate = new Date(slotDate);

    // Check if the slot is already taken
    // This prevents double booking at the application level
    const existingBooking = await prisma.appointment.findFirst({
      where: {
        doctorId,
        slotDate: parsedDate,
        slotTime,
        status: { notIn: ['CANCELLED', 'RESCHEDULED'] },
      },
    });

    if (existingBooking) {
      return sendError(
        res,
        'Sorry, this time slot has just been booked by someone else. Please choose a different slot.',
        409
      );
    }

    // Create the appointment
    const appointment = await prisma.appointment.create({
      data: {
        patientId: patient.id,
        doctorId,
        slotDate: parsedDate,
        slotTime,
        reason,
        status: 'CONFIRMED',
      },
      include: {
        doctor: {
          include: {
            user: { select: { name: true, email: true } },
            specialization: true,
          },
        },
      },
    });

    // Notify both patient and doctor about the new booking
    await prisma.notification.createMany({
      data: [
        {
          userId: req.user!.id,
          type: 'BOOKING_CONFIRMATION',
          title: 'Appointment Confirmed',
          message: `Your appointment with Dr. ${appointment.doctor.user.name} on ${slotDate} at ${slotTime} is confirmed.`,
          data: { appointmentId: appointment.id },
        },
        {
          userId: appointment.doctor.userId,
          type: 'BOOKING_CONFIRMATION',
          title: 'New Appointment',
          message: `A new appointment has been booked by ${req.user!.email} on ${slotDate} at ${slotTime}.`,
          data: { appointmentId: appointment.id },
        },
      ],
    });

    sendSuccess(res, appointment, 'Appointment booked successfully!', 201);
  } catch (error) {
    console.error('Booking error:', error);
    sendError(res, 'Could not book appointment. Please try again.', 500);
  }
}

// PUT /api/appointments/:id/cancel
// Cancel an existing appointment
export async function cancelAppointment(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        patient: { include: { user: true } },
        doctor: { include: { user: true } },
      },
    });

    if (!appointment) {
      return sendError(res, 'Appointment not found', 404);
    }

    // Check authorization - patient, doctor, or admin can cancel
    const isPatient = appointment.patient.userId === req.user!.id;
    const isDoctor = appointment.doctor.userId === req.user!.id;
    const isAdmin = req.user!.role === 'ADMIN';

    if (!isPatient && !isDoctor && !isAdmin) {
      return sendError(res, 'You are not authorized to cancel this appointment', 403);
    }

    const updated = await prisma.appointment.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        cancelledBy: req.user!.id,
        cancellationReason: reason,
      },
    });

    // Notify the other party about the cancellation
    const notifyUserId = isPatient
      ? appointment.doctor.userId
      : appointment.patient.userId;

    await prisma.notification.create({
      data: {
        userId: notifyUserId,
        type: 'CANCELLATION',
        title: 'Appointment Cancelled',
        message: `The appointment scheduled for ${appointment.slotDate.toISOString().split('T')[0]} at ${appointment.slotTime} has been cancelled.`,
        data: { appointmentId: id },
      },
    });

    sendSuccess(res, updated, 'Appointment cancelled successfully');
  } catch (error) {
    console.error('Cancel error:', error);
    sendError(res, 'Failed to cancel appointment', 500);
  }
}

// PUT /api/appointments/:id/reschedule
// Reschedule an appointment to a new date/time
export async function rescheduleAppointment(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;
    const { slotDate, slotTime } = req.body;

    const appointment = await prisma.appointment.findUnique({
      where: { id },
    });

    if (!appointment) {
      return sendError(res, 'Appointment not found', 404);
    }

    // Only the patient who booked can reschedule
    const patient = await prisma.patient.findUnique({
      where: { userId: req.user!.id },
    });

    if (!patient || appointment.patientId !== patient.id) {
      return sendError(res, 'You can only reschedule your own appointments', 403);
    }

    const parsedDate = new Date(slotDate);

    // Check if the new slot is available
    const conflict = await prisma.appointment.findFirst({
      where: {
        doctorId: appointment.doctorId,
        slotDate: parsedDate,
        slotTime,
        status: { notIn: ['CANCELLED'] },
        id: { not: id },
      },
    });

    if (conflict) {
      return sendError(res, 'This time slot is no longer available. Please choose another.', 409);
    }

    const updated = await prisma.appointment.update({
      where: { id },
      data: {
        slotDate: parsedDate,
        slotTime,
        status: 'RESCHEDULED',
        rescheduledFrom: appointment.slotDate.toISOString(),
      },
    });

    sendSuccess(res, updated, 'Appointment rescheduled successfully');
  } catch (error) {
    console.error('Reschedule error:', error);
    sendError(res, 'Failed to reschedule appointment', 500);
  }
}

// GET /api/appointments/patient
// Get all appointments for the logged in patient
export async function getPatientAppointments(req: AuthRequest, res: Response) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { status } = req.query;

    const patient = await prisma.patient.findUnique({
      where: { userId: req.user!.id },
    });

    if (!patient) {
      return sendError(res, 'Patient profile not found', 404);
    }

    const where: any = { patientId: patient.id };
    if (status) {
      if (typeof status === 'string' && status.includes(',')) {
        where.status = { in: status.split(',') };
      } else {
        where.status = status;
      }
    }

    const [appointments, total] = await Promise.all([
      prisma.appointment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { slotDate: 'desc' },
        include: {
          doctor: {
            include: {
              user: { select: { name: true, email: true, phone: true } },
              specialization: true,
            },
          },
          prescription: true,
          aiSummary: true,
          symptoms: true,
        },
      }),
      prisma.appointment.count({ where }),
    ]);

    sendSuccess(res, appointments, 'Appointments fetched', 200, {
      page, limit, total, totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    sendError(res, 'Failed to fetch appointments', 500);
  }
}

// GET /api/appointments/doctor
// Get all appointments for the logged in doctor
export async function getDoctorAppointments(req: AuthRequest, res: Response) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { status, date } = req.query;

    const doctor = await prisma.doctor.findUnique({
      where: { userId: req.user!.id },
    });

    if (!doctor) {
      return sendError(res, 'Doctor profile not found', 404);
    }

    const where: any = { doctorId: doctor.id };
    if (status) {
      if (typeof status === 'string' && status.includes(',')) {
        where.status = { in: status.split(',') };
      } else {
        where.status = status;
      }
    }

    // Filter by specific date if provided
    if (date) {
      const d = new Date(date as string);
      where.slotDate = {
        gte: new Date(d.setHours(0, 0, 0, 0)),
        lte: new Date(d.setHours(23, 59, 59, 999)),
      };
    }

    const [appointments, total] = await Promise.all([
      prisma.appointment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { slotDate: 'desc' },
        include: {
          patient: {
            include: {
              user: { select: { name: true, email: true, phone: true, id: true } },
            },
          },
          prescription: true,
          aiSummary: true,
          symptoms: true,
        },
      }),
      prisma.appointment.count({ where }),
    ]);

    sendSuccess(res, appointments, 'Appointments fetched', 200, {
      page, limit, total, totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    sendError(res, 'Failed to fetch appointments', 500);
  }
}

// PUT /api/appointments/:id/complete
// Mark an appointment as completed (doctor only)
export async function completeAppointment(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;

    const appointment = await prisma.appointment.update({
      where: { id },
      data: { status: 'COMPLETED' },
    });

    sendSuccess(res, appointment, 'Appointment completed');
  } catch (error) {
    sendError(res, 'Failed to complete appointment', 500);
  }
}

// GET /api/appointments/slots
// Get available time slots for a doctor on a given date
export async function getAvailableSlots(req: AuthRequest, res: Response) {
  try {
    const { doctorId, date } = req.query;

    if (!doctorId || !date) {
      return sendError(res, 'Please provide both doctorId and date', 400);
    }

    const parsedDate = new Date(date as string);
    const dayOfWeek = parsedDate.getDay();

    const doctor = await prisma.doctor.findUnique({
      where: { id: doctorId as string },
      include: {
        // Get availability for this day of the week
        availabilities: {
          where: { dayOfWeek, isActive: true },
        },
        // Check if doctor is on leave
        leaves: {
          where: {
            startDate: { lte: parsedDate },
            endDate: { gte: parsedDate },
            status: 'APPROVED',
          },
        },
      },
    });

    if (!doctor) {
      return sendError(res, 'Doctor not found', 404);
    }

    // If doctor is on leave, return empty slots
    if (doctor.leaves.length > 0) {
      return sendSuccess(res, {
        slots: [],
        slotDuration: doctor.slotDuration,
        onLeave: true,
      }, 'Doctor is on leave on this date');
    }

    // If no availability set for this day
    if (doctor.availabilities.length === 0) {
      return sendSuccess(res, {
        slots: [],
        slotDuration: doctor.slotDuration,
        onLeave: false,
      }, 'Doctor is not available on this day');
    }

    const availability = doctor.availabilities[0];
    const allSlots = generateTimeSlots(
      availability.startTime,
      availability.endTime,
      doctor.slotDuration
    );

    // Get already booked slots for this date
    const bookedAppointments = await prisma.appointment.findMany({
      where: {
        doctorId: doctor.id,
        slotDate: parsedDate,
        status: { notIn: ['CANCELLED'] },
      },
      select: { slotTime: true },
    });

    const bookedTimes = new Set(bookedAppointments.map((b) => b.slotTime));
    const availableSlots = allSlots.filter((slot) => !bookedTimes.has(slot));

    sendSuccess(res, {
      slots: availableSlots,
      slotDuration: doctor.slotDuration,
      onLeave: false,
    });
  } catch (error) {
    console.error('Slots fetch error:', error);
    sendError(res, 'Failed to fetch available slots', 500);
  }
}

// Helper function to generate time slots
function generateTimeSlots(start: string, end: string, duration: number): string[] {
  const slots: string[] = [];
  const [startHour, startMin] = start.split(':').map(Number);
  const [endHour, endMin] = end.split(':').map(Number);

  let currentMinutes = startHour * 60 + startMin;
  const endMinutes = endHour * 60 + endMin;

  while (currentMinutes + duration <= endMinutes) {
    const h = Math.floor(currentMinutes / 60);
    const m = currentMinutes % 60;
    slots.push(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);
    currentMinutes += duration;
  }

  return slots;
}
