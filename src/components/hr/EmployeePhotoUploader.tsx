"use client";

import React, { useState, useRef } from "react";
import { Camera, Upload, Loader2, CheckCircle2 } from "lucide-react";

export interface EmployeePhotoUploaderProps {
  employeeId: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  initialPhotoUrl?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  editable?: boolean;
  onPhotoUploaded?: (newUrl: string) => void;
}

export function EmployeePhotoUploader({
  employeeId,
  employeeCode,
  firstName,
  lastName,
  initialPhotoUrl,
  size = "lg",
  editable = true,
  onPhotoUploaded,
}: EmployeePhotoUploaderProps) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(initialPhotoUrl || null);
  const [isUploading, setIsUploading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sizeClasses = {
    sm: "w-10 h-10 text-xs",
    md: "w-14 h-14 text-sm",
    lg: "w-20 h-20 text-xl",
    xl: "w-28 h-28 text-3xl",
  }[size];

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setSuccessMsg("");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("employeeId", employeeId);

    try {
      const res = await fetch("/api/upload/employee-photo", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (data.success && data.photoUrl) {
        const urlWithBuster = `${data.photoUrl}?t=${Date.now()}`;
        setPhotoUrl(urlWithBuster);
        if (onPhotoUploaded) onPhotoUploaded(urlWithBuster);
        setSuccessMsg("Photo uploaded!");
        setTimeout(() => setSuccessMsg(""), 4000);
      } else {
        alert(data.message || "Failed to upload photo");
      }
    } catch (err: any) {
      alert(err?.message || "Network error uploading photo");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const initials = `${firstName?.charAt(0) || ""}${lastName?.charAt(0) || ""}`.toUpperCase();

  return (
    <div className="relative group inline-block">
      <div
        className={`${sizeClasses} rounded-2xl overflow-hidden border-2 border-white dark:border-slate-800 shadow-md bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-black flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-102`}
      >
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={`${firstName} ${lastName}`}
            className="w-full h-full object-cover"
          />
        ) : (
          <span>{initials}</span>
        )}

        {/* Hover / Uploading Overlay */}
        {editable && (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white cursor-pointer rounded-2xl"
            title="Click to upload/change employee photo"
          >
            {isUploading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Camera className="w-5 h-5" />
                <span className="text-[9px] font-bold mt-0.5">Upload</span>
              </>
            )}
          </div>
        )}
      </div>

      {editable && (
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.png,.jpg,.jpeg,.webp,.pdf,.bmp,.tiff"
            className="hidden"
            onChange={handleUpload}
            disabled={isUploading}
          />
          {/* Quick upload camera badge */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="absolute -bottom-1 -right-1 p-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-md border border-white dark:border-slate-800 transition-transform hover:scale-110 cursor-pointer"
            title="Upload photo (.jpg, .png, .webp, .pdf)"
          >
            {isUploading ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Camera className="w-3 h-3" />
            )}
          </button>
        </>
      )}

      {successMsg && (
        <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800">
          <CheckCircle2 className="w-3 h-3" />
          <span>{successMsg}</span>
        </div>
      )}
    </div>
  );
}
