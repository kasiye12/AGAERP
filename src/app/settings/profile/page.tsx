import { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getMyProfile } from "./actions";
import { ProfileClientView } from "./ProfileClientView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Profile & Personal Account • AGA ERP",
  description: "User profile management, authentication security, role permissions, and personal preferences.",
};

export default async function UserProfilePage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/settings/profile");
  }

  const profile = await getMyProfile();

  if (!profile) {
    redirect("/login?callbackUrl=/settings/profile");
  }

  return <ProfileClientView initialProfile={profile} />;
}
