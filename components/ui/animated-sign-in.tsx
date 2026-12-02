"use client"

import React, { useState, useEffect, useRef } from "react"
import { Eye, EyeOff, Sun, Moon, ArrowLeft, CheckCircle2 } from "lucide-react"
import { useTheme } from "next-themes"
import { useInView } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { supabase } from "@/lib/supabaseClient"
import { isSafeRedirectPath } from "@/lib/constants"
import { toast } from "sonner"

type AuthMode = "signin" | "signup" | "forgot"

const AnimatedSignIn: React.FC = () => {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isEmailFocused, setIsEmailFocused] = useState(false)
  const [isPasswordFocused, setIsPasswordFocused] = useState(false)
  const [isConfirmFocused, setIsConfirmFocused] = useState(false)
  const [isEmailValid, setIsEmailValid] = useState(true)
  const [mounted, setMounted] = useState(false)

  const [mode, setMode] = useState<AuthMode>("signin")
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)

  const { resolvedTheme, setTheme } = useTheme()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  const getRedirectDestination = () => {
    if (typeof window === "undefined") return "/"
    const params = new URLSearchParams(window.location.search)
    const rawTarget = params.get("redirect") || params.get("redirectedFrom")
    return isSafeRedirectPath(rawTarget, "/")
  }

  const validateEmail = (value: string) => {
    const re =
      /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
    return re.test(String(value).toLowerCase())
  }

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setEmail(val)
    setIsEmailValid(val ? validateEmail(val) : true)
    setError(null)
    setInfoMessage(null)
  }

  // Google OAuth
  const handleGoogleSignIn = async () => {
    setGoogleLoading(true)
    setError(null)
    try {
      const target = getRedirectDestination()
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(target)}`,
        },
      })
      if (error) throw error
    } catch (err: any) {
      setError(err.message || "Google sign-in failed")
      setGoogleLoading(false)
    }
  }

  // Email/Password & Forgot Password Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setInfoMessage(null)

    if (!email || !validateEmail(email)) {
      setIsEmailValid(false)
      setError("Please enter a valid email address")
      return
    }

    if (mode === "forgot") {
      setLoading(true)
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/profile?changePassword=1")}`,
        })
        if (error) throw error
        const msg = "Password reset link sent! Please check your inbox."
        setInfoMessage(msg)
        toast.success(msg)
      } catch (err: any) {
        setError(err.message || "Failed to send reset link")
      } finally {
        setLoading(false)
      }
      return
    }

    if (mode === "signup" && password !== confirmPassword) {
      setError("Passwords do not match")
      return
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters")
      return
    }

    setLoading(true)
    try {
      const target = getRedirectDestination()
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(target)}`,
          },
        })
        if (error) throw error
        const msg = "Account created! Check your email for the confirmation link."
        setInfoMessage(msg)
        toast.success(msg)
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (error) throw error
        toast.success("Signed in successfully")
        window.location.href = target
      }
    } catch (err: any) {
      setError(err.message || "An authentication error occurred")
    } finally {
      setLoading(false)
    }
  }

  // Particle Animation
  const isInView = useInView(canvasRef, { margin: "200px" })

  useEffect(() => {
    if (!mounted) return
    if (window.innerWidth <= 768 || window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      return
    }
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const setCanvasSize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    setCanvasSize()
    window.addEventListener("resize", setCanvasSize)

    class Particle {
      x: number
      y: number
      size: number
      speedX: number
      speedY: number
      color: string
      constructor() {
        this.x = Math.random() * (canvas?.width || window.innerWidth)
        this.y = Math.random() * (canvas?.height || window.innerHeight)
        this.size = Math.random() * 3 + 1
        this.speedX = (Math.random() - 0.5) * 0.5
        this.speedY = (Math.random() - 0.5) * 0.5
        const isDark = resolvedTheme === "dark"
        this.color = isDark
          ? `rgba(255,255,255,${Math.random() * 0.2})`
          : `rgba(0,0,0,${Math.random() * 0.1})`
      }
      update() {
        this.x += this.speedX
        this.y += this.speedY
        if (this.x > (canvas?.width || 0)) this.x = 0
        if (this.x < 0) this.x = canvas?.width || 0
        if (this.y > (canvas?.height || 0)) this.y = 0
        if (this.y < 0) this.y = canvas?.height || 0
      }
      draw() {
        if (!ctx) return
        ctx.fillStyle = this.color
        ctx.beginPath()
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const particleCount = Math.min(100, Math.floor((canvas.width * canvas.height) / 15000))
    const particles: Particle[] = Array.from({ length: particleCount }, () => new Particle())
    let animationFrameId: number
    const animate = () => {
      if (!ctx) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      for (const p of particles) {
        p.update()
        p.draw()
      }
      if (isInView) {
        animationFrameId = requestAnimationFrame(animate)
      }
    }

    if (isInView) {
      animate()
    }

    return () => {
      window.removeEventListener("resize", setCanvasSize)
      cancelAnimationFrame(animationFrameId)
    }
  }, [mounted, resolvedTheme, isInView])

  if (!mounted) return null
  const isDark = resolvedTheme === "dark"
  const autofillFix =
    "[&:-webkit-autofill]:bg-background [&:-webkit-autofill]:shadow-[0_0_0_30px_hsl(var(--background))_inset]"

  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center relative overflow-hidden bg-background text-foreground transition-colors duration-300 px-4 py-12">
      <canvas ref={canvasRef} className="absolute inset-0 z-0 pointer-events-none" />

      {/* Theme Toggle */}
      <button
        type="button"
        aria-label="Toggle theme"
        className="absolute top-4 right-6 z-20 p-2 rounded-full cursor-pointer hover:bg-muted transition-colors"
        onClick={() => setTheme(isDark ? "light" : "dark")}
      >
        {isDark ? <Sun className="w-6 h-6 text-yellow-500" /> : <Moon className="w-6 h-6 text-slate-700" />}
      </button>

      <div className="relative z-10 w-full max-w-md bg-card md:bg-card/85 md:backdrop-blur-xl border border-border/60 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-300">
        <div className="p-8 md:p-10">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2 tracking-tight">
              {mode === "signup"
                ? "Create Account"
                : mode === "forgot"
                ? "Reset Password"
                : "Welcome Back"}
            </h1>
            <p className="text-muted-foreground text-sm">
              {mode === "signup"
                ? "Sign up to track orders and save addresses"
                : mode === "forgot"
                ? "Enter your email to receive a password reset link"
                : "Sign in to your GadgetAura account"}
            </p>
          </div>

          {mode !== "forgot" && (
            <>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleLoading}
                className="w-full h-11 flex items-center justify-center gap-3 border border-border rounded-lg bg-background hover:bg-muted transition-all duration-200 hover:scale-[1.01] disabled:opacity-60 mb-6 font-medium text-sm"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 flex-shrink-0">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
                {googleLoading
                  ? "Redirecting..."
                  : `${mode === "signup" ? "Sign up" : "Sign in"} with Google`}
              </button>

              <div className="relative mb-6">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">or continue with email</span>
                </div>
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div className="relative">
              <Label
                htmlFor="email"
                className={cn(
                  "absolute left-3 transition-all duration-200 pointer-events-none z-10",
                  isEmailFocused || email
                    ? "-top-2.5 text-xs bg-card px-1 text-primary"
                    : "top-3 text-muted-foreground"
                )}
              >
                Email Address
              </Label>
              <Input
                type="email"
                id="email"
                value={email}
                onChange={handleEmailChange}
                onFocus={() => setIsEmailFocused(true)}
                onBlur={() => setIsEmailFocused(false)}
                className={cn(
                  "h-12 bg-background/50 border-input transition-all duration-300 focus:border-primary",
                  !isEmailValid && email && "border-destructive focus-visible:ring-destructive",
                  autofillFix
                )}
                required
              />
              {!isEmailValid && email && (
                <span className="text-xs text-destructive mt-1 block px-1">
                  Please enter a valid email
                </span>
              )}
            </div>

            {/* Password */}
            {mode !== "forgot" && (
              <div className="relative">
                <Label
                  htmlFor="password"
                  className={cn(
                    "absolute left-3 transition-all duration-200 pointer-events-none z-10",
                    isPasswordFocused || password
                      ? "-top-2.5 text-xs bg-card px-1 text-primary"
                      : "top-3 text-muted-foreground"
                  )}
                >
                  Password
                </Label>
                <Input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setIsPasswordFocused(true)}
                  onBlur={() => setIsPasswordFocused(false)}
                  className={cn(
                    "h-12 bg-background/50 border-input pr-10 focus:border-primary transition-all duration-300",
                    autofillFix
                  )}
                  required
                />
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-3.5 text-muted-foreground hover:text-foreground transition-colors"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            )}

            {/* Confirm Password — only on Sign Up */}
            {mode === "signup" && (
              <div className="relative animate-in slide-in-from-top-2 duration-300">
                <Label
                  htmlFor="confirm-password"
                  className={cn(
                    "absolute left-3 transition-all duration-200 pointer-events-none z-10",
                    isConfirmFocused || confirmPassword
                      ? "-top-2.5 text-xs bg-card px-1 text-primary"
                      : "top-3 text-muted-foreground"
                  )}
                >
                  Confirm Password
                </Label>
                <Input
                  type={showConfirmPassword ? "text" : "password"}
                  id="confirm-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onFocus={() => setIsConfirmFocused(true)}
                  onBlur={() => setIsConfirmFocused(false)}
                  className={cn(
                    "h-12 bg-background/50 border-input pr-10 focus:border-primary transition-all duration-300",
                    confirmPassword && password !== confirmPassword && "border-destructive",
                    autofillFix
                  )}
                  required
                />
                <button
                  type="button"
                  aria-label="Toggle confirm password visibility"
                  className="absolute right-3 top-3.5 text-muted-foreground hover:text-foreground transition-colors"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
                {confirmPassword && password !== confirmPassword && (
                  <span className="text-xs text-destructive mt-1 block px-1">
                    Passwords do not match
                  </span>
                )}
              </div>
            )}

            {error && (
              <div className="text-sm text-destructive text-center bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
                {error}
              </div>
            )}

            {infoMessage && (
              <div className="text-sm text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{infoMessage}</span>
              </div>
            )}

            {mode === "signin" && (
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setMode("forgot")
                    setError(null)
                    setInfoMessage(null)
                  }}
                  className="text-sm font-medium text-primary hover:underline hover:text-primary/80 transition-colors cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
            )}

            <Button
              type="submit"
              className={cn(
                "w-full h-11 text-base font-medium shadow-lg hover:shadow-primary/25 transition-all duration-300",
                loading && "opacity-70 cursor-not-allowed"
              )}
              disabled={loading}
            >
              {loading
                ? "Processing..."
                : mode === "signup"
                ? "Create Account"
                : mode === "forgot"
                ? "Send Reset Link"
                : "Sign In"}
            </Button>
          </form>

          <div className="mt-8 text-center text-sm text-muted-foreground">
            {mode === "forgot" ? (
              <button
                type="button"
                onClick={() => {
                  setMode("signin")
                  setError(null)
                  setInfoMessage(null)
                }}
                className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline underline-offset-4 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Back to Sign In
              </button>
            ) : (
              <>
                {mode === "signup" ? "Already have an account? " : "Don't have an account? "}
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === "signup" ? "signin" : "signup")
                    setError(null)
                    setInfoMessage(null)
                    setConfirmPassword("")
                  }}
                  className="font-medium text-primary hover:underline underline-offset-4 bg-transparent border-0 p-0 cursor-pointer align-baseline"
                >
                  {mode === "signup" ? "Sign In" : "Sign Up"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default AnimatedSignIn
