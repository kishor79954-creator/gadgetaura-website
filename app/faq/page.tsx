import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { COD_ADVANCE, DELIVERY_WINDOW_DAYS, SUPPORT_EMAIL } from "@/lib/constants"

export default function FAQPage() {
  return (
    <div className="min-h-screen pt-8 pb-24 px-4 md:px-6 text-foreground bg-background">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-4xl font-serif font-bold text-primary mb-4 text-center">
          Frequently Asked Questions
        </h1>
        <p className="text-muted-foreground text-center mb-12">
          Answers to common questions about our products, shipping, payments, and returns.
        </p>

        <Accordion type="single" collapsible className="w-full">
          <AccordionItem value="item-1">
            <AccordionTrigger>How long does shipping take?</AccordionTrigger>
            <AccordionContent>
              All orders are dispatched within 1–2 business days from Hyderabad. Standard Pan-India delivery takes {DELIVERY_WINDOW_DAYS} and is free on all orders.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-2">
            <AccordionTrigger>What payment methods do you accept?</AccordionTrigger>
            <AccordionContent>
              We accept UPI, Credit &amp; Debit Cards, Netbanking, and Wallets securely through Razorpay. We also offer Cash on Delivery (COD) across India with a ₹{COD_ADVANCE} advance payment at checkout.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-3">
            <AccordionTrigger>Do you offer a warranty?</AccordionTrigger>
            <AccordionContent>
              Yes, our electronics and curated watches come with a standard 1-year warranty covering manufacturing defects.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-4">
            <AccordionTrigger>Can I cancel or modify my order after placing it?</AccordionTrigger>
            <AccordionContent>
              You can cancel your order directly from your Order Details page before it is shipped, or contact our support team at {SUPPORT_EMAIL} within 2 hours of placing the order.
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="item-5">
            <AccordionTrigger>How do I return or replace an item?</AccordionTrigger>
            <AccordionContent>
              You can request a return or replacement within 7 days of delivery directly from your Order Details page or by emailing {SUPPORT_EMAIL} with your Order ID.
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </div>
  )
}
