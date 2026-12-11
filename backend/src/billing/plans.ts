export type Plan = 'FREE' | 'STARTER' | 'GROWTH' | 'AGENCY' | 'FREELANCER';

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

export const BILLING_PERIOD_DAYS = 30;
