import Link from 'next/link'

const questions = [
    {
        title: 'Can I try Lead Radar before signing up?',
        answer: <>Try the demo with fictional businesses and download a sample CSV. Sign in to run a real search.</>,
    },
    {
        title: 'What do Free and Freelancer include?',
        answer: <>Free includes 10 searches every 30 days. Freelancer includes 50 searches for ₹599 per 30 days. See <Link href="/pricing" className="underline">your plan and remaining searches</Link> after signing in.</>,
    },
    {
        title: 'How do I pay or renew?',
        answer: <>When payments are open, request merchant UPI details from the pricing page. Send your transaction reference and Lead Radar sign-in email after payment. Access starts once we confirm the payment. Renew manually when you need another period.</>,
    },
    {
        title: 'How do I export leads?',
        answer: <>Use the export controls on the search results page to download a CSV or create a Google Sheet. Google asks you to authorize the export to your chosen account.</>,
    },
]

export default function FaqAnswers() {
    return (
        <div className="divide-y divide-slate-100">
            {questions.map(({ title, answer }) => (
                <details key={title} className="py-3">
                    <summary className="cursor-pointer py-1 font-semibold text-slate-900">{title}</summary>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{answer}</p>
                </details>
            ))}
        </div>
    )
}
