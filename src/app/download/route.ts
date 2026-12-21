import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.redirect(
    "https://github.com/nightforgeio/wake-rush/archive/refs/heads/main.zip",
    302
  );
}
