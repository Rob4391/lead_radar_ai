import { Controller, Get, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { ApiKeyGuard } from '../api-key.guard';
import { UserThrottlerGuard } from '../user-throttler.guard';
import { BILLING_PERIOD_DAYS, PLAN_CONFIG } from './plans';
import { SubscriptionService } from './subscription.service';

type AuthedRequest = Request & { auth?: { userId: string } };

function requireUser(req: AuthedRequest, action: string): string {
    const userId = req.auth?.userId;
    if (!userId) {
        throw new UnauthorizedException(`${action} requires a signed-in user`);
    }
    return userId;
}

@Controller('billing')
export class BillingController {
    constructor(private readonly subscriptionService: SubscriptionService) {}

    @Get('plans')
    listPlans() {
        return (['FREE', 'FREELANCER'] as const).map(plan => {
            const cfg = PLAN_CONFIG[plan];
            return {
                plan,
                label: cfg.label,
                priceInPaise: cfg.priceInPaise,
                priceInRupees: cfg.priceInPaise / 100,
                searchLimit: cfg.searchLimit,
                periodDays: BILLING_PERIOD_DAYS,
                purchasable: plan !== 'FREE',
            };
        });
    }

    @UseGuards(ApiKeyGuard, UserThrottlerGuard)
    @Get('status')
    async getStatus(@Req() req: AuthedRequest) {
        return this.subscriptionService.getStatus(requireUser(req, 'Billing status'));
    }
}
