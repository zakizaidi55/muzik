import { prismaClient } from "@/app/lib/db";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await getServerSession();

  const user = await prismaClient.user.findFirst({
    where: {
      email: session?.user?.email ?? "",
    },
  });

  if (!user) {
    return NextResponse.json(
      { message: "Unauthorised" },
      { status: 403 }
    );
  }

  try {
    const mostUpvotedStream = await prismaClient.stream.findFirst({
      where: {
        UserId: user.id,
        played: false,
    },
     orderBy: {
        upvotes: {
            _count: "desc",
        },
    },
    });

    if (!mostUpvotedStream) {
      return NextResponse.json(
        { message: "No streams available" },
        { status: 404 }
      );
    }

    await Promise.all([
      prismaClient.currentStream.upsert({
        where: {
          userId: user.id,
        },
        update: {
          streamId: mostUpvotedStream.id,
        },
        create: {
          userId: user.id,
          streamId: mostUpvotedStream.id,
        },
      }),
      prismaClient.stream.update({
        where: {
          id: mostUpvotedStream.id,
        },
        data: {
          played: true,
          playedTs: new Date(),
        },
      }),
    ]);

    return NextResponse.json({ stream: mostUpvotedStream }, { status: 200 });
  } catch (e) {
    console.error("Error in current stream:", e);
    return NextResponse.json(
      { message: "Error in current stream" },
      { status: 501 }
    );
  }
}
