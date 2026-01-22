import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

export async function updateSession(request: NextRequest) {
    // Debug Logging
    console.log(`[Middleware Debug] Processing path: ${request.nextUrl.pathname}`)

    let response = NextResponse.next({
        request: {
            headers: request.headers,
        },
    })

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll()
                },
                setAll(cookiesToSet) {
                    console.log(`[Middleware Debug] Setting cookies:`, cookiesToSet.map(c => c.name))
                    cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value))
                    response = NextResponse.next({
                        request,
                    })
                    cookiesToSet.forEach(({ name, value, options }) =>
                        response.cookies.set(name, value, options)
                    )
                },
            },
        }
    )

    const {
        data: { user },
        error
    } = await supabase.auth.getUser()

    console.log(`[Middleware Debug] Auth status - User: ${user?.id || 'None'}, Error: ${error?.message || 'None'}`)

    // Protect dashboard routes
    if (request.nextUrl.pathname.startsWith("/dashboard") && !user) {
        console.log(`[Middleware Debug] Unauthenticated access to dashboard. Redirecting to /login...`)
        const url = request.nextUrl.clone()
        url.pathname = "/login"
        const redirectResponse = NextResponse.redirect(url)

        // Copy cookies to persist any cleared session states
        const setCookies = response.headers.getSetCookie()
        if (setCookies.length > 0) {
            setCookies.forEach(cookie => {
                redirectResponse.headers.append('Set-Cookie', cookie)
            })
        }

        return redirectResponse
    }

    // Redirect authenticated users away from auth pages
    if ((request.nextUrl.pathname === "/login" || request.nextUrl.pathname === "/signup") && user) {
        console.log(`[Middleware Debug] Authenticated user on auth page. Redirect DISABLED for debugging.`)

        // LOOP BREAKING: Temporarily disabled redirect to inspecting browser state
        /*
        const url = request.nextUrl.clone()
        url.pathname = "/dashboard"
        const redirectResponse = NextResponse.redirect(url)
        
        const setCookies = response.headers.getSetCookie()
        if (setCookies.length > 0) {
          setCookies.forEach(cookie => {
            redirectResponse.headers.append('Set-Cookie', cookie)
          })
        }
        return redirectResponse
        */
    }

    return response
}
