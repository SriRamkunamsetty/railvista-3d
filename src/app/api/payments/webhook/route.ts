import { NextRequest, NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/auth";
import { applyVerifiedPaymentWebhook } from "@/lib/db/sqlite";
import { PaymentWebhookSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = PaymentWebhookSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
    }

    const { eventId, providerOrderId, providerPaymentId, status, amountInr, signature, timestamp } =
      parsed.data;

    // Protect against replay older than 5 minutes
    if (Math.abs(Date.now() - timestamp) > 5 * 60 * 1000) {
      return NextResponse.json({ error: "Webhook timestamp expired" }, { status: 401 });
    }

    const signedBody = JSON.stringify({ eventId, providerOrderId, providerPaymentId, status, amountInr });
    if (!verifyWebhookSignature(signedBody, timestamp, signature)) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    const res = applyVerifiedPaymentWebhook({
      eventId,
      providerOrderId,
      providerPaymentId,
      status,
      amountInr,
    });

    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 409 });
    }

    return NextResponse.json(res);
  } catch (err) {
    console.error("POST /api/payments/webhook error", err);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
