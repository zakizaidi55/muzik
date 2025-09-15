"use client"

import StreamComp from "../components/StreamComp"

const creatorId = "8a94d98c-477b-4127-b34c-fea546f3844e";
export default function dashboard() {
    return <div>
        <StreamComp creatorId = {creatorId} playVideo = {true}/>
    </div>
}

