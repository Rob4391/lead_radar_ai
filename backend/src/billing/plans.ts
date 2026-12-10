export const CHECKOUT_PLANS = ['FREELANCER'] as const;
export type CheckoutPlan = typeof CHECKOUT_PLANS[number];
export type Plan = 'FREE' | 'STARTER' | 'GROWTH' | 'AGENCY' | CheckoutPlan;
export type PaidPlan = Exclude<Plan, 'FREE'>;

export interface PlanConfig {
    label: string;
    priceInPaise: number;
    /** null = unlimited */
    searchLimit: number | null;
}

export const PLAN_CONFIG: Record<Plan, PlanConfig> = {
    FREE: { label: 'Free', priceInPaise: 0, searchLimit: 10 },
    FREELANCER: { label: 'Freelancer', priceInPaise: 59900, searchLimit: 50 },
    STARTER: { label: 'Starter', priceInPaise: 99900, searchLimit: 50 },
    GROWTH: { label: 'Growth', priceInPaise: 299900, searchLimit: 250 },
    AGENCY: { label: 'Agency', priceInPaise: 999900, searchLimit: null },
};

export function isPlan(value: unknown): value is Plan {
    return value === 'FREE' || isPaidPlan(value);
}

export function isPaidPlan(value: unknown): value is PaidPlan {
    return value === 'FREELANCER' || value === 'STARTER' || value === 'GROWTH' || value === 'AGENCY';
}

export const BILLING_PERIOD_DAYS = 30;
