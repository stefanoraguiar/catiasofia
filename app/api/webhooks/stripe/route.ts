import { NextResponse } from "next/server"
import type Stripe from "stripe"
import { failCheckoutSession, fulfillCheckoutSession } from "@/lib/checkout"
import { getStripe } from "@/lib/stripe"

export async function POST(request: Request) {
  const stripe = getStripe()
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!stripe || !secret) {
    return NextResponse.json({ error: "Stripe webhook is not configured" }, { status: 500 })
  }
  const signature = request.headers.get("stripe-signature")
  if (!signature) return NextResponse.json({ error: "Missing signature" }, { status: 400 })

  const payload = await request.text()
  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(payload, signature, secret)
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 })
  }

  const session = event.data.object as Stripe.Checkout.Session
  try {
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      await fulfillCheckoutSession(session)
    } else if (event.type === "checkout.session.async_payment_failed" || event.type === "checkout.session.expired") {
      await failCheckoutSession(session)
    }
  } catch {
    console.error("stripe webhook failed", event.type)
    return NextResponse.json({ error: "Handler failed" }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}
