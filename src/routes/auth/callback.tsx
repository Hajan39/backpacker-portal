import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { supabase } from '@/settings/supabase'

export const Route = createFileRoute('/auth/callback')({
    component: AuthCallback,
})

function AuthCallback() {
    const navigate = useNavigate()

    useEffect(() => {
        // Handle the OAuth callback
        const handleCallback = async () => {
            try {
                // Get the session from the URL hash
                const { data, error } = await supabase.auth.getSession()

                if (error) {
                    console.error('Error getting session:', error)
                    // Redirect to home even on error
                    navigate({ to: '/' })
                    return
                }

                if (data.session) {
                    console.log('Successfully authenticated:', data.session.user.email)
                    // Redirect to home on success
                    navigate({ to: '/' })
                } else {
                    console.warn('No session found after OAuth callback')
                    navigate({ to: '/' })
                }
            } catch (error) {
                console.error('Error handling OAuth callback:', error)
                navigate({ to: '/' })
            }
        }

        handleCallback()
    }, [navigate])

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50">
            <div className="text-center">
                <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
                <p className="text-gray-600">Dokončuji přihlášení...</p>
            </div>
        </div>
    )
}

