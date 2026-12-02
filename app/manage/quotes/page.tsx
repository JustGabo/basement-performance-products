import { assertQuoteStaffWriter } from "@/lib/quotes/staff-access";
import { hasShopifyAdminConfig } from "@/lib/shopify/admin";
import { AdminQuoteInbox } from "@/components/quotes/AdminQuoteInbox";
import type { AdminQuoteListItem } from "@/components/quotes/AdminQuoteListSidebar";
import { adminQuoteListSelect, mapAdminQuoteListRow } from "@/lib/quotes/admin-list";

export default async function ManageQuotesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const admin = await assertQuoteStaffWriter();
  const { data, error } = await admin
    .from("quote_conversations")
    .select(adminQuoteListSelect)
    .order("created_at", { ascending: false })
    .limit(100);

  const quotes = (data ?? []).map((row) => mapAdminQuoteListRow(row as AdminQuoteListItem));

  if (error) {
    return (
      <main className="flex h-dvh items-center justify-center px-6">
        <p className="text-sm text-red-400">Could not load quotes: {error.message}</p>
      </main>
    );
  }

  return (
    <AdminQuoteInbox
      quotes={quotes}
      activeConversation={null}
      messages={[]}
      hasShopifyAdmin={hasShopifyAdminConfig()}
      canDeleteConversation
      feedback={{
        error: typeof query.error === "string" ? query.error : undefined,
        saved: typeof query.saved === "string" ? query.saved : undefined,
      }}
    />
  );
}
