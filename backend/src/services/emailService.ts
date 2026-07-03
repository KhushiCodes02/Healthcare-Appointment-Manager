import nodemailer from 'nodemailer';
import config from '../config';

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter | null {
  if (transporter) return transporter;

  if (!config.email.smtp.user || !config.email.smtp.pass) {
    console.warn('Email credentials not configured. Emails will not be sent.');
    return null;
  }

  transporter = nodemailer.createTransport({
    host: config.email.smtp.host,
    port: config.email.smtp.port,
    secure: config.email.smtp.port === 465,
    auth: {
      user: config.email.smtp.user,
      pass: config.email.smtp.pass,
    },
  });

  return transporter;
}

function wrapInTemplate(content: string, title: string): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 0; background: #f4f7f9; }
        .container { max-width: 600px; margin: 20px auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 12px rgba(0,0,0,0.08); }
        .header { background: linear-gradient(135deg, #0ea5e9, #06b6d4); padding: 30px; text-align: center; }
        .header h1 { color: white; margin: 0; font-size: 24px; }
        .content { padding: 30px; color: #334155; line-height: 1.6; }
        .footer { background: #f8fafc; padding: 20px; text-align: center; color: #64748b; font-size: 13px; }
        .btn { display: inline-block; padding: 12px 24px; background: #0ea5e9; color: white; text-decoration: none; border-radius: 8px; font-weight: 500; }
        .info-box { background: #f0f9ff; padding: 16px; border-radius: 8px; margin: 16px 0; border-left: 4px solid #0ea5e9; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header"><h1>${title}</h1></div>
        <div class="content">${content}</div>
        <div class="footer">
          <p>Healthcare Appointment Manager</p>
          <p>Your health is our priority. If you have questions, contact support.</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

async function sendEmail(
  to: string,
  subject: string,
  htmlContent: string,
  title: string = 'Healthcare App'
): Promise<boolean> {
  try {
    const t = getTransporter();
    if (!t) return false;

    const html = wrapInTemplate(htmlContent, title);

    await t.sendMail({
      from: `"Healthcare App" <${config.email.from}>`,
      to,
      subject,
      html,
    });

    console.log(`Email sent to ${to}: ${subject}`);
    return true;
  } catch (error) {
    console.error(`Failed to send email to ${to}:`, error);
    return false;
  }
}

export async function sendBookingConfirmation(
  to: string,
  patientName: string,
  doctorName: string,
  date: string,
  time: string
): Promise<boolean> {
  return sendEmail(
    to,
    'Appointment Confirmed - Healthcare App',
    `
      <p>Dear ${patientName},</p>
      <p>Your appointment has been successfully booked.</p>
      <div class="info-box">
        <p><strong>Doctor:</strong> Dr. ${doctorName}</p>
        <p><strong>Date:</strong> ${date}</p>
        <p><strong>Time:</strong> ${time}</p>
      </div>
      <p>Please arrive 15 minutes before your scheduled time. Bring any relevant medical records.</p>
      <p style="text-align:center;"><a class="btn" href="${config.frontendUrl}/patient/appointments">View Appointment</a></p>
    `,
    'Appointment Confirmed'
  );
}

export async function sendAppointmentReminder(
  to: string,
  patientName: string,
  doctorName: string,
  date: string,
  time: string
): Promise<boolean> {
  return sendEmail(
    to,
    'Reminder: Upcoming Appointment Tomorrow',
    `
      <p>Dear ${patientName},</p>
      <p>This is a friendly reminder about your appointment tomorrow.</p>
      <div class="info-box">
        <p><strong>Doctor:</strong> Dr. ${doctorName}</p>
        <p><strong>Date:</strong> ${date}</p>
        <p><strong>Time:</strong> ${time}</p>
      </div>
      <p>Please make sure to reach on time. You can reschedule if needed through your dashboard.</p>
    `,
    'Appointment Reminder'
  );
}

export async function sendCancellationEmail(
  to: string,
  patientName: string,
  doctorName: string,
  date: string,
  time: string
): Promise<boolean> {
  return sendEmail(
    to,
    'Appointment Cancelled',
    `
      <p>Dear ${patientName},</p>
      <p>Your appointment has been cancelled.</p>
      <div class="info-box" style="background:#fef2f2;border-left-color:#ef4444;">
        <p><strong>Doctor:</strong> Dr. ${doctorName}</p>
        <p><strong>Date:</strong> ${date}</p>
        <p><strong>Time:</strong> ${time}</p>
      </div>
      <p>If you would like to book a new appointment, please visit our website.</p>
      <p style="text-align:center;"><a class="btn" href="${config.frontendUrl}/patient/book">Book Again</a></p>
    `,
    'Appointment Cancelled'
  );
}

export async function sendPrescriptionReady(
  to: string,
  patientName: string,
  doctorName: string
): Promise<boolean> {
  return sendEmail(
    to,
    'Prescription Ready - Healthcare App',
    `
      <p>Dear ${patientName},</p>
      <p>Your prescription from Dr. ${doctorName} is now ready for viewing.</p>
      <p>You can view and download your prescription from your patient dashboard.</p>
      <p style="text-align:center;"><a class="btn" href="${config.frontendUrl}/patient/appointments">View Prescription</a></p>
    `,
    'Prescription Ready'
  );
}

export async function sendFollowUpReminder(
  to: string,
  patientName: string,
  doctorName: string,
  followUpDate: string
): Promise<boolean> {
  return sendEmail(
    to,
    'Follow-up Reminder',
    `
      <p>Dear ${patientName},</p>
      <p>This is a reminder about your follow-up appointment with Dr. ${doctorName}.</p>
      <p><strong>Scheduled follow-up date:</strong> ${followUpDate}</p>
      <p>Please log in to your account to schedule the appointment if you haven't already.</p>
    `,
    'Follow-up Reminder'
  );
}

export async function sendMedicationReminder(
  to: string,
  patientName: string,
  medicineName: string,
  dosage: string,
  time: string
): Promise<boolean> {
  return sendEmail(
    to,
    'Medication Reminder - Time for Your Medicine',
    `
      <p>Dear ${patientName},</p>
      <p>This is a gentle reminder to take your medication.</p>
      <div class="info-box" style="background:#f0fdf4;border-left-color:#22c55e;">
        <p><strong>Medicine:</strong> ${medicineName}</p>
        <p><strong>Dosage:</strong> ${dosage}</p>
        <p><strong>Time:</strong> ${time}</p>
      </div>
      <p>Please take your medication as prescribed by your doctor.</p>
    `,
    'Medication Reminder'
  );
}
