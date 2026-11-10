"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileText, UploadCloud, X } from "lucide-react";

const MAX_BYTES = 8 * 1024 * 1024;

type State = { kind: "idle" } | { kind: "uploading" } | { kind: "error"; text: string };

/** Drop-or-choose box for one ticket's PDF. Uploads in the background and refreshes the page when done. */
export default function TicketUpload({ id, hasFile }: { id: number; hasFile: boolean }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [over, setOver] = useState(false);
  const [state, setState] = useState<State>({ kind: "idle" });

  function pick(f: File | null | undefined) {
    if (!f) return;
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      setFile(null);
      setState({ kind: "error", text: "That isn't a PDF. Choose the ticket PDF from HHR." });
      return;
    }
    if (f.size > MAX_BYTES) {
      setFile(null);
      setState({ kind: "error", text: "That PDF is over 8 MB. Choose a smaller file." });
      return;
    }
    setFile(f);
    setState({ kind: "idle" });
  }

  async function upload() {
    if (!file) return;
    setState({ kind: "uploading" });
    try {
      const body = new FormData();
      body.append("ticket", file);
      const res = await fetch(`/admin/requests/${id}/ticket?json=1`, { method: "POST", body });
      if (res.status === 413) {
        setState({ kind: "error", text: "The server refused the file because it is too large (nginx limit). Ask for client_max_body_size to be raised." });
        return;
      }
      const data = res.ok ? ((await res.json()) as { result?: string }) : null;
      if (data?.result === "saved") {
        setFile(null);
        setState({ kind: "idle" });
        router.refresh();
      } else if (data?.result === "invalid") {
        setState({ kind: "error", text: "That file wasn't accepted. It must be a real PDF under 8 MB." });
      } else {
        setState({ kind: "error", text: `Upload failed (${res.status}). Please try again.` });
      }
    } catch {
      setState({ kind: "error", text: "Couldn't reach the server. Check your connection and try again." });
    }
  }

  const uploading = state.kind === "uploading";

  return (
    <div className="space-y-2">
      {hasFile && !file && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="font-semibold">Ticket PDF uploaded</span>
          <a href={`/admin/requests/${id}/ticket`} target="_blank" rel="noreferrer" className="underline">
            View
          </a>
          <button type="button" onClick={() => inputRef.current?.click()} className="underline ml-auto">
            Replace
          </button>
        </div>
      )}

      {(!hasFile || file) && (
        <div
          role="button"
          tabIndex={0}
          onClick={() => !uploading && inputRef.current?.click()}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !uploading && inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            pick(e.dataTransfer.files?.[0]);
          }}
          className={`flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed px-4 py-6 text-center cursor-pointer transition-colors ${
            over ? "border-[#006c35] bg-emerald-50" : "border-gray-300 bg-gray-50 hover:border-gray-400 hover:bg-gray-100"
          }`}
        >
          {file ? (
            <>
              <FileText className="w-7 h-7 text-[#006c35]" />
              <span className="text-sm font-semibold text-gray-900 break-all">{file.name}</span>
              <span className="text-xs text-gray-500">{(file.size / 1024).toFixed(0)} KB · ready to upload</span>
            </>
          ) : (
            <>
              <UploadCloud className="w-7 h-7 text-gray-400" />
              <span className="text-sm font-semibold text-gray-800">Drop the ticket PDF here, or click to choose it</span>
              <span className="text-xs text-gray-500">PDF only, up to 8 MB</span>
            </>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {file && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={upload}
            disabled={uploading}
            className="px-4 py-2 rounded-lg bg-[#006c35] hover:bg-[#059669] disabled:opacity-60 text-white text-sm font-bold"
          >
            {uploading ? "Uploading…" : "Upload ticket"}
          </button>
          <button
            type="button"
            onClick={() => {
              setFile(null);
              setState({ kind: "idle" });
            }}
            disabled={uploading}
            className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1"
          >
            <X className="w-4 h-4" /> Remove
          </button>
        </div>
      )}

      {state.kind === "error" && (
        <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
          {state.text}
        </p>
      )}
    </div>
  );
}
