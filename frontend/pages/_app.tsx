import '../styles/globals.css'
import type { AppProps } from 'next/app'
import Link from 'next/link'
import { ClerkProvider, SignedIn, SignedOut, SignInButton, SignUpButton, UserButton } from '@clerk/nextjs'
import ThemeToggle from '../components/ThemeToggle'
import { ReactionMotionProvider, ReactionMotionToggle } from '../components/ReactionEmote'

export default function App({ Component, pageProps, router }: AppProps) {
    const hasReactions = ['/', '/search', '/lists'].includes(router.pathname);
    return (
        <ClerkProvider appearance={{
            variables: {
                colorPrimary: 'rgb(var(--action))',
                colorBackground: 'rgb(var(--surface))',
                colorText: 'rgb(var(--slate-900))',
                colorTextSecondary: 'rgb(var(--slate-600))',
                colorInputBackground: 'rgb(var(--surface))',
                colorInputText: 'rgb(var(--slate-900))',
            },
        }}>
            <ReactionMotionProvider page={router.isReady ? router.asPath.split('#')[0] : null}>
                <header className="flex flex-wrap items-center justify-end gap-3 border-b border-slate-100 bg-surface px-4 py-2 sm:gap-4">
                    {hasReactions && <ReactionMotionToggle />}
                    <ThemeToggle />
                    <SignedOut>
                        <SignInButton />
                        <SignUpButton>
                            <button className="btn rounded-full text-sm">
                                Sign Up
                            </button>
                        </SignUpButton>
                    </SignedOut>
                    <SignedIn>
                        <UserButton appearance={{
                            elements: {
                                userButtonPopoverActionButton: '!text-slate-900 hover:!bg-slate-50 focus-visible:!ring-2 focus-visible:!ring-inset focus-visible:!ring-brand-700',
                                userButtonPopoverActionButtonIconBox: '!text-slate-600',
                                userButtonPopoverActionButtonIcon: '!text-slate-600',
                            },
                        }} />
                    </SignedIn>
                </header>
                <Component {...pageProps} />
                <footer className="border-t border-slate-100 bg-surface px-6 py-5 text-sm text-slate-600">
                    <nav aria-label="Help and legal" className="mx-auto flex max-w-5xl flex-wrap justify-center gap-x-6 gap-y-2">
                        <Link href="/help" className="hover:underline">Help and FAQ</Link>
                        <Link href="/terms" className="hover:underline">Terms</Link>
                        <Link href="/privacy" className="hover:underline">Privacy</Link>
                    </nav>
                </footer>
            </ReactionMotionProvider>
        </ClerkProvider>
    )
}
