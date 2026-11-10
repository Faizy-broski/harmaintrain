"use client";

import { useFormStatus } from "react-dom";

/** Submit button for "email the ticket(s)": shows "Sending…" and can't be pressed twice while the
 * email is on its way, and asks first when the customer has already been sent the email. */
export default function SendTicketButton({ label, disabled, confirmText }: { label: string; disabled: boolean; confirmText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={disabled || pending}
      onClick={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault();
      }}
      className="px-5 py-2.5 rounded-lg bg-[#006c35] hover:bg-[#059669] disabled:bg-gray-200 disabled:text-gray-500 disabled:cursor-not-allowed text-white text-sm font-bold"
    >
      {pending ? "Sending…" : label}
    </button>
  );
}
