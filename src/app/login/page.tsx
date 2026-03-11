import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { LoginForm } from "@/modules/auth/components/login-form";
import { listPublicOrganizationCards } from "@/modules/auth/server/auth-store";
import { getSession } from "@/modules/auth/server/session";
import { resolveOrganizationCardByTenantOrHost } from "@/modules/platform/lib/branding-governance";

interface LoginPageProps {
  searchParams?: Promise<{
    tenant?: string | string[];
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const session = await getSession();

  if (session) {
    redirect("/workspace");
  }

  const params = searchParams ? await searchParams : undefined;
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  const requestedTenant =
    typeof params?.tenant === "string"
      ? params.tenant
      : Array.isArray(params?.tenant)
        ? params?.tenant[0]
        : undefined;
  const publicOrganizations = await listPublicOrganizationCards();
  const organization = resolveOrganizationCardByTenantOrHost(publicOrganizations, {
    tenant: requestedTenant,
    host,
  });

  return (
    <main className="project-shell min-h-screen px-5 py-6 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <LoginForm organization={organization} publicOrganizations={publicOrganizations} />
      </div>
    </main>
  );
}
