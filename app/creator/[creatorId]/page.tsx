import StreamComp from "@/app/components/StreamComp"



export default function({
    params: {
        creatorId
    }
} : {
    params : {
        creatorId:string
    }
}) {
    return <div>
        <StreamComp creatorId={creatorId}/>
    </div>
}