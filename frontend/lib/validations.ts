import { z } from 'zod';

export const enquirySchema = z.object({
  customerName: z.string().min(2, 'Please enter your full name'),
  customerEmail: z.string().email('Please enter a valid email address'),
  customerPhone: z.string().min(7, 'Please enter a valid phone number'),
  preferredContact: z.enum(['phone', 'email', 'whatsapp']),
  enquiryType: z.enum(['vehicle_enquiry', 'finance', 'trade_in', 'general']),
  message: z.string().min(10, 'Please share a brief message (at least 10 characters)'),
  vehicleDocumentId: z.string().optional(),
});

export type EnquiryFormValues = z.infer<typeof enquirySchema>;

export const testDriveSchema = z.object({
  customerName: z.string().min(2, 'Please enter your full name'),
  customerEmail: z.string().email('Please enter a valid email address'),
  customerPhone: z.string().min(7, 'Please enter a valid phone number'),
  preferredDate: z.string().min(1, 'Please select a preferred date'),
  preferredTimeSlot: z.string().min(1, 'Please select a time slot'),
  notes: z.string().optional(),
  vehicleDocumentId: z.string().min(1, 'Vehicle selection is required'),
});

export type TestDriveFormValues = z.infer<typeof testDriveSchema>;

export const reservationSchema = z.object({
  customerName: z.string().min(2, 'Please enter your full name'),
  customerEmail: z.string().email('Please enter a valid email address'),
  customerPhone: z.string().min(7, 'Please enter a valid phone number'),
  notes: z.string().optional(),
  vehicleDocumentId: z.string().min(1),
});

export type ReservationFormValues = z.infer<typeof reservationSchema>;
