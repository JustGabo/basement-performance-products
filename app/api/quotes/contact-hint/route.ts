import { NextResponse } from "next/server";
import { getShopifyCustomer } from "@/lib/shopify/customer-data";

export async function GET() {
  try {
    const customer = await getShopifyCustomer({ orders: 0, addresses: 0 });
    if (!customer) {
      return NextResponse.json({ customer: null });
    }
    const email = customer.emailAddress?.emailAddress?.trim().toLowerCase() ?? "";
    const fullName =
      customer.displayName?.trim() ||
      [customer.firstName, customer.lastName].filter(Boolean).join(" ").trim();
    if (!email || !fullName) {
      return NextResponse.json({ customer: null });
    }
    return NextResponse.json({ customer: { email, fullName } });
  } catch {
    return NextResponse.json({ customer: null });
  }
}