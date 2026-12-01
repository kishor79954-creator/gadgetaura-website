export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen pt-8 pb-24 px-4 md:px-6 text-foreground bg-background">
      <div className="max-w-3xl mx-auto prose dark:prose-invert">
        <h1 className="text-4xl font-serif font-bold text-primary mb-8">
          Privacy Policy
        </h1>

        <p>
          This Privacy Policy describes how your personal information is collected, used, and shared when you visit or make a purchase from GadgetAura.
        </p>

        <h2>Personal Information We Collect</h2>
        <p>
          When you place an order or sign in, we collect your name, email address, phone number, and delivery address to fulfill your order. Basic device and session cookies are used to keep your cart, theme, and authentication working smoothly.
        </p>

        <h2>How We Use Your Information</h2>
        <ul>
          <li>Process payments securely via Razorpay and fulfill orders;</li>
          <li>Send order confirmations, tracking updates, and support replies;</li>
          <li>Screen orders for potential fraud or unauthorized activity.</li>
        </ul>

        <h2>Sharing Your Information</h2>
        <p>
          We use Supabase for database and authentication infrastructure, Razorpay for encrypted payment processing, and logistics partners to deliver your order. We never sell your personal information.
        </p>

        <h2>Data Retention</h2>
        <p>
          We maintain your order information for record keeping and warranty support unless you request deletion via customer support.
        </p>

        <p className="mt-8 text-sm text-muted-foreground">Last updated: November 2026</p>
      </div>
    </div>
  )
}
