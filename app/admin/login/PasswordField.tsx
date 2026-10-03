"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/** Password input with a show/hide toggle. Lives in the surrounding server-rendered <form>; the
 * input's name/value submit normally regardless of this component being client-side. */
export default function PasswordField() {
  const [visible, setVisible] = useState(false);

  return (
    <label className="block text-sm">
      <span className="block mb-1 font-medium text-gray-700">Password</span>
      <div className="relative">
        <input
          type={visible ? "text" : "password"}
          name="password"
          required
          autoComplete="current-password"
          className="w-full border border-gray-300 rounded-lg pl-3 pr-10 py-2 focus:outline-none focus:border-[#006c35] focus:ring-1 focus:ring-[#006c35]"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-gray-600"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </label>
  );
}
