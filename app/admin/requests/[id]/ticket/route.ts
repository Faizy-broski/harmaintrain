import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import { getRequest, setTicketFile } from "@/lib/db";
import { readTicketPdf, saveTicketPdf } from "@/lib/mail";

/** Ticket PDF for one request: the operator uploads it (POST) and it is served back only to a signed-in admin (GET). */
async function isAdmin(): Promise<boolean> {
  return verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
}

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return new NextResponse("Unauthorized", { status: 401 });
  const row = getRequest(Number((await ctx.params).id));
  const pdf = row?.ticket_file ? readTicketPdf(row.ticket_file) : null;
  if (!row || !pdf) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="ticket-${row.reference}.pdf"`, "Cache-Control": "private, no-store" },
  });
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return new NextResponse("Unauthorized", { status: 401 });
  const id = Number((await ctx.params).id);
  const row = getRequest(id);
  const wantsJson = new URL(req.url).searchParams.get("json") === "1";
  const back = (q: string) => wantsJson ? NextResponse.json({ result: q.replace(/^ticket=/, "") }) : NextResponse.redirect(new URL(`/admin/requests/${id}?${q}`, req.headers.get("x-forwarded-host") ? `https://${req.headers.get("x-forwarded-host")}` : req.url), 303);
  if (!row) return new NextResponse("Not found", { status: 404 });

  const file = (await req.formData()).get("ticket");
  if (!(file instanceof File)) return back("ticket=invalid");
  const name = saveTicketPdf(row.reference, Buffer.from(await file.arrayBuffer()));
  if (!name) return back("ticket=invalid");
  setTicketFile(id, name);
  return back("ticket=saved");
}
