import { COD_ADVANCE, DELIVERY_WINDOW_DAYS, SUPPORT_EMAIL } from "@/lib/constants"

export default function ShippingPolicy() {
  return (
    <div className="min-h-screen pt-8 pb-24 px-4 md:px-6 text-foreground bg-background">
      <div className="max-w-3xl mx-auto prose dark:prose-invert">
        <h1 className="text-4xl font-serif font-bold text-primary mb-8">
          Shipping Policy
        </h1>

        <h2>Order Processing Times</h2>
        <p>
          All verified orders are processed and dispatched within 1–2 business days from Hyderabad, Telangana. Orders are not shipped on Sundays or public holidays.
        </p>

        <h2>Shipping Rates &amp; Delivery Estimates</h2>
        <p>
          We provide transparent Pan-India delivery across serviceable pincodes:
        </p>
        <ul>
          <li>
            <strong>Standard Shipping:</strong> Free on all orders. Estimated delivery takes {DELIVERY_WINDOW_DAYS}.
          </li>
          <li>
            <strong>Cash on Delivery (COD):</strong> Available across India with a ₹{COD_ADVANCE} advance payment at checkout; the remaining balance is collected upon delivery.
          </li>
        </ul>

        <h2>Shipment Confirmation &amp; Order Tracking</h2>
        <p>
          You will receive an order confirmation email immediately after checkout. Once dispatched, your tracking link is updated directly in your Order Details page.
        </p>

        <h2>Damages or Delivery Issues</h2>
        <p>
          If your package arrives damaged or tampered with, please record an unboxing video and reach out within 48 hours at{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> so we can assist with a replacement.
        </p>

        <p className="mt-8 text-sm text-muted-foreground">Last updated: November 2026</p>
      </div>
    </div>
  )
}
