import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { generateOrderNumber, getSiteSettings, logActivity } from '@/lib/utils';
import { PaymentMethod, PaymentStatus, SubscriptionStatus } from '@prisma/client';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Please sign in to subscribe' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const planId = String(body.planId || '');
    const method = String(body.method || 'BKASH_MANUAL') as PaymentMethod;
    const senderNumber = body.senderNumber ? String(body.senderNumber).trim() : null;
    const transactionId = body.transactionId ? String(body.transactionId).trim().toUpperCase() : null;

    const plan = await prisma.subscriptionPlan.findUnique({ where: { id: planId } });
    if (!plan || !plan.isActive) {
      return NextResponse.json({ error: 'Selected subscription plan not found' }, { status: 404 });
    }

    const settings = await getSiteSettings();
    const orderNumber = generateOrderNumber('SUB');
    const amount = Number(plan.price);
    const now = new Date();
    const endDate = new Date(now.getTime() + plan.durationDays * 24 * 60 * 60 * 1000);

    // Manual bKash / Nagad / Rocket submission
    if (method === 'BKASH_MANUAL' || method === 'NAGAD_MANUAL' || method === 'ROCKET_MANUAL') {
      if (!senderNumber || senderNumber.length < 8 || !transactionId || transactionId.length < 4) {
        return NextResponse.json(
          { error: 'Please enter both your sender mobile number and Transaction ID (TrxID).' },
          { status: 400 }
        );
      }

      const sub = await prisma.subscription.create({
        data: {
          userId: user.id,
          planId: plan.id,
          startDate: now,
          endDate,
          status: SubscriptionStatus.PENDING,
        },
      });

      const payment = await prisma.payment.create({
        data: {
          orderNumber,
          userId: user.id,
          subscriptionId: sub.id,
          amount,
          currency: plan.currency,
          method,
          senderNumber,
          transactionId,
          status: PaymentStatus.PENDING,
        },
      });

      await logActivity({
        userId: user.id,
        action: 'PAYMENT_SUBMITTED_MANUAL',
        entityType: 'PAYMENT',
        entityId: payment.id,
        details: `${method} ৳${amount} TrxID: ${transactionId}`,
      });

      return NextResponse.json({
        mode: 'manual_pending',
        orderNumber,
        paymentId: payment.id,
        message: 'Payment submitted! Once Admin verifies your TrxID, your subscription will activate immediately.',
        messageBn: 'আপনার পেমেন্ট তথ্য জমা হয়েছে! অ্যাডমিন TrxID যাচাই করার সাথে সাথে আপনার সাবস্ক্রিপশন সক্রিয় হয়ে যাবে।',
      });
    }

    // Instant Demo Activation (for testing or showcase when enabled in Admin Settings)
    if (method === 'DEMO_INSTANT') {
      if (settings.enable_demo_instant_pay === 'false') {
        return NextResponse.json({ error: 'Demo instant payment is disabled by Admin' }, { status: 403 });
      }

      // Expire any previous active sub or extend from latest endDate
      const currentActive = await prisma.subscription.findFirst({
        where: { userId: user.id, status: 'ACTIVE', endDate: { gt: now } },
        orderBy: { endDate: 'desc' },
      });
      const effectiveStart = currentActive ? currentActive.endDate : now;
      const effectiveEnd = new Date(effectiveStart.getTime() + plan.durationDays * 24 * 60 * 60 * 1000);

      const sub = await prisma.subscription.create({
        data: {
          userId: user.id,
          planId: plan.id,
          startDate: effectiveStart,
          endDate: effectiveEnd,
          status: SubscriptionStatus.ACTIVE,
        },
      });

      const payment = await prisma.payment.create({
        data: {
          orderNumber,
          userId: user.id,
          subscriptionId: sub.id,
          amount,
          currency: plan.currency,
          method: 'DEMO_INSTANT',
          transactionId: `DEMO-${Date.now().toString(36).toUpperCase()}`,
          status: PaymentStatus.COMPLETED,
          verifiedAt: now,
        },
      });

      await prisma.notification.create({
        data: {
          userId: user.id,
          title: 'Subscription Activated!',
          titleBn: 'সাবস্ক্রিপশন সক্রিয় হয়েছে!',
          message: `Your ${plan.name} (৳${amount}) is now active for ${plan.durationDays} days.`,
          messageBn: `আপনার ${plan.nameBn} (৳${amount}) সফলভাবে ${plan.durationDays} দিনের জন্য সক্রিয় হয়েছে।`,
          type: 'SUBSCRIPTION',
        },
      });

      return NextResponse.json({
        mode: 'activated',
        orderNumber,
        paymentId: payment.id,
        subscription: sub,
        message: 'Subscription activated immediately!',
        messageBn: 'আপনার সাবস্ক্রিপশন তাৎক্ষণিকভাবে সক্রিয় হয়েছে!',
      });
    }

    // SSLCommerz / bKash PGW Gateway-Ready Flow
    if (method === 'SSLCOMMERZ' || method === 'BKASH_PGW') {
      const sub = await prisma.subscription.create({
        data: {
          userId: user.id,
          planId: plan.id,
          startDate: now,
          endDate,
          status: SubscriptionStatus.PENDING,
        },
      });

      const payment = await prisma.payment.create({
        data: {
          orderNumber,
          userId: user.id,
          subscriptionId: sub.id,
          amount,
          currency: plan.currency,
          method,
          status: PaymentStatus.PENDING,
        },
      });

      const storeId = process.env.SSLCOMMERZ_STORE_ID;
      const storePass = process.env.SSLCOMMERZ_STORE_PASSWD;
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;

      if (method === 'SSLCOMMERZ' && storeId && storePass) {
        const isLive = settings.sslcommerz_mode === 'live';
        const gatewayEndpoint = isLive
          ? 'https://securepay.sslcommerz.com/gwprocess/v4/api.php'
          : 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php';

        const form = new URLSearchParams({
          store_id: storeId,
          store_passwd: storePass,
          total_amount: String(amount),
          currency: 'BDT',
          tran_id: orderNumber,
          success_url: `${appUrl}/api/v1/payments/webhook?provider=sslcommerz&status=success`,
          fail_url: `${appUrl}/api/v1/payments/webhook?provider=sslcommerz&status=fail`,
          cancel_url: `${appUrl}/api/v1/payments/webhook?provider=sslcommerz&status=cancel`,
          ipn_url: `${appUrl}/api/v1/payments/webhook?provider=sslcommerz&status=ipn`,
          product_name: plan.name,
          product_category: 'Digital Library Subscription',
          product_profile: 'non-physical-goods',
          cus_name: user.name,
          cus_email: user.email,
          cus_phone: user.phone || '01700000000',
          cus_add1: 'Dhaka',
          cus_city: 'Dhaka',
          cus_country: 'Bangladesh',
          shipping_method: 'NO',
        });

        const gwRes = await fetch(gatewayEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: form.toString(),
        });
        const gwJson = await gwRes.json();

        if (gwJson?.GatewayPageURL) {
          return NextResponse.json({
            mode: 'redirect',
            gatewayUrl: gwJson.GatewayPageURL,
            orderNumber,
          });
        }
      }

      // Gateway sandbox simulation notice when merchant credentials aren't configured yet
      return NextResponse.json({
        mode: 'gateway_sandbox_ready',
        orderNumber,
        paymentId: payment.id,
        webhookUrl: `${appUrl}/api/v1/payments/webhook`,
        message:
          'SSLCommerz / bKash PGW merchant keys are not configured in environment yet. Add SSLCOMMERZ_STORE_ID & SSLCOMMERZ_STORE_PASSWD in Vercel env vars for live redirect, or use Manual bKash/Nagad / Demo Instant Mode right now.',
        messageBn:
          'SSLCommerz / bKash Merchant API কী এখনো এনভায়রনমেন্টে যুক্ত করা হয়নি। লাইভ গেটওয়ে চালু করতে SSLCOMMERZ_STORE_ID ও SSLCOMMERZ_STORE_PASSWD যুক্ত করুন, অথবা এখনই ম্যানুয়াল বিকাশ/নগদ বা ডেমো মোড ব্যবহার করুন।',
      });
    }

    return NextResponse.json({ error: 'Unsupported payment method' }, { status: 400 });
  } catch (err) {
    console.error('Checkout error:', err);
    return NextResponse.json({ error: 'Checkout failed' }, { status: 500 });
  }
}
