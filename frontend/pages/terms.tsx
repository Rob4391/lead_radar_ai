import Link from 'next/link'
import { InformationPage, InformationSection } from '../components/InformationPage'

export default function Terms() {
    return (
        <InformationPage title="Terms of service">
            <p>Draft terms for Lead Radar AI, which operates the Lead Radar service.</p>
            <InformationSection title="Using Lead Radar">
                <p>Lead Radar helps you research local businesses, assess their online presence, and prepare outreach. Use the service and exported business information lawfully. Respect recipient preferences and the rules of any channel you use for outreach.</p>
            </InformationSection>
            <InformationSection title="Review results before using them">
                <p>Business listings, contact details, scores, and audits can change or contain errors. Check details and review generated outreach or proposals before sharing them.</p>
            </InformationSection>
            <InformationSection title="Plans and billing">
                <p>Free includes 10 searches every 30 days. A confirmed one-time UPI payment of ₹599 activates Freelancer with 50 searches for 30 days. Freelancer expires at the end of the period and renews manually.</p>
            </InformationSection>
            <InformationSection title="Billing questions">
                <p>Use <Link href="/help" className="underline">Help and FAQ</Link> for payment, activation, or refund inquiries.</p>
            </InformationSection>
        </InformationPage>
    )
}
