declare module '@prisma/client' {
  class PrismaClient {
    constructor(options?: any);
    $connect(): Promise<void>;
    $disconnect(): Promise<void>;
    user: any;
    patient: any;
    doctor: any;
    specialization: any;
    doctorAvailability: any;
    doctorLeave: any;
    appointment: any;
    symptom: any;
    medicalReport: any;
    prescription: any;
    aISummary: any;
    notification: any;
    calendarEvent: any;
    medicationReminder: any;
    auditLog: any;
  }
  export { PrismaClient };
}

declare module 'morgan' {
  import { RequestHandler } from 'express';
  export default function morgan(format: string, options?: any): RequestHandler;
}
