"use client"

import { useSession } from "next-auth/react";
import StreamComp from "../components/StreamComp";

export default function Dashboard() {
  const { data: session } = useSession();

  if (!session?.user) {
    return <p className="text-white">Please sign in</p>;
  }

  const creatorId = session.user.id;

  return (
    <div>
      <StreamComp creatorId={creatorId} playVideo={true} />
    </div>
  );
}