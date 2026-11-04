"use client";

import { Trash2 } from "lucide-react";
import { deleteBookingAction } from "./actions";

/** Delete with a confirmation step, so a stray click can't remove a booking. */
export default function DeleteBookingButton({ id, label, warning }: { id: number; label: string; warning: string }) {
  return (
    <form
      action={deleteBookingAction}
      onSubmit={(e) => {
        if (!window.confirm(warning)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="flex items-center gap-2 px-4 py-2 rounded-lg border border-red-300 bg-white text-red-700 hover:bg-red-50 text-sm font-bold">
        <Trash2 className="w-4 h-4" />
        {label}
      </button>
    </form>
  );
}
