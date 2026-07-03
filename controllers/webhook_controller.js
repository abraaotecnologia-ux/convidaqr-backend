const { db } = require('../config/firebase');

exports.asaasWebhook = async (req, res) => {
  try {
    const body = req.body;

    const tokenRecebido = req.headers['asaas-acess-token'] || req.headers['access-token'];

    const tokenEsperado = process.env.ASAAS_WEBHOOK_TOKEN;

  if (tokenEsperado && tokenRecebido !== tokenEsperado) {
       console.log('Webhook recusado: token inválido');

       return res.status(403).json({
         error: 'Token inválido',
       });
     }


    console.log('Webhook Asaas recebido:');
    console.log(JSON.stringify(body, null, 2));


    const event = body.event;
    const payment = body.payment;

    if (!payment || !payment.id) {
      return res.status(400).json({
        error: 'Pagamento não encontrado no webhook',
      });
    }

    const asaasPaymentId = payment.id;

    const paymentRef = db.collection('payments').doc(asaasPaymentId);
    const paymentDoc = await paymentRef.get();

    if (!paymentDoc.exists) {
      console.log('Pagamento não encontrado no Firestore:', asaasPaymentId);

      return res.status(200).json({
        success: true,
        message: 'Pagamento não existe no Firestore',
      });
    }

    const paymentData = paymentDoc.data();

    const paidEvents = [
      'PAYMENT_RECEIVED',
      'PAYMENT_CONFIRMED',
      'PAYMENT_RECEIVED_IN_CASH',
    ];

    if (!paidEvents.includes(event)) {
      await paymentRef.update({
        asaasStatus: payment.status,
        lastWebhookEvent: event,
        updatedAt: new Date(),
      });

      return res.status(200).json({
        success: true,
        message: 'Evento recebido, mas pagamento ainda não confirmado',
      });
    }

    await paymentRef.update({
      status: 'paid',
      asaasStatus: payment.status,
      lastWebhookEvent: event,
      paidAt: new Date(),
      updatedAt: new Date(),
    });

    await db.collection('users').doc(paymentData.userId).update({
      planId: paymentData.planId,
      planStatus: 'active',
      planStartedAt: new Date(),
      planExpiresAt: null,
      lastPaymentId: asaasPaymentId,
    });

    console.log('Plano liberado para usuário:', paymentData.userId);

    return res.status(200).json({
      success: true,
      message: 'Pagamento confirmado e plano liberado',
    });
  } catch (e) {
    console.error('Erro no webhook Asaas:', e);

    return res.status(500).json({
      error: e.message,
    });
  }
};