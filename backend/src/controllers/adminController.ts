import { Response } from 'express';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/response';
import { parsePagination } from '../utils/helpers';
import { AuthRequest } from '../middlewares/auth';

// GET /api/admin/dashboard
// Get overall statistics for the admin dashboard
export async function getDashboardStats(req: AuthRequest, res: Response) {
  try {
    const now = new Date();
    const todayStart = new Date(now.setHours(0, 0, 0, 0));
    const todayEnd = new Date(now.setHours(23, 59, 59, 999));

    const [
      totalUsers, totalDoctors, totalPatients,
      totalAppointments, appointmentsToday, pendingLeaves,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.doctor.count(),
      prisma.patient.count(),
      prisma.appointment.count(),
      prisma.appointment.count({
        where: {
          slotDate: { gte: todayStart, lte: todayEnd },
          status: { notIn: ['CANCELLED'] },
        },
      }),
      prisma.doctorLeave.count({ where: { status: 'PENDING' } }),
    ]);

    sendSuccess(res, {
      totalUsers,
      totalDoctors,
      totalPatients,
      totalAppointments,
      appointmentsToday,
      pendingLeaves,
    });
  } catch (error) {
    sendError(res, 'Failed to get dashboard stats', 500);
  }
}

// GET /api/admin/users
// List all users with optional role and search filters
export async function getUsers(req: AuthRequest, res: Response) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { role, search } = req.query;

    const where: any = {};
    if (role) where.role = role;
    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { email: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true, email: true, name: true, role: true,
          phone: true, isVerified: true, createdAt: true,
          patient: { select: { id: true } },
          doctor: { select: { id: true, specialization: { select: { name: true } } } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    sendSuccess(res, users, 'Users fetched', 200, {
      page, limit, total, totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    sendError(res, 'Failed to fetch users', 500);
  }
}

// PUT /api/admin/leaves/:id
// Approve or reject a doctor's leave request
export async function approveLeave(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return sendError(res, 'Status must be either APPROVED or REJECTED', 400);
    }

    const leave = await prisma.doctorLeave.update({
      where: { id },
      data: { status, approvedBy: req.user!.id },
      include: {
        doctor: {
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });

    // Notify the doctor about the decision
    await prisma.notification.create({
      data: {
        userId: leave.doctor.user.id,
        type: 'DOCTOR_LEAVE',
        title: `Leave ${status}`,
        message: `Your leave request from ${leave.startDate.toISOString().split('T')[0]} to ${leave.endDate.toISOString().split('T')[0]} has been ${status.toLowerCase()}.`,
        data: { leaveId: id },
      },
    });

    // If approved, cancel any existing appointments during that period
    if (status === 'APPROVED') {
      const affectedAppointments = await prisma.appointment.findMany({
        where: {
          doctorId: leave.doctorId,
          slotDate: { gte: leave.startDate, lte: leave.endDate },
          status: { notIn: ['CANCELLED', 'COMPLETED'] },
        },
        include: {
          patient: { include: { user: true } },
        },
      });

      for (const apt of affectedAppointments) {
        await prisma.appointment.update({
          where: { id: apt.id },
          data: { status: 'CANCELLED', cancellationReason: 'Doctor is on leave' },
        });

        await prisma.notification.create({
          data: {
            userId: apt.patient.user.id,
            type: 'DOCTOR_LEAVE',
            title: 'Appointment Cancelled - Doctor on Leave',
            message: `Your appointment on ${apt.slotDate.toISOString().split('T')[0]} at ${apt.slotTime} has been cancelled as the doctor is on leave. Please reschedule.`,
            data: { appointmentId: apt.id },
          },
        });
      }
    }

    sendSuccess(res, leave, `Leave ${status.toLowerCase()} successfully`);
  } catch (error) {
    sendError(res, 'Failed to process leave request', 500);
  }
}

// GET /api/admin/leaves
// Get all leave requests with optional status filter
export async function getAllLeaves(req: AuthRequest, res: Response) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { status } = req.query;

    const where: any = {};
    if (status) where.status = status;

    const [leaves, total] = await Promise.all([
      prisma.doctorLeave.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          doctor: {
            include: {
              user: { select: { name: true, email: true } },
              specialization: true,
            },
          },
        },
      }),
      prisma.doctorLeave.count({ where }),
    ]);

    sendSuccess(res, leaves, 'Leaves fetched', 200, {
      page, limit, total, totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    sendError(res, 'Failed to fetch leaves', 500);
  }
}

// GET /api/admin/reports
// Generate appointment reports with trends and distributions
export async function getReports(req: AuthRequest, res: Response) {
  try {
    const { period = 'monthly' } = req.query;

    const now = new Date();
    let startDate: Date;

    if (period === 'weekly') {
      startDate = new Date(now.setDate(now.getDate() - 7));
    } else if (period === 'yearly') {
      startDate = new Date(now.setFullYear(now.getFullYear() - 1));
    } else {
      startDate = new Date(now.setMonth(now.getMonth() - 1));
    }

    const appointments = await prisma.appointment.findMany({
      where: { createdAt: { gte: startDate } },
      include: {
        doctor: {
          include: {
            user: { select: { name: true } },
            specialization: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    // Count appointments per day for trend chart
    const trend: Record<string, number> = {};
    appointments.forEach((apt) => {
      const key = apt.createdAt.toISOString().split('T')[0];
      trend[key] = (trend[key] || 0) + 1;
    });

    // Distribution by status
    const statusDist = {
      pending: appointments.filter((a) => a.status === 'PENDING').length,
      confirmed: appointments.filter((a) => a.status === 'CONFIRMED').length,
      completed: appointments.filter((a) => a.status === 'COMPLETED').length,
      cancelled: appointments.filter((a) => a.status === 'CANCELLED').length,
      rescheduled: appointments.filter((a) => a.status === 'RESCHEDULED').length,
    };

    // Distribution by specialization
    const specialtyDist: Record<string, number> = {};
    appointments.forEach((apt) => {
      const name = apt.doctor.specialization.name;
      specialtyDist[name] = (specialtyDist[name] || 0) + 1;
    });

    // Patient growth over period
    const patients = await prisma.patient.count({
      where: { createdAt: { gte: startDate } },
    });

    sendSuccess(res, {
      totalAppointments: appointments.length,
      newPatients: patients,
      trend,
      statusDistribution: statusDist,
      specialtyDistribution: specialtyDist,
    });
  } catch (error) {
    sendError(res, 'Failed to generate reports', 500);
  }
}

// GET /api/admin/audit-logs
// Get paginated audit logs
export async function getAuditLogs(req: AuthRequest, res: Response) {
  try {
    const { page, limit, skip } = parsePagination(req.query);

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true, email: true, role: true } },
        },
      }),
      prisma.auditLog.count(),
    ]);

    sendSuccess(res, logs, 'Audit logs fetched', 200, {
      page, limit, total, totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    sendError(res, 'Failed to fetch audit logs', 500);
  }
}

// GET/POST/DELETE /api/admin/specializations
// CRUD for medical specializations
export async function manageSpecializations(req: AuthRequest, res: Response) {
  try {
    if (req.method === 'GET') {
      const specializations = await prisma.specialization.findMany({
        orderBy: { name: 'asc' },
        include: { _count: { select: { doctors: true } } },
      });
      return sendSuccess(res, specializations);
    }

    if (req.method === 'POST') {
      const { name, description } = req.body;
      const spec = await prisma.specialization.create({
        data: { name, description },
      });
      return sendSuccess(res, spec, 'Specialization added', 201);
    }

    if (req.method === 'DELETE') {
      const { id } = req.params;
      await prisma.specialization.delete({ where: { id } });
      return sendSuccess(res, null, 'Specialization removed');
    }

    sendError(res, 'Method not allowed', 405);
  } catch (error) {
    sendError(res, 'Failed to manage specializations', 500);
  }
}

// GET /api/admin/appointments
// Get all appointments with search and status filters
export async function getAppointments(req: AuthRequest, res: Response) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { search, status } = req.query;

    const where: any = {};
    if (status && status !== 'All') where.status = status;
    if (search) {
      where.OR = [
        { doctor: { user: { name: { contains: search as string, mode: 'insensitive' } } } },
        { patient: { user: { name: { contains: search as string, mode: 'insensitive' } } } },
      ];
    }

    const [appointments, total] = await Promise.all([
      prisma.appointment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          patient: { include: { user: { select: { name: true, email: true } } } },
          doctor: { include: { user: { select: { name: true } }, specialization: true } },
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
