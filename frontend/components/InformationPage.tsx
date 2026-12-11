import type { ReactNode } from 'react'
import Head from 'next/head'
import Link from 'next/link'

export function InformationPage({ title, children }: { title: string; children: ReactNode }) {
    return (
        <main className="min-h-screen bg-canvas px-6 py-10">
            <Head><title>{title} | Lead Radar</title></Head>
            <div className="mx-auto max-w-3xl">
                <Link href="/" className="text-sm font-semibold text-brand-700 hover:underline">Lead Radar home</Link>
                <h1 className="mb-6 mt-4 text-3xl font-extrabold text-slate-900">{title}</h1>
                <div className="card space-y-6 text-sm leading-6 text-slate-600">
                    {children}
                </div>
            </div>
        </main>
    )
}

export function InformationSection({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section>
            <h2 className="mb-1 text-lg font-semibold text-slate-900">{title}</h2>
            {children}
        </section>
    )
}
