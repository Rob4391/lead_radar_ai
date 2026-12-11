import { PLAN_CONFIG } from './plans';
import { SubscriptionService } from './subscription.service';

async function main() {
    const [userId, reference] = process.argv.slice(2);
    if (process.argv.length !== 4 || !/^user_[a-zA-Z0-9]+$/.test(userId ?? '') || !/^\d{12}$/.test(reference ?? '')) {
        throw new Error('Usage: npm run billing:activate-upi -- <clerk-user-id> <12-digit-upi-reference>');
    }

    const subscriptions = new SubscriptionService();
    try {
        const result = await subscriptions.activateFromPayment({
            orderId: `upi:${reference}`,
            paymentId: reference,
            userId,
            plan: 'FREELANCER',
            amount: PLAN_CONFIG.FREELANCER.priceInPaise,
        });
        if (result.alreadyProcessed) {
            throw new Error('This UPI reference has already been recorded.');
        }
        console.log(`Freelancer activated for ${userId}.`);
    } finally {
        await subscriptions.onModuleDestroy();
    }
}

main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});
