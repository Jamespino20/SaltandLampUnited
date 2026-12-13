import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession, requirePermission } from "@/lib/api-auth";
import { logAudit, AUDIT_ACTIONS } from "@/lib/audit";
import { auth } from "@/lib/auth";
import { hasPermissionDB } from "@/lib/permissions";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const testimony = await prisma.testimony.findUnique({ where: { id } });
    if (!testimony) {
      return NextResponse.json(
        { success: false, error: "Testimony not found" },
        { status: 404 }
      );
    }

    const session = await auth();
    const canReadAll = session?.user
      ? await hasPermissionDB(session.user.role, "testimonies:read")
      : false;

    if (!testimony.approved) {
      if (!session?.user) {
        return NextResponse.json(
          { success: false, error: "Unauthorized" },
          { status: 401 }
        );
      }
      if (!canReadAll) {
        return NextResponse.json(
          { success: false, error: "Forbidden" },
          { status: 403 }
        );
      }
    }

    if (!canReadAll) {
      const { contactEmail: _email, contactPhone: _phone, ...publicData } =
        testimony;
      void _email;
      void _phone;
      return NextResponse.json({ success: true, data: publicData });
    }

    return NextResponse.json({ success: true, data: testimony });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to fetch testimony" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireSession();
  if (authResult instanceof NextResponse) return authResult;

  const permError = await requirePermission(authResult.session, "testimonies:update");
  if (permError) return permError;

  const { id } = await params;
  try {
    const body = await request.json();
    const { authorName, authorAge, description, descriptionFil, content, contentFil, imageUrl, approved } = body;

    const testimony = await prisma.testimony.update({
      where: { id },
      data: {
        ...(authorName !== undefined && { authorName }),
        ...(authorAge !== undefined && { authorAge }),
        ...(description !== undefined && { description: description || null }),
        ...(descriptionFil !== undefined && { descriptionFil: descriptionFil || null }),
        ...(content !== undefined && { content }),
        ...(contentFil !== undefined && { contentFil: contentFil || null }),
        ...(imageUrl !== undefined && { imageUrl }),
        ...(approved !== undefined && { approved }),
      },
    });

    const auditAction = approved !== undefined
      ? (approved ? AUDIT_ACTIONS.APPROVE : AUDIT_ACTIONS.REJECT)
      : AUDIT_ACTIONS.UPDATE;

    await logAudit(authResult.session, {
      action: auditAction,
      targetTable: "testimony",
      targetId: id,
    }, request);

    return NextResponse.json({ success: true, data: testimony });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to update testimony" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireSession();
  if (authResult instanceof NextResponse) return authResult;

  const permError = await requirePermission(authResult.session, "testimonies:delete");
  if (permError) return permError;

  const { id } = await params;
  try {
    await prisma.testimony.delete({ where: { id } });
    await logAudit(authResult.session, {
      action: AUDIT_ACTIONS.DELETE,
      targetTable: "testimony",
      targetId: id,
    }, request);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to delete testimony" },
      { status: 500 }
    );
  }
}
