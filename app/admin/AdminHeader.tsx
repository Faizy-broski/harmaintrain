import Link from "next/link";
import { ArrowLeft, LogOut, Train } from "lucide-react";
import { logout } from "./actions";

/** The top bar of an admin sub-page: brand mark, title, a clear way back to the list, and sign out. */
export default function AdminHeader({
  title,
  subtitle,
  backHref,
  backLabel,
  wide,
}: {
  title: string;
  subtitle?: string;
  backHref: string;
  backLabel: string;
  wide?: boolean;
}) {
  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
      <div className={`${wide ? "max-w-7xl" : "max-w-5xl"} mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3`}>
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={backHref}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-gray-700 rounded-lg border border-gray-300 hover:bg-gray-50 hover:border-gray-400 transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            {backLabel}
          </Link>
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#006c35] via-[#059669] to-[#006c35] hidden sm:flex items-center justify-center shadow-sm shrink-0">
            <Train className="w-4.5 h-4.5 text-white" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-gray-900 truncate">{title}</h1>
            {subtitle && <p className="text-xs text-gray-500 truncate">{subtitle}</p>}
          </div>
        </div>
        <form action={logout}>
          <button className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-gray-600 rounded-lg border border-gray-300 hover:bg-gray-50 hover:text-gray-800 hover:border-gray-400 transition-colors">
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </form>
      </div>
    </header>
  );
}
