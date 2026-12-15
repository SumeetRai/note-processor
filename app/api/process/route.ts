import { NextResponse } from "next/server";
import { processText, Format } from "@/lib/format";

export async function POST(req: Request) {
  const body = await req.json();
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const format = body.format as Format;

  await new Promise((resolve) => setTimeout(resolve, 1500));

  if (text.includes("ERROR")) {
    return NextResponse.json({ error: "Simulated server error" }, { status: 500 });
  }

  const output = processText(text, format);
  return NextResponse.json(output);
}
