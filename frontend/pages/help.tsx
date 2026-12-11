import Link from 'next/link'
import { InformationPage, InformationSection } from '../components/InformationPage'

export default function Help() {
    const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim()

    return (
        <InformationPage title="Help and FAQ">
            <InformationSection title="Can I try Lead Radar before signing up?">
                <p>The home page has a demo with fictional businesses. Select sample leads and download a CSV to see how exports work. Sign in to run a real search.</p>
            </InformationSection>
            <InformationSection title="What do Free and Freelancer include?">
                <p>Free includes 10 searches every 30 days. Freelancer includes 50 searches for ₹599 per 30 days. See <Link href="/pricing" className="underline">pricing</Link> for your plan and remaining searches.</p>
            </InformationSection>
            <InformationSection title="How do I pay or renew?">
                <p>Request merchant UPI details on the pricing page when payments are available. After paying, send the transaction reference and your Lead Radar sign-in email so we can match and confirm the payment. Access starts after confirmation. Renew manually when you need another period.</p>
            </InformationSection>
            <InformationSection title="How do I export leads?">
                <p>Use the export controls on the search results page to download a CSV or create a Google Sheet. Google asks you to authorize the export to your chosen account.</p>
            </InformationSection>
            <InformationSection title="Contact support">
                {supportEmail ? (
                    <p>Email <a href={`mailto:${supportEmail}`} className="underline">{supportEmail}</a> for account, payment, or privacy requests.</p>
                ) : (
                    <p>Email support is currently unavailable.</p>
                )}
            </InformationSection>
        </InformationPage>
    )
}
