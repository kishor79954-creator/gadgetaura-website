import { SUPPORT_EMAIL } from "@/lib/constants"

export default function RefundPolicy() {
  return (
    <div className="min-h-screen pt-8 pb-24 px-4 md:px-6 text-foreground bg-background">
      <div className="max-w-3xl mx-auto prose dark:prose-invert">
        <h1 className="text-4xl font-serif font-bold text-primary mb-8">
          Returns &amp; Refunds Policy
        </h1>

        <p>
          Thank you for shopping at GadgetAura. We want you to be completely satisfied with your purchase. If something isn&apos;t right, we&apos;re here to help.
        </p>

        <h2>Returns</h2>
        <p>
          You have 7 calendar days from the date of delivery to request a return or replacement. Items must be unused, in the same condition received, and in original packaging with proof of purchase.
        </p>

        <h2>Refunds</h2>
        <p>
          Once we receive and inspect the returned item, we will notify you of the approval status. Approved refunds are processed back to your original payment method (or UPI/bank account for COD balances) within 5–7 business days.
        </p>

        <h2>Shipping Returns</h2>
        <p>
          Return pickup or shipping instructions are provided once your request is approved. If an item arrived defective or damaged, return shipping is completely covered by GadgetAura.
        </p>

        <h2>Contact Us</h2>
        <p>
          Questions about returning an item? Email us at{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>

        <p className="mt-8 text-sm text-muted-foreground">Last updated: November 2026</p>
      </div>
    </div>
  )
}
