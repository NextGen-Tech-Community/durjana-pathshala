import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { PaymentStatus, SubscriptionStatus } from '@prisma/client';

export async function POST(req: Request) {
  try {
    const url = new URL(req.url);
    const provider = url.searchParams.get('provider') || 'sslcommerz';
    const statusParam = url.searchParams.get('status') || '';

    let tranId = '';
    let valId = '';

    const contentType = req.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const body = await req.json();
      tranId = String(body.tran_id || body.orderNumber || '');
      valId = String(body.val_id || body.transactionId || '');
    } else {
      const form = await req.formData();
      tranId = String(form.get('tran_id') || '');
      valId = String(form.get('val_id') || '');
    }

    if (!tranId) {
      return NextResponse.json({ error: 'Missing transaction reference' }, { status: 400 });
    }

    const payment = await prisma.payment.findUnique({
      where: { orderNumber: tranId },
      include: { subscription: { include: { plan: true } } },
    });

    if (!payment) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || url.origin;

    if (statusParam === 'fail' || statusParam === 'cancel') {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.FAILED },
      });
      return NextResponse.redirect(`${appUrl}/pricing?payment=failed`);
    }

    // Server-to-server SSLCommerz Validation API verification when live/sandbox store keys exist
    const storeId = process.env.SSLCOMMERZ_STORE_ID;
    const storePass = process.env.SSLCOMMERZ_STORE_PASSWD;

    if (provider === 'sslcommerz' && storeId && storePass && valId) {
      const modeSetting = await prisma.siteSetting.findUnique({ where: { key: 'sslcommerz_mode' } });
      const isLive = modeSetting?.value === 'live';
      const valEndpoint = isLive
        ? 'https://securepay.sslcommerz.com/validator/api/validationserverAPI.php'
        : 'https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php';

      const verifyRes = await fetch(
        `${valEndpoint}?val_id=${encodeURIComponent(valId)}&store_id=${encodeURIComponent(storeId)}&store_passwd=${encodeURIComponent(storePass)}&format=json`
      );
      const verifyData = await verifyRes.json();

      if (verifyData?.status === 'VALID' || verifyData?.status === 'VALIDATED') {
        const now = new Date();
        await prisma.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.COMPLETED,
            transactionId: verifyData.bank_tran_id || valId,
            gatewayRef: valId,
            verifiedAt: now,
          },
        });
        if (payment.subscriptionId) {
          await prisma.subscription.update({
            where: { id: payment.subscriptionId },
            data: { status: SubscriptionStatus.ACTIVE },
          });
        }
        return NextResponse.redirect(`${appUrl}/dashboard?payment=success`);
      }
      return NextResponse.redirect(`${appUrl}/pricing?payment=unverified`);
    }

    return NextResponse.json({ ok: true, message: 'Webhook endpoint ready for configured gateway credentials' });
  } catch (err) {
    console.error('Webhook error:', err);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
