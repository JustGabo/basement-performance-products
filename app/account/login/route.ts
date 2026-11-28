import { NextRequest, NextResponse } from "next/server";
import { createCustomerAuthorizationUrl, getCustomerSession, safeCustomerReturnPath } from "@/lib/shopify/customer-account";

export async function GET(request: NextRequest) {
  const next = safeCustomerReturnPath(request.nextUrl.searchParams.get("next"));
  if (await getCustomerSession()) return NextResponse.redirect(new URL(next, request.url));

  try {
    const url = await createCustomerAuthorizationUrl(next, request.nextUrl.searchParams.get("locale") ?? undefined);
    return NextResponse.redirect(url);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Customer sign-in is not available.";
    return NextResponse.redirect(new URL(`/sign-in?error=${encodeURIComponent(message)}`, request.url));
  }
}
