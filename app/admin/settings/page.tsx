"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Store, Lock, LogOut } from "lucide-react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabaseClient"
import { useEffect, useState } from "react"
import Link from "next/link"
import { STORE_NAME, SUPPORT_EMAIL } from "@/lib/constants"
import { toast } from "sonner"

export default function AdminSettings() {
  const router = useRouter()
  const [storeName, setStoreName] = useState(STORE_NAME)
  const [supportEmail, setSupportEmail] = useState(SUPPORT_EMAIL)
  const [savingProfile, setSavingProfile] = useState(false)

  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [savingPassword, setSavingPassword] = useState(false)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const meta = data.user?.user_metadata
      if (meta?.store_name) setStoreName(meta.store_name)
      if (meta?.support_email) setSupportEmail(meta.support_email)
    })
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push("/")
  }

  const handleSave = async () => {
    setSavingProfile(true)
    const { error } = await supabase.auth.updateUser({
      data: {
        store_name: storeName.trim() || STORE_NAME,
        support_email: supportEmail.trim() || SUPPORT_EMAIL,
      },
    })
    setSavingProfile(false)

    if (error) {
      toast.error("Could not save settings: " + error.message)
    } else {
      toast.success("Admin store preferences saved")
    }
  }

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters")
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match")
      return
    }

    setSavingPassword(true)
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    setSavingPassword(false)

    if (error) {
      toast.error(error.message)
    } else {
      toast.success("Admin password updated")
      setNewPassword("")
      setConfirmPassword("")
      setShowPasswordForm(false)
    }
  }

  return (
    <div className="text-foreground p-4 md:p-8 lg:p-10 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Settings</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage store preferences and admin account security.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/" target="_blank">
            View Live Store
          </Link>
        </Button>
      </div>

      <div className="space-y-8">
        {/* Store Profile Section */}
        <section className="bg-card border border-border rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <Store className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold">Store Profile</h2>
          </div>

          <div className="grid gap-6 max-w-xl">
            <div className="grid gap-2">
              <Label htmlFor="storeName">Store Name</Label>
              <Input
                id="storeName"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="supportEmail">Support Email</Label>
              <Input
                id="supportEmail"
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
              />
            </div>
            <Button
              onClick={handleSave}
              disabled={savingProfile}
              className="w-fit"
            >
              {savingProfile ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </section>

        {/* Security / Account Section */}
        <section className="bg-card border border-border rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-blue-500/10 rounded-lg text-blue-500">
              <Lock className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold">Security</h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-muted/40 rounded-xl border border-border">
              <div>
                <p className="font-bold">Admin Password</p>
                <p className="text-xs text-muted-foreground">
                  Update your Supabase admin account password
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => setShowPasswordForm((v) => !v)}
              >
                {showPasswordForm ? "Cancel" : "Change"}
              </Button>
            </div>

            {showPasswordForm && (
              <form
                onSubmit={handlePasswordChange}
                className="p-4 rounded-xl border border-border bg-muted/20 space-y-3 max-w-md"
              >
                <Input
                  type="password"
                  placeholder="New password (min 6 chars)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <Input
                  type="password"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <Button type="submit" disabled={savingPassword}>
                  {savingPassword ? "Updating..." : "Update Password"}
                </Button>
              </form>
            )}

            <Separator className="my-4" />

            <Button
              onClick={handleLogout}
              variant="destructive"
              className="w-full sm:w-auto flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </Button>
          </div>
        </section>
      </div>
    </div>
  )
}
