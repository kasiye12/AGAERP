"use client";

import { approveItem, rejectItem } from "./actions";
import { Check, X } from "lucide-react";
import { useState } from "react";

export function ApprovalButtons({ type, id }: { type: string, id: string }) {
  const [loading, setLoading] = useState(false);

  async function handleApprove() {
    setLoading(true);
    await approveItem(type, id);
    setLoading(false);
  }

  async function handleReject() {
    setLoading(true);
    await rejectItem(type, id);
    setLoading(false);
  }

  return (
    <div className="flex space-x-2">
      <button 
        onClick={handleApprove}
        disabled={loading}
        className="p-1 bg-green-100 text-green-700 hover:bg-green-200 rounded disabled:opacity-50"
        title="Approve"
      >
        <Check className="w-4 h-4" />
      </button>
      <button 
        onClick={handleReject}
        disabled={loading}
        className="p-1 bg-red-100 text-red-700 hover:bg-red-200 rounded disabled:opacity-50"
        title="Reject"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
