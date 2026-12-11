import FaqAnswers from '../components/FaqAnswers'
import { InformationPage, InformationSection } from '../components/InformationPage'

export default function Help() {
    const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim()

    return (
        <InformationPage title="Help and FAQ">
            <FaqAnswers />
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
