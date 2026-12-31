import { z } from "zod";

export const TravelClassSchema = z.enum(["1A", "2A", "3A", "SL", "CC", "EC"]);

export const SearchQuerySchema = z.object({
  from: z.string().trim().min(2).max(5).optional(),
  to: z.string().trim().min(2).max(5).optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
    .optional(),
  passengers: z.coerce.number().int().min(1).max(6).default(1),
  travelClass: TravelClassSchema.optional(),
  trainType: z.string().trim().max(40).optional(),
  sort: z.enum(["departure", "duration", "fare"]).default("departure"),
});

export const HoldSeatsSchema = z.object({
  journeyId: z.string().min(4).max(100),
  coachId: z.string().min(4).max(100),
  seatIds: z.array(z.string().min(4).max(100)).min(1).max(6),
});

export const PassengerSchema = z.object({
  seatId: z.string().min(4).max(100),
  fullName: z.string().trim().min(2, "Enter full name").max(80),
  age: z.coerce.number().int().min(1).max(120),
  gender: z.enum(["M", "F", "O"]),
  idType: z.enum(["AADHAAR_MASKED", "PAN_MASKED", "PASSPORT"]).default("AADHAAR_MASKED"),
  idLast4: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Enter last 4 digits only")
    .default("0000"),
  mealPreference: z.enum(["VEG", "NON_VEG", "JAIN", "NONE"]).default("VEG"),
});

export const CreateBookingSchema = z.object({
  holdId: z.string().min(4).max(100),
  contactEmail: z.string().trim().email("Enter a valid email"),
  contactPhone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s-]{8,14}$/, "Enter a valid phone number"),
  passengers: z.array(PassengerSchema).min(1).max(6),
});

export const CancelBookingSchema = z.object({
  reason: z.string().trim().min(3).max(240).default("Passenger requested cancellation"),
});

export const SignInSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6).max(120),
});

export const RegisterSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  phone: z.string().trim().min(8).max(16).optional(),
  password: z.string().min(6).max(120),
});

export const ProfileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(16).optional(),
  notificationPrefs: z
    .object({
      email: z.boolean(),
      sms: z.boolean(),
      holdAlerts: z.boolean(),
    })
    .optional(),
});

export const PaymentWebhookSchema = z.object({
  eventId: z.string().min(4),
  providerOrderId: z.string().min(4),
  providerPaymentId: z.string().min(4),
  status: z.enum(["SUCCEEDED", "FAILED"]),
  amountInr: z.number().positive(),
  signature: z.string().min(16),
  timestamp: z.number().int(),
});

export const AdminTrainUpdateSchema = z.object({
  name: z.string().trim().min(3).max(80).optional(),
  maxSpeedKmph: z.coerce.number().int().min(60).max(200).optional(),
  isActive: z.boolean().optional(),
  description: z.string().trim().min(10).max(400).optional(),
});
