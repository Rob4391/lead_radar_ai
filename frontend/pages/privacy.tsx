import Link from 'next/link'
import { InformationPage, InformationSection } from '../components/InformationPage'

export default function Privacy() {
    return (
        <InformationPage title="Privacy notice">
            <p>This draft describes how Lead Radar AI handles information in the Lead Radar service.</p>
            <InformationSection title="Accounts and activity">
                <p>Clerk handles sign-in. Lead Radar uses your account identifier to manage your plan, search allowance, saved lists, lead notes, and generated outreach and proposals. Your browser stores recent homepage searches and display preferences locally.</p>
            </InformationSection>
            <InformationSection title="Search, audits, and AI">
                <p>Lead Radar sends business searches to Google Places and checks public business websites for audit information. When you request AI outreach or a proposal, relevant lead details and request inputs go to the configured AI provider to generate the result.</p>
            </InformationSection>
            <InformationSection title="Google Sheets exports">
                <p>If you choose to export to Google Sheets, Lead Radar asks Google for permission to create and fill a spreadsheet in your selected account. The browser uses the access token for the export. Lead Radar uses information received through Google Workspace APIs in accordance with Google's Limited Use requirements.</p>
                <p className="mt-2"><a href="https://developers.google.com/workspace/workspace-api-user-data-developer-policy" className="underline">Google Workspace user data policy</a></p>
            </InformationSection>
            <InformationSection title="Payments and privacy requests">
                <p>For manual UPI payments, Lead Radar records the payment reference, amount, plan, and associated account to confirm payment and activate access. See <Link href="/help" className="underline">Help and FAQ</Link> for contact details and requests about your data.</p>
            </InformationSection>
        </InformationPage>
    )
}
