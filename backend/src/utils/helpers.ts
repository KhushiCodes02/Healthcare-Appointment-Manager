import bcrypt from 'bcryptjs';

// Hash a plain text password using bcrypt with 12 salt rounds
export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

// Compare a plain text password against a hashed one
export function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Generate a random OTP of specified length
export function generateOtp(length: number = 6): string {
  return Math.floor(100000 + Math.random() * 900000).toString().slice(0, length);
}

// Parse pagination parameters from query string with safe defaults
export function parsePagination(query: any): { page: number; limit: number; skip: number } {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

// Generate time slots between start and end time with given duration
export function generateTimeSlots(
  startTime: string,
  endTime: string,
  slotDuration: number
): string[] {
  const slots: string[] = [];
  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);

  let currentMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;

  while (currentMinutes + slotDuration <= endMinutes) {
    const h = Math.floor(currentMinutes / 60);
    const m = currentMinutes % 60;
    slots.push(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);
    currentMinutes += slotDuration;
  }

  return slots;
}

// Get the day of week from a date (0 = Sunday, 6 = Saturday)
export function getDayOfWeek(date: Date): number {
  return date.getDay();
}

// Format a date to YYYY-MM-DD string
export function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}
