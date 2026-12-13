import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, requireSession } from "@/lib/api-auth";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const all = searchParams.get("all") === "true";

    if (all) {
      const authResult = await requireSession();
      if (authResult instanceof NextResponse) return authResult;
      const permError = await requirePermission(
        authResult.session,
        "testimonies:read"
      );
      if (permError) return permError;

      const testimonies = await prisma.testimony.findMany({
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json({ success: true, data: testimonies });
    }

    const testimonies = await prisma.testimony.findMany({
      where: { approved: true },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        authorName: true,
        authorAge: true,
        description: true,
        descriptionFil: true,
        content: true,
        contentFil: true,
        imageUrl: true,
        approved: true,
        createdAt: true,
      },
    });
    return NextResponse.json({ success: true, data: testimonies });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Failed to fetch testimonies" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { authorName, authorAge, description, descriptionFil, content, contentFil, imageUrl, contactEmail, contactPhone } = body;

    if (!authorName || !content) {
      return NextResponse.json(
        { success: false, error: "Author name and content are required" },
        { status: 400 }
      );
    }

    const testimony = await prisma.testimony.create({
      data: {
        authorName,
        authorAge,
        description: description || null,
        descriptionFil: descriptionFil || null,
        content,
        contentFil: contentFil || null,
        imageUrl: imageUrl || null,
        contactEmail: contactEmail || null,
        contactPhone: contactPhone || null,
      },
    });

    return NextResponse.json({ success: true, data: testimony }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Failed to create testimony" },
      { status: 500 }
    );
  }
}
