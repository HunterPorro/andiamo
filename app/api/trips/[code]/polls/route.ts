import { castVote, createPoll } from "@/lib/store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req: Request, { params }: { params: { code: string } }) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || "");
  if (action === "vote") {
    const bundle = await castVote(params.code, String(body.pollId || ""), String(body.memberId || ""), String(body.optionId || ""));
    if (!bundle) return Response.json({ error: "Could not save that vote." }, { status: 400 });
    return Response.json(bundle);
  }
  const options = Array.isArray(body.options) ? body.options.map(String) : [];
  const bundle = await createPoll(params.code, { question: body.question, options, deadline: body.deadline, memberId: body.memberId });
  if (!bundle) return Response.json({ error: "A poll needs a question and two choices." }, { status: 400 });
  return Response.json(bundle);
}
