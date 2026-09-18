"use client";

import { revokeToken } from "./actions";

export function RevokeButton({ id }: { id: string }) {
  return (
    <button 
      onClick={() => revokeToken(id)}
      className="text-red-600 hover:text-red-800 text-sm font-medium"
    >
      Revoke
    </button>
  );
}
