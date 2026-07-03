import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create specializations
  const specializations = await Promise.all([
    prisma.specialization.upsert({ where: { name: 'General Medicine' }, update: {}, create: { name: 'General Medicine', description: 'Primary care for common health issues' } }),
    prisma.specialization.upsert({ where: { name: 'Cardiology' }, update: {}, create: { name: 'Cardiology', description: 'Heart and cardiovascular system' } }),
    prisma.specialization.upsert({ where: { name: 'Orthopedics' }, update: {}, create: { name: 'Orthopedics', description: 'Bones, joints, and muscles' } }),
    prisma.specialization.upsert({ where: { name: 'Pediatrics' }, update: {}, create: { name: 'Pediatrics', description: 'Medical care for children' } }),
    prisma.specialization.upsert({ where: { name: 'Dermatology' }, update: {}, create: { name: 'Dermatology', description: 'Skin, hair, and nail conditions' } }),
    prisma.specialization.upsert({ where: { name: 'Neurology' }, update: {}, create: { name: 'Neurology', description: 'Brain and nervous system disorders' } }),
    prisma.specialization.upsert({ where: { name: 'Ophthalmology' }, update: {}, create: { name: 'Ophthalmology', description: 'Eye care and vision' } }),
    prisma.specialization.upsert({ where: { name: 'ENT' }, update: {}, create: { name: 'ENT', description: 'Ear, nose, and throat' } }),
    prisma.specialization.upsert({ where: { name: 'Dentistry' }, update: {}, create: { name: 'Dentistry', description: 'Dental and oral health' } }),
    prisma.specialization.upsert({ where: { name: 'Psychiatry' }, update: {}, create: { name: 'Psychiatry', description: 'Mental health and wellness' } }),
  ]);

  console.log(`Created ${specializations.length} specializations`);

  const hashedPassword = await bcrypt.hash('password123', 12);

  // Create admin user
  const admin = await prisma.user.upsert({
    where: { email: 'admin@healthcare.com' },
    update: {},
    create: {
      email: 'admin@healthcare.com',
      password: hashedPassword,
      name: 'Admin User',
      role: 'ADMIN',
      isVerified: true,
    },
  });
  console.log('Created admin user:', admin.email);

  // Create patient user
  const patientUser = await prisma.user.upsert({
    where: { email: 'patient@healthcare.com' },
    update: {},
    create: {
      email: 'patient@healthcare.com',
      password: hashedPassword,
      name: 'John Doe',
      role: 'PATIENT',
      isVerified: true,
      patient: {
        create: {
          dateOfBirth: new Date('1990-05-15'),
          gender: 'Male',
          bloodGroup: 'O+',
          city: 'New York',
        },
      },
    },
    include: { patient: true },
  });
  console.log('Created patient user:', patientUser.email);

  // ---- DOCTORS ----
  const doctorDefs = [
    { name: 'Dr. Sarah Johnson', email: 'doctor@healthcare.com', spec: 0, license: 'MD12346', qual: 'MD - General Medicine', exp: 12, fee: 500, rate: 4.8, bio: 'Experienced general physician with a focus on preventive care.', time: '09:00', timeEnd: '17:00' },
    { name: 'Dr. Rajesh Kumar', email: 'rajesh@healthcare.com', spec: 1, license: 'MD23451', qual: 'DM - Cardiology', exp: 15, fee: 1200, rate: 4.9, bio: 'Senior cardiologist specializing in interventional cardiology.', time: '10:00', timeEnd: '16:00' },
    { name: 'Dr. Priya Sharma', email: 'priya@healthcare.com', spec: 3, license: 'MD34512', qual: 'MD - Pediatrics', exp: 10, fee: 600, rate: 4.7, bio: 'Child specialist with expertise in adolescent medicine.', time: '09:00', timeEnd: '15:00' },
    { name: 'Dr. James Wilson', email: 'james@healthcare.com', spec: 2, license: 'MD45123', qual: 'MS - Orthopedics', exp: 18, fee: 1000, rate: 4.8, bio: 'Orthopedic surgeon specializing in sports injuries.', time: '11:00', timeEnd: '18:00' },
    { name: 'Dr. Ananya Patel', email: 'ananya@healthcare.com', spec: 4, license: 'MD51234', qual: 'MD - Dermatology', exp: 8, fee: 800, rate: 4.6, bio: 'Skin specialist with advanced training in cosmetic dermatology.', time: '10:00', timeEnd: '17:00' },
    { name: 'Dr. Michael Chen', email: 'michael@healthcare.com', spec: 5, license: 'MD62345', qual: 'DM - Neurology', exp: 14, fee: 1500, rate: 4.9, bio: 'Neurologist specializing in stroke and movement disorders.', time: '09:00', timeEnd: '16:00' },
    { name: 'Dr. Lisa Anderson', email: 'lisa@healthcare.com', spec: 6, license: 'MD73456', qual: 'MS - Ophthalmology', exp: 11, fee: 700, rate: 4.7, bio: 'Eye surgeon with expertise in cataract and LASIK.', time: '10:00', timeEnd: '17:00' },
    { name: 'Dr. Vikram Singh', email: 'vikram@healthcare.com', spec: 7, license: 'MD84567', qual: 'MS - ENT', exp: 9, fee: 600, rate: 4.5, bio: 'ENT specialist treating sinus and hearing disorders.', time: '09:00', timeEnd: '15:00' },
    { name: 'Dr. Emily Davis', email: 'emily@healthcare.com', spec: 8, license: 'MD95678', qual: 'MDS - Dentistry', exp: 7, fee: 400, rate: 4.6, bio: 'Dental surgeon offering cosmetic and restorative dentistry.', time: '10:00', timeEnd: '18:00' },
    { name: 'Dr. Arjun Mehta', email: 'arjun@healthcare.com', spec: 9, license: 'MD06789', qual: 'MD - Psychiatry', exp: 13, fee: 900, rate: 4.8, bio: 'Psychiatrist specializing in anxiety and mood disorders.', time: '11:00', timeEnd: '17:00' },
    { name: 'Dr. Sophia Martinez', email: 'sophia@healthcare.com', spec: 0, license: 'MD17890', qual: 'MD - General Medicine', exp: 6, fee: 400, rate: 4.4, bio: 'General physician passionate about community health.', time: '08:00', timeEnd: '14:00' },
    { name: 'Dr. David Kim', email: 'david@healthcare.com', spec: 1, license: 'MD28901', qual: 'DM - Cardiology', exp: 20, fee: 1800, rate: 4.9, bio: 'Renowned cardiologist with 20+ years of experience.', time: '14:00', timeEnd: '20:00' },
    { name: 'Dr. Neha Gupta', email: 'neha@healthcare.com', spec: 3, license: 'MD39012', qual: 'MD - Pediatrics', exp: 5, fee: 500, rate: 4.3, bio: 'Dedicated pediatrician with a gentle approach.', time: '09:00', timeEnd: '13:00' },
    { name: 'Dr. Robert Taylor', email: 'robert@healthcare.com', spec: 2, license: 'MD40123', qual: 'MS - Orthopedics', exp: 16, fee: 1100, rate: 4.7, bio: 'Joint replacement and arthroscopy specialist.', time: '13:00', timeEnd: '19:00' },
    { name: 'Dr. Meera Joshi', email: 'meera@healthcare.com', spec: 4, license: 'MD51235', qual: 'MD - Dermatology', exp: 10, fee: 750, rate: 4.5, bio: 'Clinical and aesthetic dermatology expert.', time: '09:00', timeEnd: '16:00' },
  ];

  const createdDoctors: any[] = [];

  for (const d of doctorDefs) {
    const user = await prisma.user.upsert({
      where: { email: d.email },
      update: {},
      create: {
        email: d.email,
        password: hashedPassword,
        name: d.name,
        role: 'DOCTOR',
        isVerified: true,
        doctor: {
          create: {
            specializationId: specializations[d.spec].id,
            licenseNumber: d.license,
            qualification: d.qual,
            experience: d.exp,
            consultationFee: d.fee,
            bio: d.bio,
            rating: d.rate,
            slotDuration: 30,
          },
        },
      },
      include: { doctor: true },
    });
    createdDoctors.push(user);
    console.log('Created doctor:', user.email);
  }

  // Create availability (Mon-Fri) for all doctors, plus selected ones on Saturday
  await prisma.doctorAvailability.deleteMany({});

  for (const user of createdDoctors) {
    const doc = user.doctor!;
    const def = doctorDefs.find(d => d.email === user.email)!;

    for (let day = 1; day <= 5; day++) {
      await prisma.doctorAvailability.create({
        data: {
          doctorId: doc.id,
          dayOfWeek: day,
          startTime: def.time,
          endTime: def.timeEnd,
          isActive: true,
        },
      });
    }

    // Saturday (day=6): half-day for doctors with 6+ hours weekday slots
    const startH = parseInt(def.time.split(':')[0]);
    const endH = parseInt(def.timeEnd.split(':')[0]);
    if (endH - startH >= 6) {
      await prisma.doctorAvailability.create({
        data: {
          doctorId: doc.id,
          dayOfWeek: 6,
          startTime: '09:00',
          endTime: '13:00',
          isActive: true,
        },
      });
    }
  }

  console.log(`Created availability for ${createdDoctors.length} doctors`);

  // Create some sample appointments for the patient (past and upcoming)
  if (patientUser.patient && createdDoctors.length > 1) {
    const today = new Date();
    const statuses = ['COMPLETED', 'COMPLETED', 'CONFIRMED', 'PENDING'] as const;
    const sampleDates = [
      new Date(today.getTime() - 14 * 86400000),
      new Date(today.getTime() - 7 * 86400000),
      new Date(today.getTime() + 3 * 86400000),
      new Date(today.getTime() + 10 * 86400000),
    ];

    for (let i = 0; i < 4; i++) {
      const doc = createdDoctors[i + 1]?.doctor;
      if (!doc) continue;

      await prisma.appointment.create({
        data: {
          patientId: patientUser.patient.id,
          doctorId: doc.id,
          slotDate: sampleDates[i],
          slotTime: '10:00',
          status: statuses[i],
          reason: i < 2 ? 'Follow-up checkup' : 'General consultation',
          createdAt: new Date(today.getTime() - (14 - i * 4) * 86400000),
        },
      });
    }

    // Create a cancelled appointment
    const cancelDoc = createdDoctors[5]?.doctor;
    if (cancelDoc) {
      await prisma.appointment.create({
        data: {
          patientId: patientUser.patient.id,
          doctorId: cancelDoc.id,
          slotDate: new Date(today.getTime() - 3 * 86400000),
          slotTime: '14:00',
          status: 'CANCELLED',
          reason: 'Had a scheduling conflict',
          cancellationReason: 'Patient cancelled due to conflict',
          createdAt: new Date(today.getTime() - 10 * 86400000),
        },
      });
    }
  }

  // Create sample notifications
  const existingNotifs = await prisma.notification.count({ where: { userId: patientUser.id } });
  if (existingNotifs === 0) {
    const notificationData: { title: string; message: string; type: any }[] = [
      { title: 'Appointment Confirmed', message: 'Your appointment with Dr. Rajesh Kumar has been confirmed for a follow-up visit.', type: 'BOOKING_CONFIRMATION' },
      { title: 'Appointment Reminder', message: 'Reminder: You have an appointment with Dr. Priya Sharma tomorrow at 09:00 AM.', type: 'APPOINTMENT_REMINDER' },
      { title: 'Prescription Ready', message: 'Your prescription from Dr. Sarah Johnson is ready for review.', type: 'PRESCRIPTION_READY' },
      { title: 'Follow-up Reminder', message: 'Time for your follow-up visit. Please book an appointment.', type: 'FOLLOW_UP_REMINDER' },
      { title: 'Appointment Rescheduled', message: 'Your appointment with Dr. James Wilson has been rescheduled.', type: 'RESCHEDULING' },
    ];

    for (let i = 0; i < notificationData.length; i++) {
      await prisma.notification.create({
        data: {
          userId: patientUser.id,
          title: notificationData[i].title,
          message: notificationData[i].message,
          type: notificationData[i].type,
          isRead: i > 1,
          createdAt: new Date(Date.now() - i * 86400000),
        },
      });
    }
  }

  // Create sample leave requests for some doctors
  await prisma.doctorLeave.deleteMany({});
  if (createdDoctors.length >= 3) {
    const leaveDoctors = [createdDoctors[1], createdDoctors[3], createdDoctors[5]];
    const today = new Date();
    const leaveData = [
      { doctorId: leaveDoctors[0]!.doctor!.id, startDate: new Date(today.getTime() + 14 * 86400000), endDate: new Date(today.getTime() + 16 * 86400000), reason: 'Annual leave - family vacation', status: 'PENDING' as const },
      { doctorId: leaveDoctors[1]!.doctor!.id, startDate: new Date(today.getTime() + 7 * 86400000), endDate: new Date(today.getTime() + 8 * 86400000), reason: 'Medical appointment', status: 'APPROVED' as const, approvedBy: admin.id },
      { doctorId: leaveDoctors[2]!.doctor!.id, startDate: new Date(today.getTime() - 30 * 86400000), endDate: new Date(today.getTime() - 28 * 86400000), reason: 'Personal reasons', status: 'REJECTED' as const, approvedBy: admin.id },
    ];

    for (const ld of leaveData) {
      await prisma.doctorLeave.create({ data: ld });
    }
    console.log(`Created ${leaveData.length} sample leave requests`);
  }

  console.log('\nSeed completed successfully!');
  console.log('\nDemo Accounts:');
  console.log('  Admin:   admin@healthcare.com / password123');
  console.log('  Patient: patient@healthcare.com / password123');
  console.log('');
  console.log('Doctor Accounts (all with password: password123):');
  createdDoctors.forEach(d => console.log(`  ${d.name}: ${d.email}`));
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
