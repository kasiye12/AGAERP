"use client";

import React, { useState, useTransition, useMemo } from "react";
import Link from "next/link";
import {
  User,
  Shield,
  Key,
  Lock,
  Mail,
  Phone,
  Briefcase,
  Building,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ExternalLink,
  Save,
  RefreshCw,
  Eye,
  EyeOff,
  Sliders,
  Bell,
  Globe,
  HardHat,
  Receipt,
  Package,
  Truck,
  Wrench,
  Layers,
  FileText,
  DollarSign,
  Scale,
  Award,
  ChevronRight,
  ShieldCheck,
  Check,
  Sparkles,
  Laptop,
  IdCard,
} from "lucide-react";
import { UserProfileData, updateMyProfile, changeMyPassword, updateMyPreferences } from "./actions";
import { formatDeterministicDate, formatDeterministicDateTime, formatEthiopianDate } from "@/lib/dateUtils";

interface ProfileClientViewProps {
  initialProfile: UserProfileData;
}

export const ProfileClientView: React.FC<ProfileClientViewProps> = ({ initialProfile }) => {
  const [profile, setProfile] = useState<UserProfileData>(initialProfile);
  const [activeTab, setActiveTab] = useState<"overview" | "personal" | "security" | "rbac" | "projects" | "employee" | "preferences" | "activity">("overview");

  // Feedback states
  const [isPending, startTransition] = useTransition();
  const [profileSuccessMsg, setProfileSuccessMsg] = useState<string | null>(null);
  const [profileErrorMsg, setProfileErrorMsg] = useState<string | null>(null);

  const [passwordSuccessMsg, setPasswordSuccessMsg] = useState<string | null>(null);
  const [passwordErrorMsg, setPasswordErrorMsg] = useState<string | null>(null);

  const [prefSuccessMsg, setPrefSuccessMsg] = useState<string | null>(null);
  const [prefErrorMsg, setPrefErrorMsg] = useState<string | null>(null);

  // Form states for Personal Details
  const [firstName, setFirstName] = useState(profile.firstName || "");
  const [lastName, setLastName] = useState(profile.lastName || "");
  const [email, setEmail] = useState(profile.email || "");
  const [phoneNumber, setPhoneNumber] = useState(profile.phoneNumber || "");
  const [jobTitle, setJobTitle] = useState(profile.jobTitle || "");
  const [department, setDepartment] = useState(profile.department || "");
  const [notes, setNotes] = useState(profile.notes?.split("---USER_PREFERENCES---")[0]?.trim() || "");

  // Form states for Password Change
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  // Preferences
  const parsedPreferences = useMemo(() => {
    if (profile.notes && profile.notes.includes("---USER_PREFERENCES---")) {
      try {
        const jsonPart = profile.notes.split("---USER_PREFERENCES---")[1];
        return JSON.parse(jsonPart);
      } catch {
        return {};
      }
    }
    return {};
  }, [profile.notes]);

  const [themePref, setThemePref] = useState<string>(parsedPreferences.theme || "system");
  const [calendarPref, setCalendarPref] = useState<string>(parsedPreferences.calendar || "ethiopian");
  const [langPref, setLangPref] = useState<string>(parsedPreferences.language || "en");
  const [emailAlerts, setEmailAlerts] = useState<boolean>(parsedPreferences.emailAlerts ?? true);
  const [approvalAlerts, setApprovalAlerts] = useState<boolean>(parsedPreferences.approvalAlerts ?? true);

  // Password Strength Calculation
  const passwordStrength = useMemo(() => {
    if (!newPassword) return { score: 0, label: "Empty", color: "bg-slate-200" };
    let score = 0;
    if (newPassword.length >= 8) score++;
    if (newPassword.length >= 12) score++;
    if (/[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword)) score++;
    if (/[0-9]/.test(newPassword)) score++;
    if (/[^A-Za-z0-9]/.test(newPassword)) score++;

    if (score <= 2) return { score: 1, label: "Weak", color: "bg-rose-500", text: "text-rose-600" };
    if (score <= 4) return { score: 2, label: "Good", color: "bg-amber-500", text: "text-amber-600" };
    return { score: 3, label: "Strong & Compliant", color: "bg-emerald-500", text: "text-emerald-600" };
  }, [newPassword]);

  // Handle Personal Details Submit
  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSuccessMsg(null);
    setProfileErrorMsg(null);

    const formData = new FormData();
    formData.append("firstName", firstName);
    formData.append("lastName", lastName);
    formData.append("email", email);
    formData.append("phoneNumber", phoneNumber);
    formData.append("jobTitle", jobTitle);
    formData.append("department", department);
    formData.append("notes", notes);

    startTransition(async () => {
      const res = await updateMyProfile(formData);
      if (res.success) {
        setProfileSuccessMsg(res.message || "Profile updated successfully.");
        setProfile((prev) => ({
          ...prev,
          firstName,
          lastName,
          fullName: `${firstName} ${lastName}`.trim(),
          email: email || null,
          phoneNumber: phoneNumber || null,
          jobTitle: jobTitle || null,
          department: department || null,
          notes: notes || null,
        }));
      } else {
        setProfileErrorMsg(res.error || "Failed to update profile.");
      }
    });
  };

  // Handle Password Submit
  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordSuccessMsg(null);
    setPasswordErrorMsg(null);

    if (newPassword !== confirmPassword) {
      setPasswordErrorMsg("New password and confirmation password do not match.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordErrorMsg("New password must be at least 8 characters.");
      return;
    }

    const formData = new FormData();
    formData.append("currentPassword", currentPassword);
    formData.append("newPassword", newPassword);
    formData.append("confirmPassword", confirmPassword);

    startTransition(async () => {
      const res = await changeMyPassword(formData);
      if (res.success) {
        setPasswordSuccessMsg(res.message || "Password changed successfully.");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setPasswordErrorMsg(res.error || "Failed to update password.");
      }
    });
  };

  // Handle Preferences Submit
  const handlePreferencesSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPrefSuccessMsg(null);
    setPrefErrorMsg(null);

    const formData = new FormData();
    formData.append("theme", themePref);
    formData.append("calendar", calendarPref);
    formData.append("language", langPref);
    formData.append("emailAlerts", String(emailAlerts));
    formData.append("approvalAlerts", String(approvalAlerts));

    startTransition(async () => {
      const res = await updateMyPreferences(formData);
      if (res.success) {
        setPrefSuccessMsg(res.message || "Preferences saved.");
      } else {
        setPrefErrorMsg(res.error || "Failed to save preferences.");
      }
    });
  };

  const allModules = [
    { key: "FINANCE", label: "Finance & Accounting", amharic: "ፋይናንስና ሂሳብ", icon: DollarSign, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40" },
    { key: "PROCUREMENT", label: "Procurement & Sourcing", amharic: "ግዥና አቅርቦት", icon: Package, color: "text-blue-600 bg-blue-50 dark:bg-blue-950/40" },
    { key: "WAREHOUSE", label: "Store & Inventory (Materials)", amharic: "መጋዘንና ንብረት", icon: Layers, color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40" },
    { key: "EQUIPMENT", label: "Equipment & Plant Operations", amharic: "ማሽነሪና ፕላንት", icon: Wrench, color: "text-amber-600 bg-amber-50 dark:bg-amber-950/40" },
    { key: "FLEET", label: "Fleet & Dispatch Logistics", amharic: "ተሽከርካሪና ስምሪት", icon: Truck, color: "text-cyan-600 bg-cyan-50 dark:bg-cyan-950/40" },
    { key: "PROJECTS", label: "Project Operations & Engineering", amharic: "ፕሮጀክትና ምህንድስና", icon: HardHat, color: "text-orange-600 bg-orange-50 dark:bg-orange-950/40" },
    { key: "CONTRACTS", label: "Contracts & Legal Claims", amharic: "ውልና የይገባኛል", icon: Scale, color: "text-purple-600 bg-purple-50 dark:bg-purple-950/40" },
    { key: "HR", label: "Human Resources & Payroll", amharic: "የሰው ኃይልና ደመወዝ", icon: User, color: "text-rose-600 bg-rose-50 dark:bg-rose-950/40" },
    { key: "AUDIT", label: "Internal Audit & Inspection", amharic: "የውስጥ ኦዲት", icon: ShieldCheck, color: "text-teal-600 bg-teal-50 dark:bg-teal-950/40" },
    { key: "HSE", label: "Health, Safety & Environment", amharic: "ደህንነትና አካባቢ ጥበቃ", icon: Award, color: "text-emerald-700 bg-emerald-100 dark:bg-emerald-900/40" },
    { key: "DOCUMENTS", label: "Document Records & Archiving", amharic: "ሰነዶችና ማህደር", icon: FileText, color: "text-slate-600 bg-slate-100 dark:bg-slate-800" },
    { key: "SYSTEM", label: "System Administration & Settings", amharic: "የሲስተም አስተዳደር", icon: Sliders, color: "text-violet-600 bg-violet-50 dark:bg-violet-950/40" },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* ========================================================================= */}
      {/* 1. HERO USER PROFILE BANNER */}
      {/* ========================================================================= */}
      <div className="relative rounded-3xl bg-gradient-to-br from-slate-900 via-slate-850 to-blue-950 text-white p-6 sm:p-8 shadow-xl border border-slate-800 overflow-hidden">
        {/* Background Decorative Rings */}
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          {/* Avatar and Primary Identity */}
          <div className="flex items-center gap-5">
            <div className="relative">
              {profile.linkedEmployee?.photoUrl ? (
                <img
                  src={profile.linkedEmployee.photoUrl}
                  alt={profile.fullName}
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-white/20 shadow-2xl"
                />
              ) : (
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white text-3xl font-black shadow-2xl border-2 border-white/20">
                  {profile.firstName.charAt(0)}
                  {profile.lastName.charAt(0)}
                </div>
              )}
              {profile.isActive && (
                <span
                  className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 border-2 border-slate-900 rounded-full flex items-center justify-center"
                  title="Account Active & Verified"
                >
                  <Check className="w-3 h-3 text-white" />
                </span>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                  {profile.fullName}
                </h1>
                <span className="text-xs px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 font-mono font-semibold">
                  @{profile.username}
                </span>
                {profile.role.name && (
                  <span className="text-xs px-3 py-1 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/30 font-bold flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-purple-300" />
                    <span>{profile.role.name}</span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-300 font-medium pt-0.5">
                {profile.jobTitle && (
                  <span className="flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                    <span>{profile.jobTitle}</span>
                  </span>
                )}
                {profile.department && (
                  <span className="flex items-center gap-1.5">
                    <Building className="w-3.5 h-3.5 text-slate-400" />
                    <span>{profile.department}</span>
                  </span>
                )}
                {profile.staffId && (
                  <span className="flex items-center gap-1.5 font-mono text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                    <IdCard className="w-3.5 h-3.5" />
                    <span>ID: {profile.staffId}</span>
                  </span>
                )}
              </div>

              {profile.email && (
                <p className="text-xs text-slate-400 font-mono flex items-center gap-1.5 pt-0.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>{profile.email}</span>
                </p>
              )}
            </div>
          </div>

          {/* Quick Metrics & Actions */}
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <button
              onClick={() => setActiveTab("personal")}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-white text-slate-900 hover:bg-slate-100 transition-all shadow-md flex items-center gap-2 cursor-pointer"
            >
              <User className="w-3.5 h-3.5 text-blue-600" />
              <span>Edit Details</span>
            </button>

            <button
              onClick={() => setActiveTab("security")}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Key className="w-3.5 h-3.5 text-amber-400" />
              <span>Change Password</span>
            </button>
          </div>
        </div>

        {/* Bottom Highlights Strip */}
        <div className="mt-6 pt-5 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-slate-400 block text-[11px] uppercase tracking-wider font-semibold">
              Authorized Modules
            </span>
            <span className="text-base font-black text-white font-mono mt-0.5 block">
              {profile.permittedModules.length} Functional Systems
            </span>
          </div>

          <div>
            <span className="text-slate-400 block text-[11px] uppercase tracking-wider font-semibold">
              Assigned Projects
            </span>
            <span className="text-base font-black text-white font-mono mt-0.5 block">
              {profile.projectAssignments.length} Sites / Projects
            </span>
          </div>

          <div>
            <span className="text-slate-400 block text-[11px] uppercase tracking-wider font-semibold">
              Approval Delegation
            </span>
            <span className="text-base font-black text-emerald-400 font-mono mt-0.5 block">
              {profile.approvalLimit > 0
                ? `ETB ${profile.approvalLimit.toLocaleString()}`
                : "Full Ceiling (Admin)"}
            </span>
          </div>

          <div>
            <span className="text-slate-400 block text-[11px] uppercase tracking-wider font-semibold">
              Member Since
            </span>
            <span className="text-base font-bold text-slate-200 mt-0.5 block">
              {formatDeterministicDate(profile.createdAt)}
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. TAB NAVIGATION BAR */}
      {/* ========================================================================= */}
      <div className="border-b border-slate-200 dark:border-slate-800 flex items-center gap-1 overflow-x-auto pb-0.5 text-xs font-bold">
        {[
          { key: "overview", label: "Account Overview", icon: Sparkles },
          { key: "personal", label: "Personal Details", icon: User },
          { key: "security", label: "Security & Credentials", icon: Key },
          { key: "rbac", label: "Roles & Permissions", icon: Shield, badge: profile.permittedModules.length },
          { key: "projects", label: "Assigned Projects", icon: HardHat, badge: profile.projectAssignments.length },
          { key: "employee", label: "Linked HR Record", icon: IdCard, activeOnly: Boolean(profile.linkedEmployee) },
          { key: "preferences", label: "Preferences & Display", icon: Sliders },
          { key: "activity", label: "Recent Activity Trail", icon: Clock },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`py-3 px-3.5 border-b-2 font-bold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
                isActive
                  ? "border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20 rounded-t-xl"
                  : "border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {typeof tab.badge !== "undefined" && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* 3. TAB 1: OVERVIEW */}
      {/* ========================================================================= */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Left 8 Cols: Summary Cards */}
          <div className="md:col-span-8 space-y-6">
            {/* Account Status Card */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2 mb-4">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Account Status &amp; Profile Summary</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-1">
                  <span className="text-slate-500 font-semibold block">Full Name:</span>
                  <span className="font-bold text-slate-900 dark:text-white text-sm">
                    {profile.fullName}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-1">
                  <span className="text-slate-500 font-semibold block">System Username:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                    {profile.username}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-1">
                  <span className="text-slate-500 font-semibold block">Official Email:</span>
                  <span className="font-mono text-slate-900 dark:text-white">
                    {profile.email || "Not configured"}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-1">
                  <span className="text-slate-500 font-semibold block">Mobile Contact:</span>
                  <span className="font-mono text-slate-900 dark:text-white">
                    {profile.phoneNumber || "Not registered"}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-1">
                  <span className="text-slate-500 font-semibold block">Assigned Role:</span>
                  <span className="font-bold text-purple-600 dark:text-purple-400">
                    {profile.role.name}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-1">
                  <span className="text-slate-500 font-semibold block">Last Successful Login:</span>
                  <span className="font-mono text-slate-900 dark:text-white">
                    {profile.lastLogin ? formatDeterministicDateTime(profile.lastLogin) : "Current active session"}
                  </span>
                </div>
              </div>

              {profile.notes && (
                <div className="mt-4 p-3 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900 text-xs text-slate-700 dark:text-slate-300">
                  <span className="font-bold text-blue-700 dark:text-blue-300 block mb-0.5">Duty Station &amp; Notes:</span>
                  <p>{profile.notes.split("---USER_PREFERENCES---")[0]?.trim()}</p>
                </div>
              )}
            </div>

            {/* Quick Access to Key Modules */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2 mb-4">
                <Laptop className="w-4 h-4 text-blue-600" />
                <span>My Authorized Functional Workspaces</span>
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {allModules
                  .filter((m) => profile.permittedModules.includes(m.key))
                  .slice(0, 6)
                  .map((m) => {
                    const ModIcon = m.icon;
                    return (
                      <div
                        key={m.key}
                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-500/50 bg-slate-50/50 dark:bg-slate-850/50 transition-all flex items-center gap-3"
                      >
                        <div className={`p-2 rounded-lg ${m.color}`}>
                          <ModIcon className="w-4 h-4" />
                        </div>
                        <div className="overflow-hidden">
                          <span className="font-bold text-xs text-slate-900 dark:text-white truncate block">
                            {m.label.split("&")[0]}
                          </span>
                          <span className="text-[10px] text-slate-500 block truncate font-serif">
                            {m.amharic}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>

          {/* Right 4 Cols: Security Checkup & Linked Employee Info */}
          <div className="md:col-span-4 space-y-6">
            {/* Security Status Box */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Security &amp; Auth Health</span>
              </div>

              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs space-y-1">
                <div className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" />
                  <span>Password Encrypted with Bcrypt</span>
                </div>
                <p className="text-emerald-700 dark:text-emerald-400 text-[11px]">
                  Protected by NextAuth cryptographic session token and role authorization gates.
                </p>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">RBAC Role Code:</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                    {profile.role.code || "CUSTOM_ROLE"}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">Security Clearance:</span>
                  <span className="font-bold text-emerald-600">Active / Granted</span>
                </div>

                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Account ID:</span>
                  <span className="font-mono text-[11px] text-slate-400 truncate max-w-[140px]">
                    {profile.id}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setActiveTab("security")}
                className="w-full py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-all flex items-center justify-center gap-1.5"
              >
                <Key className="w-3.5 h-3.5" />
                <span>Manage Credentials</span>
              </button>
            </div>

            {/* Linked HR Profile Preview */}
            {profile.linkedEmployee ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <IdCard className="w-3.5 h-3.5 text-blue-600" />
                    <span>Linked HR Employee</span>
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold">
                    {profile.linkedEmployee.status}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {profile.linkedEmployee.photoUrl ? (
                    <img
                      src={profile.linkedEmployee.photoUrl}
                      alt={profile.linkedEmployee.firstName}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center font-bold text-slate-600 dark:text-slate-300">
                      {profile.linkedEmployee.firstName.charAt(0)}
                    </div>
                  )}
                  <div>
                    <span className="font-bold text-xs text-slate-900 dark:text-white block">
                      {profile.linkedEmployee.firstName} {profile.linkedEmployee.lastName}
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      {profile.linkedEmployee.position}
                    </span>
                    <span className="font-mono text-[10px] text-blue-600 dark:text-blue-400">
                      {profile.linkedEmployee.employeeCode}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => setActiveTab("employee")}
                  className="w-full py-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 flex items-center justify-center gap-1"
                >
                  <span>View Employment Dossier</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="bg-slate-50 dark:bg-slate-900/60 border border-dashed border-slate-300 dark:border-slate-800 rounded-2xl p-5 text-center text-xs text-slate-500">
                <IdCard className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                <span className="font-bold block text-slate-700 dark:text-slate-300">
                  No Linked HR Employee
                </span>
                <p className="text-[11px] mt-1 text-slate-400">
                  Configure your Staff ID in Personal Details to link your official HR personnel record.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. TAB 2: PERSONAL DETAILS EDITING */}
      {/* ========================================================================= */}
      {activeTab === "personal" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs max-w-4xl">
          <div className="flex items-center justify-between pb-5 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                Personal Identity &amp; Contact Details
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Update your display name, contact email, and mobile phone number across TNT-ERP.
              </p>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
              User ID: {profile.id.slice(0, 8)}...
            </span>
          </div>

          {profileSuccessMsg && (
            <div className="mt-4 p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{profileSuccessMsg}</span>
            </div>
          )}

          {profileErrorMsg && (
            <div className="mt-4 p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-800 dark:text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{profileErrorMsg}</span>
            </div>
          )}

          <form onSubmit={handleProfileSubmit} className="mt-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  First Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Last Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Username (Immutable Login Identity)
                </label>
                <input
                  type="text"
                  disabled
                  value={profile.username}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-850 text-slate-500 cursor-not-allowed font-mono"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Usernames are system-locked. Contact Administrator for username changes.
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Official Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. user@tntconstruction.com"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Mobile / Phone Number
                </label>
                <input
                  type="text"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="e.g. +251 911 234 567"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Staff / Employee Code
                </label>
                <input
                  type="text"
                  disabled
                  value={profile.staffId || "N/A"}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-850 text-slate-500 cursor-not-allowed font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Job Title / Official Designation
                </label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Senior Project Manager"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Department / Operational Unit
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. Project Operations & Engineering"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Duty Station &amp; Operational Notes
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional notes regarding duty assignment, project site, or contact availability..."
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="submit"
                disabled={isPending}
                className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-blue-600 hover:bg-blue-700 active:scale-95 disabled:opacity-50 transition-all shadow-md flex items-center gap-2 cursor-pointer"
              >
                {isPending ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>{isPending ? "Saving Profile..." : "Save Profile Details"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. TAB 3: SECURITY & PASSWORD MANAGEMENT */}
      {/* ========================================================================= */}
      {activeTab === "security" && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 max-w-5xl">
          {/* Change Password Card */}
          <div className="md:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs">
            <div className="pb-5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Key className="w-4 h-4 text-blue-600" />
                <span>Change Account Password</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Update your authentication credentials. Choose a strong, memorable passphrase.
              </p>
            </div>

            {passwordSuccessMsg && (
              <div className="mt-4 p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{passwordSuccessMsg}</span>
              </div>
            )}

            {passwordErrorMsg && (
              <div className="mt-4 p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-800 dark:text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{passwordErrorMsg}</span>
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="mt-6 space-y-4">
              {/* Current Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Current Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPass ? "text" : "password"}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter existing password"
                    className="w-full px-3.5 py-2 pr-10 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                  >
                    {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  New Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showNewPass ? "text" : "password"}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters with letters & numbers"
                    className="w-full px-3.5 py-2 pr-10 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                  >
                    {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Password Strength Meter */}
                {newPassword && (
                  <div className="mt-2 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">Strength:</span>
                      <span className={`font-bold ${passwordStrength.text}`}>
                        {passwordStrength.label}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex gap-1">
                      <div className={`h-full flex-1 ${passwordStrength.score >= 1 ? passwordStrength.color : "bg-transparent"}`} />
                      <div className={`h-full flex-1 ${passwordStrength.score >= 2 ? passwordStrength.color : "bg-transparent"}`} />
                      <div className={`h-full flex-1 ${passwordStrength.score >= 3 ? passwordStrength.color : "bg-transparent"}`} />
                    </div>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Confirm New Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPass ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full px-3.5 py-2 pr-10 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPass(!showConfirmPass)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                  >
                    {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-3">
                <button
                  type="submit"
                  disabled={isPending || !newPassword || newPassword !== confirmPassword}
                  className="w-full py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-blue-600 hover:bg-blue-700 active:scale-95 disabled:opacity-50 transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>{isPending ? "Updating Password..." : "Update Password"}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Password Policy & Session Info */}
          <div className="md:col-span-5 space-y-5">
            <div className="bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 text-xs space-y-3">
              <span className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-purple-600" />
                <span>Password Requirements</span>
              </span>

              <ul className="space-y-2 text-slate-600 dark:text-slate-400">
                <li className="flex items-center gap-2">
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${newPassword.length >= 8 ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-bold" : "bg-slate-200 text-slate-500"}`}>
                    ✓
                  </span>
                  <span>At least 8 characters long</span>
                </li>

                <li className="flex items-center gap-2">
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${/[a-zA-Z]/.test(newPassword) ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-bold" : "bg-slate-200 text-slate-500"}`}>
                    ✓
                  </span>
                  <span>Contains alphabet letters</span>
                </li>

                <li className="flex items-center gap-2">
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${/[0-9]/.test(newPassword) ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-bold" : "bg-slate-200 text-slate-500"}`}>
                    ✓
                  </span>
                  <span>Contains numerical digits (0-9)</span>
                </li>

                <li className="flex items-center gap-2">
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${newPassword && newPassword === confirmPassword ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-bold" : "bg-slate-200 text-slate-500"}`}>
                    ✓
                  </span>
                  <span>Passwords match identically</span>
                </li>
              </ul>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 text-xs space-y-3">
              <span className="font-bold text-slate-900 dark:text-white block">
                Session Encryption &amp; Audit Trail
              </span>
              <p className="text-slate-500 leading-relaxed text-[11.5px]">
                Every password modification generates an immutable audit record in the system log with your username, timestamp, and security hash verification.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. TAB 4: RBAC & PERMISSIONS */}
      {/* ========================================================================= */}
      {activeTab === "rbac" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Shield className="w-4 h-4 text-purple-600" />
                  <span>Assigned System Role: {profile.role.name}</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {profile.role.description || "System-defined operational role managing designated enterprise workflows."}
                </p>
              </div>

              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-800 self-start sm:self-auto">
                Role Code: {profile.role.code || "CUSTOM"}
              </span>
            </div>

            {/* Modules Grid */}
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mt-6 mb-3">
              Functional Systems &amp; Clearances ({profile.permittedModules.length} Authorized)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {allModules.map((mod) => {
                const isPermitted = profile.permittedModules.includes(mod.key);
                const ModIcon = mod.icon;
                return (
                  <div
                    key={mod.key}
                    className={`p-3.5 rounded-xl border transition-all flex items-start justify-between ${
                      isPermitted
                        ? "bg-white dark:bg-slate-850 border-slate-200 dark:border-slate-700 shadow-xs"
                        : "bg-slate-50 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-800/60 opacity-60"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg ${mod.color}`}>
                        <ModIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-bold text-xs text-slate-900 dark:text-white block">
                          {mod.label}
                        </span>
                        <span className="text-[11px] text-slate-500 block font-serif">
                          {mod.amharic}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                        isPermitted
                          ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300"
                          : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                      }`}
                    >
                      {isPermitted ? "Granted" : "Locked"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. TAB 5: ASSIGNED PROJECTS */}
      {/* ========================================================================= */}
      {activeTab === "projects" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <HardHat className="w-4 h-4 text-orange-600" />
                  <span>My Assigned Project Deployments</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Projects and construction sites where your user account possesses operational clearances.
                </p>
              </div>

              <span className="text-xs font-mono font-bold px-3 py-1 bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 rounded-full border border-orange-200 dark:border-orange-800">
                {profile.projectAssignments.length} Assignments
              </span>
            </div>

            {profile.projectAssignments.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                <HardHat className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-50" />
                <span className="font-bold block text-slate-700 dark:text-slate-300">
                  No Specific Project Assignments
                </span>
                <p className="text-[11px] text-slate-400 mt-1">
                  You operate under enterprise-wide headquarters scope or have not been restricted to individual sites.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                {profile.projectAssignments.map((pa) => (
                  <div
                    key={pa.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-850/60 space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="font-mono text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded">
                          {pa.projectCode}
                        </span>
                        <h4 className="font-bold text-xs text-slate-900 dark:text-white mt-1">
                          {pa.projectName}
                        </h4>
                        {pa.projectLocation && (
                          <span className="text-[11px] text-slate-500 block">
                            📍 {pa.projectLocation}
                          </span>
                        )}
                      </div>

                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                        {pa.projectStatus}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span className="font-bold text-slate-500">Role:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                        {pa.projectRole}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 8. TAB 6: LINKED HR EMPLOYEE RECORD */}
      {/* ========================================================================= */}
      {activeTab === "employee" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs max-w-4xl">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <IdCard className="w-4 h-4 text-blue-600" />
                <span>Linked HR Personnel Record</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Official human resources personnel profile synchronized with your ERP account.
              </p>
            </div>

            {profile.linkedEmployee && (
              <Link
                href={`/hr/employee/${profile.linkedEmployee.id}`}
                className="px-3 py-1.5 rounded-xl text-xs font-bold text-blue-600 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 transition-all flex items-center gap-1.5 border border-blue-200 dark:border-blue-900"
              >
                <span>Full HR Dossier</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          {profile.linkedEmployee ? (
            <div className="mt-6 space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                {profile.linkedEmployee.photoUrl ? (
                  <img
                    src={profile.linkedEmployee.photoUrl}
                    alt={profile.linkedEmployee.firstName}
                    className="w-16 h-16 rounded-xl object-cover border-2 border-white shadow-md"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-blue-600 text-white font-black text-2xl flex items-center justify-center">
                    {profile.linkedEmployee.firstName.charAt(0)}
                  </div>
                )}
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    {profile.linkedEmployee.firstName} {profile.linkedEmployee.lastName}
                    {profile.linkedEmployee.nameAmharic && (
                      <span className="font-serif text-slate-500 font-normal ml-2">
                        ({profile.linkedEmployee.nameAmharic})
                      </span>
                    )}
                  </h3>
                  <span className="text-xs text-slate-600 dark:text-slate-400 block font-medium">
                    {profile.linkedEmployee.position} • {profile.linkedEmployee.department}
                  </span>
                  <span className="font-mono text-xs text-blue-600 dark:text-blue-400 font-bold block mt-0.5">
                    Code: {profile.linkedEmployee.employeeCode}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
                  <span className="text-slate-500 block text-[11px]">Employment Type:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {profile.linkedEmployee.employmentType}
                  </span>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
                  <span className="text-slate-500 block text-[11px]">Hire Date:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {profile.linkedEmployee.hireDate
                      ? formatDeterministicDate(profile.linkedEmployee.hireDate)
                      : "N/A"}
                  </span>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
                  <span className="text-slate-500 block text-[11px]">TIN Number:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {profile.linkedEmployee.tinNumber || "Not on file"}
                  </span>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
                  <span className="text-slate-500 block text-[11px]">Pension ID (POEPA):</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {profile.linkedEmployee.pensionId || "Not on file"}
                  </span>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
                  <span className="text-slate-500 block text-[11px]">Duty Location:</span>
                  <span className="font-bold text-slate-900 dark:text-white truncate block">
                    {profile.linkedEmployee.location || "Central Office"}
                  </span>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
                  <span className="text-slate-500 block text-[11px]">Bank Account:</span>
                  <span className="font-mono text-slate-900 dark:text-white">
                    {profile.linkedEmployee.bankAccount || "N/A"}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-slate-500">
              <IdCard className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-50" />
              <p>No HR personnel record is currently linked to your user account.</p>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 9. TAB 7: PREFERENCES & DISPLAY */}
      {/* ========================================================================= */}
      {activeTab === "preferences" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs max-w-3xl">
          <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-blue-600" />
              <span>Personal Preferences &amp; Regional Display</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Customize calendar formatting, language representation, and notification alerts.
            </p>
          </div>

          {prefSuccessMsg && (
            <div className="mt-4 p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{prefSuccessMsg}</span>
            </div>
          )}

          <form onSubmit={handlePreferencesSubmit} className="mt-6 space-y-6">
            <div className="space-y-4">
              {/* Calendar Preference */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Primary Calendar Representation
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label
                    className={`p-3.5 rounded-xl border cursor-pointer flex items-center justify-between ${
                      calendarPref === "ethiopian"
                        ? "border-blue-600 bg-blue-50/50 dark:bg-blue-950/30 text-blue-900 dark:text-blue-100"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="cal"
                        checked={calendarPref === "ethiopian"}
                        onChange={() => setCalendarPref("ethiopian")}
                        className="text-blue-600"
                      />
                      <div>
                        <span className="font-bold block">Ethiopian Calendar (ዓ.ም / EC)</span>
                        <span className="text-[11px] text-slate-500">e.g. 13/03/2017 ዓ.ም</span>
                      </div>
                    </div>
                  </label>

                  <label
                    className={`p-3.5 rounded-xl border cursor-pointer flex items-center justify-between ${
                      calendarPref === "gregorian"
                        ? "border-blue-600 bg-blue-50/50 dark:bg-blue-950/30 text-blue-900 dark:text-blue-100"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="cal"
                        checked={calendarPref === "gregorian"}
                        onChange={() => setCalendarPref("gregorian")}
                        className="text-blue-600"
                      />
                      <div>
                        <span className="font-bold block">Gregorian Calendar (GC)</span>
                        <span className="text-[11px] text-slate-500">e.g. 22/11/2024</span>
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Language Preference */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Interface Language Mode
                </label>
                <select
                  value={langPref}
                  onChange={(e) => setLangPref(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="en">English (Official Enterprise Standard)</option>
                  <option value="am">Amharic (አማርኛ - Bilingual Formats)</option>
                </select>
              </div>

              {/* Notification Checkboxes */}
              <div className="space-y-3 pt-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  Notification Subscriptions
                </span>

                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={approvalAlerts}
                    onChange={(e) => setApprovalAlerts(e.target.checked)}
                    className="rounded text-blue-600"
                  />
                  <span>Receive in-app alerts when financial vouchers or requisitions require my approval</span>
                </label>

                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={emailAlerts}
                    onChange={(e) => setEmailAlerts(e.target.checked)}
                    className="rounded text-blue-600"
                  />
                  <span>Send email notifications for critical project milestones and audit logs</span>
                </label>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                type="submit"
                disabled={isPending}
                className="px-6 py-2 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-blue-600 hover:bg-blue-700 transition-all shadow-md flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Preferences</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 10. TAB 8: ACTIVITY LOGS */}
      {/* ========================================================================= */}
      {activeTab === "activity" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600" />
                <span>My Recent Activity &amp; Audit Trail</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Chronological record of actions performed under this user credentials.
              </p>
            </div>

            <span className="text-xs font-mono px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-full font-bold">
              {profile.recentAuditLogs.length} Logged Entries
            </span>
          </div>

          {profile.recentAuditLogs.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              <Clock className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-50" />
              <p>No recent audit activity recorded for this user account.</p>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-3">Timestamp</th>
                    <th className="py-2.5 px-3">Action</th>
                    <th className="py-2.5 px-3">Target Entity</th>
                    <th className="py-2.5 px-3">Details / Changes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {profile.recentAuditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-850/60">
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {formatDeterministicDateTime(log.timestamp)}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-800/60">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">
                        {log.entity} {log.entityId ? `#${log.entityId.slice(0, 6)}` : ""}
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-slate-600 dark:text-slate-400 max-w-xs truncate font-mono">
                        {typeof log.changes === "object" ? JSON.stringify(log.changes) : String(log.changes || "-")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
