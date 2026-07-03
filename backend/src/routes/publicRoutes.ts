import { Router } from 'express';
import prisma from '../utils/prisma';
import { sendSuccess, sendError, sendPaginated } from '../utils/response';
import { parsePagination } from '../utils/helpers';

const router = Router();

// GET /api/public/doctors
// Public listing of available doctors with search and filter
router.get('/doctors', async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { search, specialization } = req.query;

    const where: any = { isAvailable: true };

    if (specialization) {
      where.specialization = {
        name: { contains: specialization as string, mode: 'insensitive' },
      };
    }

    if (search) {
      where.OR = [
        { user: { name: { contains: search as string, mode: 'insensitive' } } },
        { specialization: { name: { contains: search as string, mode: 'insensitive' } } },
      ];
    }

    const [doctors, total] = await Promise.all([
      prisma.doctor.findMany({
        where,
        skip,
        take: limit,
        include: {
          user: { select: { name: true, email: true } },
          specialization: true,
          availabilities: {
            where: { isActive: true },
            select: { dayOfWeek: true, startTime: true, endTime: true },
          },
          _count: { select: { appointments: { where: { status: 'CONFIRMED' } } } },
        },
        orderBy: { rating: 'desc' },
      }),
      prisma.doctor.count({ where }),
    ]);

    sendPaginated(res, doctors, total, page, limit, 'Doctors fetched');
  } catch (error) {
    console.error('Public doctors error:', error);
    sendError(res, 'Failed to fetch doctors', 500);
  }
});

// GET /api/public/doctors/:id
// Get detailed info about a specific doctor
router.get('/doctors/:id', async (req, res) => {
  try {
    const doctor = await prisma.doctor.findUnique({
      where: { id: req.params.id },
      include: {
        user: { select: { name: true, email: true, phone: true } },
        specialization: true,
        availabilities: {
          where: { isActive: true },
          orderBy: { dayOfWeek: 'asc' },
        },
      },
    });

    if (!doctor) {
      return sendError(res, 'Doctor not found', 404);
    }

    sendSuccess(res, doctor);
  } catch (error) {
    sendError(res, 'Failed to fetch doctor details', 500);
  }
});

// GET /api/public/specializations
// Get all medical specializations
router.get('/specializations', async (req, res) => {
  try {
    const specializations = await prisma.specialization.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { doctors: true } } },
    });
    sendSuccess(res, specializations);
  } catch (error) {
    sendError(res, 'Failed to fetch specializations', 500);
  }
});

// POST /api/public/contact
// Simple contact form submission
router.post('/contact', (req, res) => {
  const { name, email, message } = req.body;

  if (!name || !email || !message) {
    return sendError(res, 'Please fill in all required fields', 400);
  }

  // In production, this would send an email or store the inquiry
  console.log('Contact form submission:', { name, email, message });

  sendSuccess(res, null, 'Thank you for reaching out! We will get back to you soon.');
});

export default router;
