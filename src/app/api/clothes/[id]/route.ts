import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { deleteClothing, updateClothing } from "@/lib/storage";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }
  try {
    const { id } = await context.params;
    const patch = await req.json();
    const updated = await updateClothing(id, patch);
    if (!updated) {
      return NextResponse.json(
        { error: "의류를 찾을 수 없습니다." },
        { status: 404 }
      );
    }
    return NextResponse.json({ item: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "수정 실패";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }
  try {
    const { id } = await context.params;
    const ok = await deleteClothing(id);
    if (!ok) {
      return NextResponse.json(
        { error: "의류를 찾을 수 없습니다." },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "삭제 실패";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
