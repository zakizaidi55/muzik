import StreamComp from "@/app/components/StreamComp";

export default async function Page(props: any) {
  const { creatorId } = props.params as { creatorId: string };

  return (
    <div>
      <StreamComp creatorId={creatorId} playVideo={true} />
    </div>
  );
}
