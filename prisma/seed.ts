import { PrismaClient, AppointmentStatus, InvoiceStatus, QueueStatus, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const password = 'Password123!';

async function user(name: string, email: string, role: Role, phone?: string) {
  return prisma.user.upsert({
    where: { email },
    update: {},
    create: { name, email, role, phone, passwordHash: await bcrypt.hash(password, 12) }
  });
}

function addDays(date: Date, days: number, hour = 9, minute = 0) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

async function main() {
  await prisma.$transaction([
    prisma.payment.deleteMany(),
    prisma.invoiceItem.deleteMany(),
    prisma.invoice.deleteMany(),
    prisma.visitNote.deleteMany(),
    prisma.queueToken.deleteMany(),
    prisma.appointment.deleteMany(),
    prisma.doctorAvailability.deleteMany(),
    prisma.service.deleteMany(),
    prisma.doctorProfile.deleteMany(),
    prisma.patientProfile.deleteMany(),
    prisma.clinicMember.deleteMany(),
    prisma.medicalFile.deleteMany(),
    prisma.auditLog.deleteMany(),
    prisma.aiLog.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.clinic.deleteMany(),
    prisma.user.deleteMany()
  ]);

  const superAdmin = await user('Super Admin', 'super@clinicops.dev', Role.SUPER_ADMIN, '+1 555 0000');
  const admin = await user('Clinic Admin', 'admin@clinicops.dev', Role.CLINIC_ADMIN, '+1 555 0100');
  const doctorDemo = await user('Dr. Sara Khan', 'doctor@clinicops.dev', Role.DOCTOR, '+1 555 0110');
  const receptionDemo = await user('Reception Desk', 'reception@clinicops.dev', Role.RECEPTIONIST, '+1 555 0120');
  const patientDemo = await user('Patient Demo', 'patient@clinicops.dev', Role.PATIENT, '+1 555 0130');

  const clinics = await Promise.all([
    prisma.clinic.create({ data: { name: 'Northside Family Clinic', slug: 'northside-family', address: '41 Wellness Ave', phone: '+1 555 1010', email: 'hello@northside.dev', timezone: 'America/Los_Angeles' } }),
    prisma.clinic.create({ data: { name: 'CareBridge Medical Center', slug: 'carebridge', address: '12 Bridge Road', phone: '+1 555 2020', email: 'hello@carebridge.dev', timezone: 'America/Los_Angeles' } })
  ]);
  const [clinic] = clinics;

  await prisma.clinicMember.createMany({
    data: [
      { clinicId: clinic.id, userId: admin.id, role: Role.CLINIC_ADMIN },
      { clinicId: clinic.id, userId: doctorDemo.id, role: Role.DOCTOR },
      { clinicId: clinic.id, userId: receptionDemo.id, role: Role.RECEPTIONIST },
      { clinicId: clinic.id, userId: patientDemo.id, role: Role.PATIENT }
    ]
  });

  const doctorUsers = [doctorDemo];
  for (let i = 2; i <= 4; i += 1) {
    const u = await user(`Dr. Demo ${i}`, `doctor${i}@clinicops.dev`, Role.DOCTOR, `+1 555 01${i}${i}`);
    doctorUsers.push(u);
    await prisma.clinicMember.create({ data: { clinicId: clinic.id, userId: u.id, role: Role.DOCTOR } });
  }

  const receptionistUsers = [receptionDemo];
  for (let i = 2; i <= 3; i += 1) {
    const u = await user(`Receptionist ${i}`, `reception${i}@clinicops.dev`, Role.RECEPTIONIST);
    receptionistUsers.push(u);
    await prisma.clinicMember.create({ data: { clinicId: clinic.id, userId: u.id, role: Role.RECEPTIONIST } });
  }

  const specializations = ['Family Medicine', 'Pediatrics', 'Dermatology', 'Cardiology'];
  const doctors = [];
  for (let i = 0; i < doctorUsers.length; i += 1) {
    const profile = await prisma.doctorProfile.create({
      data: {
        userId: doctorUsers[i].id,
        clinicId: clinic.id,
        specialization: specializations[i] ?? 'General Medicine',
        bio: 'Experienced clinician focused on patient-centered care and efficient follow-up.',
        consultationFee: 80 + i * 25
      }
    });
    doctors.push(profile);
    for (let day = 1; day <= 5; day += 1) {
      await prisma.doctorAvailability.create({ data: { doctorId: profile.id, dayOfWeek: day, startTime: '09:00', endTime: '17:00', slotMins: 30 } });
    }
  }

  const services = await Promise.all([
    prisma.service.create({ data: { clinicId: clinic.id, name: 'General Consultation', price: 80, durationMins: 30 } }),
    prisma.service.create({ data: { clinicId: clinic.id, name: 'Follow-up Visit', price: 55, durationMins: 20 } }),
    prisma.service.create({ data: { clinicId: clinic.id, name: 'Specialist Consultation', price: 140, durationMins: 45 } })
  ]);

  const patientUsers = [patientDemo];
  for (let i = 2; i <= 20; i += 1) {
    patientUsers.push(await user(`Patient ${i}`, `patient${i}@clinicops.dev`, Role.PATIENT, `+1 555 2${String(i).padStart(3, '0')}`));
  }
  const patients = [];
  for (let i = 0; i < patientUsers.length; i += 1) {
    const p = await prisma.patientProfile.create({
      data: {
        userId: patientUsers[i].id,
        clinicId: clinic.id,
        dateOfBirth: addDays(new Date('1990-01-01'), i * 130),
        gender: i % 2 === 0 ? 'Female' : 'Male',
        address: `${100 + i} Health Street`,
        emergencyContact: '+1 555 9999'
      }
    });
    patients.push(p);
    await prisma.clinicMember.upsert({
      where: { clinicId_userId: { clinicId: clinic.id, userId: patientUsers[i].id } },
      update: {},
      create: { clinicId: clinic.id, userId: patientUsers[i].id, role: Role.PATIENT }
    });
  }

  const statuses = [AppointmentStatus.CONFIRMED, AppointmentStatus.CHECKED_IN, AppointmentStatus.COMPLETED, AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW, AppointmentStatus.PENDING];
  const appointments = [];
  for (let i = 0; i < 50; i += 1) {
    const doctor = doctors[i % doctors.length];
    const patient = patients[i % patients.length];
    const service = services[i % services.length];
    const status = statuses[i % statuses.length];
    const start = addDays(new Date(), (i % 14) - 7, 9 + (i % 7), i % 2 === 0 ? 0 : 30);
    const end = new Date(start.getTime() + service.durationMins * 60_000);
    const appt = await prisma.appointment.create({
      data: { clinicId: clinic.id, doctorId: doctor.id, patientId: patient.id, serviceId: service.id, status, startTime: start, endTime: end, reason: i % 3 === 0 ? 'Follow-up and record review' : 'General consultation' }
    });
    appointments.push(appt);
  }

  for (let i = 0; i < 20; i += 1) {
    const appt = appointments.find((a, idx) => idx >= i && a.status === AppointmentStatus.COMPLETED) ?? appointments[i];
    await prisma.visitNote.create({
      data: {
        appointmentId: appt.id,
        patientId: appt.patientId,
        doctorId: appt.doctorId,
        rawNotes: 'Patient visit completed. Notes include symptoms discussed, vitals reviewed, and follow-up reminders documented by clinician.',
        aiSummary: 'Administrative summary: visit completed, follow-up reminders noted, and record updated. This is an administrative summary only and not medical advice. Please consult your doctor for medical guidance.',
        followUpDate: addDays(new Date(), 21)
      }
    }).catch(() => undefined);
  }

  for (let i = 0; i < 15; i += 1) {
    const patient = patients[i % patients.length];
    const appt = appointments[i];
    const subtotal = 80 + (i % 3) * 35;
    const discount = i % 4 === 0 ? 10 : 0;
    const tax = Number(((subtotal - discount) * 0.08).toFixed(2));
    const total = subtotal - discount + tax;
    const paidAmount = i % 3 === 0 ? total : i % 3 === 1 ? Math.round(total / 2) : 0;
    const status = paidAmount >= total ? InvoiceStatus.PAID : paidAmount > 0 ? InvoiceStatus.PARTIALLY_PAID : InvoiceStatus.ISSUED;
    const invoice = await prisma.invoice.create({
      data: {
        clinicId: clinic.id,
        patientId: patient.id,
        appointmentId: i < 12 ? appt.id : undefined,
        invoiceNumber: `INV-${String(i + 1).padStart(5, '0')}`,
        subtotal,
        discount,
        tax,
        total,
        paidAmount,
        status,
        items: { create: [{ description: 'Consultation', quantity: 1, unitPrice: subtotal, total: subtotal }] }
      }
    });
    if (paidAmount > 0) await prisma.payment.create({ data: { invoiceId: invoice.id, amount: paidAmount, method: 'cash', reference: `PAY-${i + 1}` } });
  }

  const todayAppointments = appointments.filter((a) => {
    const t = new Date();
    return a.startTime.toDateString() === t.toDateString() && [AppointmentStatus.CONFIRMED, AppointmentStatus.CHECKED_IN].includes(a.status);
  }).slice(0, 10);
  for (let i = 0; i < todayAppointments.length; i += 1) {
    await prisma.queueToken.create({
      data: { clinicId: clinic.id, appointmentId: todayAppointments[i].id, tokenNumber: `A${String(i + 1).padStart(3, '0')}`, status: i === 0 ? QueueStatus.CALLED : QueueStatus.WAITING }
    });
  }

  await prisma.auditLog.create({ data: { clinicId: clinic.id, userId: superAdmin.id, action: 'seed.completed', entity: 'System', metadata: { demoAccounts: 5 } } });
}

main()
  .then(async () => {
    await prisma.$disconnect();
    console.log('Seed completed. Demo password:', password);
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
