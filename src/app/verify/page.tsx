import { DocumentVerifyClient } from "./DocumentVerifyClient";

export const dynamic = "force-dynamic";

export default async function DocumentVerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; token?: string }>;
}) {
  const params = await searchParams;
  const initialRef = params?.ref || "";
  const initialToken = params?.token || "";

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8">
      <DocumentVerifyClient initialRef={initialRef} initialToken={initialToken} />
    </div>
  );
}
