import { adminConfigured } from "@/lib/auth";
import { login } from "../actions";
import PasswordField from "./PasswordField";

const ERRORS: Record<string, string> = {
  "1": "Incorrect email or password.",
  rate: "Too many attempts. Try again in 15 minutes.",
  config: "Admin is not configured. Set ADMIN_EMAIL, ADMIN_PASSWORD (8+ chars) and ADMIN_SESSION_SECRET (16+ chars).",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { error } = await searchParams;
  const message = typeof error === "string" ? ERRORS[error] : null;
  const notConfigured = !adminConfigured();

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <form action={login} className="w-full max-w-sm bg-white rounded-xl shadow p-6 space-y-4">
        <h1 className="text-lg font-bold">Admin sign in</h1>
        <label className="block text-sm">
          <span className="block mb-1 font-medium text-gray-700">Email</span>
          <input
            type="email"
            name="email"
            required
            autoFocus
            autoComplete="username"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-[#006c35] focus:ring-1 focus:ring-[#006c35]"
          />
        </label>
        <PasswordField />
        {(message || notConfigured) && (
          <p className="text-sm text-red-600">{message ?? ERRORS.config}</p>
        )}
        <button
          type="submit"
          className="w-full py-2.5 bg-gradient-to-r from-[#006c35] via-[#059669] to-[#006c35] hover:opacity-95 text-white font-bold rounded-lg text-sm shadow-md transition-all"
        >
          Sign in
        </button>
      </form>
    </main>
  );
}
