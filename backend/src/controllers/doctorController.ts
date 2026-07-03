import { Response } from 'express';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/response';
import { parsePagination } from '../utils/helpers';
import { AuthRequest } from '../middlewares/auth';

// GET /api/doctors/profile
// Get the doctor's own profile with user info, specialization, and availability
export async function getDoctorProfile(req: AuthRequest, res: Response) {
  try {
    const doctor = await prisma.doctor.findUnique({
      where: { userId: req.user!.id },
      include: {
        user: { select: { name: true, email: true, phone: true } },
        specialization: true,
        availabilities: { orderBy: { dayOfWeek: 'asc' } },
      },
    });

    if (!doctor) {
      return sendError(res, 'Doctor profile not found. Please contact admin.', 404);
    }

    sendSuccess(res, doctor);
  } catch (error) {
    sendError(res, 'Failed to fetch profile', 500);
  }
}

// PUT /api/doctors/profile
// Update doctor's professional details
export async function updateDoctorProfile(req: AuthRequest, res: Response) {
  try {
    const {
      licenseNumber, qualification, experience,
      consultationFee, bio, specializationId,
    } = req.body;

    const doctor = await prisma.doctor.update({
      where: { userId: req.user!.id },
      data: {
        licenseNumber, qualification, experience,
        consultationFee, bio, specializationId,
      },
      include: { specialization: true },
    });

    sendSuccess(res, doctor, 'Profile updated');
  } catch (error) {
    sendError(res, 'Failed to update profile', 500);
  }
}

// POST /api/doctors/availability
// Set doctor's weekly availability schedule
// Expects array of: { dayOfWeek, startTime, endTime, isActive }
export async function setAvailability(req: AuthRequest, res: Response) {
  try {
    const { availabilities } = req.body;

    const doctor = await prisma.doctor.findUnique({
      where: { userId: req.user!.id },
    });

    if (!doctor) {
      return sendError(res, 'Doctor not found', 404);
    }

    // Replace all existing availability records
    await prisma.doctorAvailability.deleteMany({
      where: { doctorId: doctor.id },
    });

    const created = await prisma.doctorAvailability.createMany({
      data: availabilities.map((a: any) => ({
        doctorId: doctor.id,
        dayOfWeek: a.dayOfWeek,
        startTime: a.startTime,
        endTime: a.endTime,
        isActive: a.isActive ?? true,
      })),
    });

    sendSuccess(res, { count: created.count }, 'Availability schedule updated');
  } catch (error) {
    sendError(res, 'Failed to update availability', 500);
  }
}

// GET /api/doctors/availability
// Get doctor's weekly availability
export async function getAvailability(req: AuthRequest, res: Response) {
  try {
    const doctor = await prisma.doctor.findUnique({
      where: { userId: req.user!.id },
    });

    if (!doctor) {
      return sendError(res, 'Doctor not found', 404);
    }

    const availabilities = await prisma.doctorAvailability.findMany({
      where: { doctorId: doctor.id },
      orderBy: { dayOfWeek: 'asc' },
    });

    sendSuccess(res, availabilities);
  } catch (error) {
    sendError(res, 'Failed to fetch availability', 500);
  }
}

// POST /api/doctors/leaves
// Apply for leave
export async function applyLeave(req: AuthRequest, res: Response) {
  try {
    const { startDate, endDate, reason } = req.body;

    const doctor = await prisma.doctor.findUnique({
      where: { userId: req.user!.id },
    });

    if (!doctor) {
      return sendError(res, 'Doctor not found', 404);
    }

    const leave = await prisma.doctorLeave.create({
      data: {
        doctorId: doctor.id,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        reason,
      },
    });

    sendSuccess(res, leave, 'Leave request submitted for admin approval', 201);
  } catch (error) {
    sendError(res, 'Failed to apply for leave', 500);
  }
}

// GET /api/doctors/leaves
// Get doctor's leave history
export async function getLeaves(req: AuthRequest, res: Response) {
  try {
    const doctor = await prisma.doctor.findUnique({
      where: { userId: req.user!.id },
    });

    if (!doctor) {
      return sendError(res, 'Doctor not found', 404);
    }

    const leaves = await prisma.doctorLeave.findMany({
      where: { doctorId: doctor.id },
      orderBy: { startDate: 'desc' },
    });

    sendSuccess(res, leaves);
  } catch (error) {
    sendError(res, 'Failed to fetch leaves', 500);
  }
}

// DELETE /api/doctors/leaves/:id
// Cancel a leave request (only if not yet approved)
export async function cancelLeave(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;

    const leave = await prisma.doctorLeave.findUnique({ where: { id } });
    if (!leave) {
      return sendError(res, 'Leave request not found', 404);
    }

    if (leave.status === 'APPROVED') {
      return sendError(res, 'Cannot cancel an approved leave. Please contact admin.', 400);
    }

    await prisma.doctorLeave.delete({ where: { id } });
    sendSuccess(res, null, 'Leave request cancelled');
  } catch (error) {
    sendError(res, 'Failed to cancel leave', 500);
  }
}

// GET /api/doctors/patients
// Get list of patients who have appointments with this doctor
export async function getPatients(req: AuthRequest, res: Response) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { search } = req.query;

    const doctor = await prisma.doctor.findUnique({
      where: { userId: req.user!.id },
    });

    if (!doctor) {
      return sendError(res, 'Doctor not found', 404);
    }

    // Get distinct patient IDs from appointments
    const appointments = await prisma.appointment.findMany({
      where: { doctorId: doctor.id },
      select: { patientId: true },
      distinct: ['patientId'],
    });

    const patientIds = appointments.map((a) => a.patientId);

    if (patientIds.length === 0) {
      return sendSuccess(res, [], 'No patients yet');
    }

    const where: any = { id: { in: patientIds } };
    if (search) {
      where.user = {
        name: { contains: search as string, mode: 'insensitive' },
      };
    }

    const [patients, total] = await Promise.all([
      prisma.patient.findMany({
        where,
        skip,
        take: limit,
        include: {
          user: { select: { name: true, email: true, phone: true } },
          _count: { select: { appointments: { where: { doctorId: doctor.id } } } },
        },
      }),
      prisma.patient.count({ where }),
    ]);

    sendSuccess(res, patients, 'Patients fetched', 200, {
      page, limit, total, totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    sendError(res, 'Failed to fetch patients', 500);
  }
}
