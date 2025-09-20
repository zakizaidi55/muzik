"use client"
import { useEffect, useRef, useState } from 'react'
import { Button } from "@/components/ui/button" 
import { Input } from "@/components/ui/input" 
import { Card, CardContent } from "@/components/ui/card" 
import {ChevronUp, ChevronDown, Play, Share2 } from "lucide-react"
import { toast, ToastContainer } from 'react-toastify' 
import 'react-toastify/dist/ReactToastify.css'
import { signIn, signOut, useSession } from 'next-auth/react'
import LiteYouTubeEmbed from "react-lite-youtube-embed";
import 'react-lite-youtube-embed/dist/LiteYouTubeEmbed.css'
import { YT_REGEX } from '../lib/utils'
// @ts-ignore
import YouTubePlayer from 'youtube-player';

interface Video{
    "id": string, 
    "type": string, 
    "url": string, 
    "extractedID":string,
    "title":string,
    "smallImg":string,
    "bigImg" : string,
    "active":boolean,
    "userId":string,
    "upvotes" :number,
    "haveUpvoted":boolean
}

const REFRESH_INTERVAL_MS = 10 * 1000;


export default function StreamComp({creatorId, playVideo=false} : {creatorId:string; playVideo:boolean}) {
    const session = useSession();
    const [inputLink, setInputLink] = useState('');
    const [queue, setQueue] = useState<Video[]>([])
    const [loading, setLoading] = useState(false);
    const [playVideoLoading, setPlayVideoLoading] = useState(false);
    const [currentVideos, setCurrentVideos] = useState<Video | null>()
    const videoPlayerRef = useRef<HTMLDivElement | null>(null);

    async function refreshStreams() {
        try {
            const res = await fetch( `/api/streams/?creatorId=${creatorId}`);
            const response = await res.json();
            setQueue(response.streams.sort((a:any, b:any) => a.upvotes < b.upvotes ? 1 : -1) );
            setCurrentVideos(video => {
                if(video?.id === response?.activeStream?.stream) {
                    return video
                }
                else    
                    return response?.activeStream?.stream
            });
        } catch(e) {
            console.log("Error in fetching")
            console.error(e);
        }
    }

    useEffect(()=> {
        refreshStreams();
        const interval = setInterval(() => {
            refreshStreams();      
        }, REFRESH_INTERVAL_MS)

    },[])

    useEffect(() => {
        if (!videoPlayerRef.current || !currentVideos?.extractedID) return;

        const player = YouTubePlayer(videoPlayerRef.current);

        player.loadVideoById(currentVideos.extractedID);
        player.playVideo();
        function eventHandler(event:any) {
            if(event.data === 0) {
                playNext();
            }
        }
        player.on('stateChange', eventHandler)

        return () => {
            player.off('stateChange', eventHandler);
            player.destroy();
        };
    }, [currentVideos, videoPlayerRef])

    const handleSubmit = async(e:React.FormEvent) => {
        setLoading(true);
        e.preventDefault();
        const res = await fetch("/api/streams", {
            method:"POST",
            body:JSON.stringify({
                creatorId,
                url: inputLink,
            })
        })
        console.log("res", res);
        setQueue([...queue, await res.json()]);
        setLoading(false);
        setInputLink('');
    }

    const handleVote = (id:string, isUpvote: boolean) => {
        console.log("printing id", id, " isUpvoted", isUpvote);
        setQueue(queue.map(video => video.id === id ? { 
            ...video,
            upvotes: isUpvote ? video.upvotes+1 : video.upvotes-1,
            haveUpvoted:!video.haveUpvoted,
        } : video).sort((a,b) => (b.upvotes) - (a.upvotes))
    )
        fetch(`/api/streams/${isUpvote ?"upvote" : "downvote" }`, {
            method:"POST",
            body: JSON.stringify({streamId:id})
        })
    }

    const playNext = async () => {
        if(queue.length > 0) {
            try {
                setPlayVideoLoading(true);
                const data = await fetch(`/api/streams/next`, {
                    method:"GET",
                })
                const json = await data.json();
                // @ts-ignore
                setCurrentVideos(json.stream);
                setQueue(q => q.filter(x=>x.id != json.stream?.id))

            } catch(e) {
                console.log('Error while playing video', e);
            }

            setPlayVideoLoading(false)
        }
    }

    const handleShare = () => {
        const sharableLink = `${window.location.hostname}:3000/creator/${creatorId}`
        navigator.clipboard.writeText(sharableLink).then(() => {
            toast.success('Link Copied to clipboard', {
                position:"top-right",
                autoClose:3000,
                hideProgressBar:false,
                closeOnClick:true,
                pauseOnHover:true,
                draggable:true,
                progress:undefined,
            })
        }, (err) => {
            console.error('could not copy text ', err);
            toast.error('Failed to copy link, please try again', {
                position:"top-right",
                autoClose:3000,
                hideProgressBar:false,
                closeOnClick:true,
                pauseOnHover:true,
                draggable:true,
                progress:undefined,
            })
        }
    )
    }

    return (
    <div className="flex flex-col min-h-screen bg-black text-gray-200 overflow-x-hidden overflow-y-hidden">
        <div className="max-w-7xl mx-auto p-6 space-y-6 w-full">
        
        {/* Header */}
        <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-white">Song Voting Queue</h1>
            <div className="flex gap-2">
            <Button onClick={handleShare} className="bg-purple-700 hover:bg-purple-800 text-white cursor-pointer ">
                <Share2 className="mr-2 h-4 w-4"/> Share
            </Button>
            {
                !session?.data?.user ?
                (<Button className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white" onClick={() => signIn()}>
                Sign In
                </Button>) : 
                (<Button variant="ghost" className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white" onClick={() => signOut({ callbackUrl: "/" })}>
                Sign Out
                </Button>)
            }
            </div>
        </div>

        {/* Two-column layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* LEFT: Input + Upcoming */}
            <div className="space-y-6">
            {/* Input form */}
            <form onSubmit={handleSubmit} className="space-y-2">
                <Input
                type="text"
                placeholder="Paste your youtube link here"
                value={inputLink}
                onChange={(e) => setInputLink(e.target.value)}
                className="bg-gray-900 text-white border-gray-700 placeholder-gray-500"
                />
                <Button disabled={loading} type="submit" className="w-full bg-purple-700 hover:bg-purple-800 text-white">
                {loading ? "Loading...." :"Add to Queue"}
                </Button>
            </form>

            {/* Preview */}
            {
                inputLink && inputLink.match(YT_REGEX) && !loading && (
                <Card className="bg-gray-900 border-gray-800">
                    <CardContent className="p-4">
                    <LiteYouTubeEmbed title="" id={inputLink.split("?v=")[1]}/>
                    <p className="mt-2 text-center text-gray-400">Video Preview</p>
                    </CardContent>
                </Card>
                )
            }

            {/* Upcoming Songs */}
            <div className="space-y-4">
                <h2 className="text-2xl font-bold text-white">Upcoming Songs</h2> 
                {
                queue.map(video => (
                    <Card key={video.id} className="bg-gray-900 border-green-800">
                    <CardContent className="p-4 flex items-center space-x-7 ">
                        <img
                        src={video.smallImg}
                        alt={`Thumbnail for ${video.title}`}
                        className="w-30 h-20 object-cover rounded" 
                        />
                        <div className="flex-grow">
                        <h3 className="font-semibold text-white">{video.title}</h3>
                        <div className="flex items-center space-x-2 mt-2">
                            <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleVote(video.id, video.upvotes ? false: true)}
                            className="flex items-center space-x-1 bg-gray-800 text-white border-gray-700 hover:bg-gray-700">
                                {video.haveUpvoted ? (<ChevronDown/>) : (<ChevronUp/>)}
                                <span>{video.upvotes}</span>
                            </Button>
                        </div>
                        </div>
                    </CardContent>
                    </Card>
                ))
                }
            </div>
            </div>

            {/* RIGHT: Now Playing */}
            <div className="space-y-4">
            <h2 className="text-2xl font-bold text-white">Now Playing</h2>
            <Card className="bg-gray-900 border-gray-800">
                <CardContent className="p-4">
                {
                    currentVideos ? (
                    <>
                        {playVideo ? 
                        (<iframe height="350" width="100%" src={`https://www.youtube.com/embed/${currentVideos.extractedID}?autoplay=1`} allow="autoplay"></iframe>) : 
                        (<>
                            <img src={currentVideos.bigImg} alt="Current video" className="w-full h-72 object-cover rounded"/>
                            <p className="mt-2 text-center font-semibold text-white">{currentVideos.title}</p>
                        </>)
                        }
                    </>
                    ) : (
                    <p className="text-center py-8 text-gray-400">No Video Playing</p>
                    )
                }
                </CardContent>
            </Card>
            { playVideo && <Button disabled={playVideoLoading} className="w-full bg-purple-700 hover:bg-purple-800 text-white" onClick={playNext}>
                <Play/> {playVideoLoading ? "Loading..." : "Play Next"}
                </Button>
            }
            </div>
        </div>
        </div>

        {/* Toast */}
        <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="dark"
        />
    </div>
)


}
