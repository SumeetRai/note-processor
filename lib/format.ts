export type Format = "action-items" | "summary" | "email";

export type Output =
  | { format: "action-items"; result: { items: string[] } }
  | { format: "summary"; result: { summary: string; keyPoints: string[] } }
  | { format: "email"; result: { subject: string; body: string } };

const ACTION_WORDS =
  /\b(will|need to|needs to|should|must|follow up|follow-up|deadline|action|please|send|schedule|by \w+day|by eod|by end of)\b/i;

function splitSentences(text: string): string[] {
  const sentences = text
    .split(/\n+/)
    .map((line) => line.replace(/^\s*([-*•]|\d+[.)])\s+/, "").trim())
    .flatMap((line) => line.split(/(?<=[.!?])\s+/))
    .map((s) => s.trim())
    .filter((s) => s.length > 8);

  if (sentences.length === 0) return [text.trim()];
  return sentences;
}

function shorten(str: string, max: number): string {
  const clean = str.replace(/[.!?]+$/, "");
  return clean.length > max ? clean.slice(0, max - 3).trimEnd() + "..." : clean;
}

function getActionItems(sentences: string[]) {
  const matches = sentences.filter((s) => ACTION_WORDS.test(s));
  const items = matches.length > 0 ? matches : sentences.slice(0, 3);
  return { items: items.slice(0, 8) };
}

function getSummary(sentences: string[]) {
  const summary =
    sentences.slice(0, 2).join(" ") +
    ` (${sentences.length} points covered in total)`;
  return { summary, keyPoints: sentences.slice(2, 6) };
}

function getEmail(sentences: string[]) {
  const subject = "Follow-up: " + shorten(sentences[0], 60);
  const points = sentences
    .slice(0, 5)
    .map((s) => `- ${s}`)
    .join("\n");

  const body = `Hi,

Thanks for your time earlier. Here is a quick recap of what we discussed:

${points}

Let me know if I missed anything or if you have questions.

Best regards`;

  return { subject, body };
}

export function processText(text: string, format: Format): Output {
  const sentences = splitSentences(text);

  switch (format) {
    case "action-items":
      return { format, result: getActionItems(sentences) };
    case "summary":
      return { format, result: getSummary(sentences) };
    case "email":
      return { format, result: getEmail(sentences) };
  }
}