"use client"
import { useEffect, useState } from 'react'
import { Button } from "@/components/ui/button" 
import { Input } from "@/components/ui/input" 
import { Card, CardContent } from "@/components/ui/card" 
import {ThumbsUp, ThumbsDown, Play, Share2, Key } from "lucide-react"
import { toast, ToastContainer } from 'react-toastify' 
import 'react-toastify/dist/ReactToastify.css'
import { signOut } from 'next-auth/react'
import LiteYouTubeEmbed from "react-lite-youtube-embed";
import 'react-lite-youtube-embed/dist/LiteYouTubeEmbed.css'
import { YT_REGEX } from '../lib/utils'


interface Video{
    "id": string, 
    "type": string, 
    "url": string, 
    "extractedId":string,
    "title":string,
    "smallImg":string,
    "bigImg" : string,
    "active":boolean,
    "userId":string,
    "upvotes" :number,
    "haveUpvoted":boolean
}

const REFRESH_INTERVAL_MS = 10 * 1000;


export default function StreamComp({creatorId} : {creatorId:string}) {
    const [inputLink, setInputLink] = useState('');
    const [queue, setQueue] = useState<Video[]>([])
    const [loading, setLoading] = useState(false);
    async function refreshStreams() {
        const res = await fetch( `/api/streams/?creatorId=${creatorId}`);
        const json = await res.json();
        setQueue(json.streams.sort((a:any, b:any) => a.upvotes < b.upvotes ? 1 : -1) );
    }

    const [currentVideos, setCurrentVideos] = useState<Video | null>(null)
    useEffect(()=> {
        refreshStreams();
        const interval = setInterval(() => {
        refreshStreams();      
        }, REFRESH_INTERVAL_MS)

    },[])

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
        setQueue([...queue, await res.json()]);
        setLoading(false);
        setInputLink('');
    }

    const handleVote = (id:string, isUpvote: boolean) => {
        console.log("printing id " ,id);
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

    const playNext = () => {
        if(queue.length > 0) {
            // @ts-ignore
            setCurrentVideos[queue[0]];
            setQueue(queue.slice(1));
        }
    }

    const handleShare = () => {
        const sharableLink = `${window.location.hostname}/creator/${creatorId}`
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
    <div className='flex flex-col min-h-screen bg-black text-gray-200 overflow-x-hidden overflow-y-hidden'>
        <div className='max-w-4xl mx-auto p-4 space-y-6 w-full'>
            <div className='flex justify-between items-center'>
                <h1 className='text-3xl font-bold text-white'>Song Voting Queue</h1>
                <div className='flex gap-2'>
                    <Button onClick={handleShare} className='bg-purple-700 hover:bg-purple-800 text-white cursor-pointer '>
                        <Share2 className='mr-2 h-4 w-4'/> Share
                    </Button>

                    <Button className='bg-purple-700 hover:bg-purple-800 text-white' onClick={()=>signOut()}>
                        Signout
                    </Button>
                </div>
                
            </div>
        <form onSubmit={handleSubmit} className='space-y-2'>
            <Input
                type="text"
                placeholder='Paste your youtube link here'
                value={inputLink}
                onChange={(e) => setInputLink(e.target.value)}
                className='bg-gray-900 text-white border-gray-700 placeholder-gray-500'
            />
            <Button disabled={loading}
            type='submit' className='w-full bg-purple-700 hover:bg-purple-800 text-white'>{loading ? "Loading...." :"Add to Queue"}</Button>
        </form>
        
        {
            inputLink && inputLink.match(YT_REGEX) && !loading && (
                <Card className='bg-gray-900 border-gray-800'>
                    <CardContent className='p-4'>
                        <LiteYouTubeEmbed title = "" id={inputLink.split("?v=")[1]}/>
                        <p className='mt-2 text-center text-gray-400'>Video Preview</p>
                    </CardContent>
                </Card>
            )
        }

        <div className='space-y-4'>
            <h2 className='text-2xl font-bold text-white'>Now Playing</h2>
            <Card className='bg-gray-900 border-gray-800'>
                <CardContent className='p-4'>
                    {
                    currentVideos ? (
                        <>
                            <img
                                src="/placeholder.svg?heigh-360&width=640"
                                alt='Current video'
                                className='w-full h-72 object-cover rounded'
                            />
                            <p className='mt-2 text-center font-semibold text-white'>{currentVideos.title}</p>
                        </>
                    ) : (
                        <p className='text-center py-8 text-gray-400'>No Video Playing</p>
                    )
                    }
                </CardContent>
            </Card>
            <Button className='w-full bg-purple-700 hover:bg-purple-800 text-white' onClick={playNext}>
                <Play/> Play Next
            </Button>
        </div>
        <div className='space-y-4'>
            <h2 className='text-2xl font-bold text-white'> Upcoming songs</h2> 
                {
                    queue.map(video => (
                        <Card key={video.id} className='bg-gray-900 border-green-800'>
                            <CardContent className='p-4 flex items-center space-x-7 '>
                                <img
                                    src={video.smallImg}
                                    alt={`Thumbnail for ${video.title}`}
                                    className='w-30 h-20 object-cover rounded' 
                                />
                                <div className='flex-grow'>
                                    <h3 className='font-semibold text-white'>{video.title}</h3>
                                    <div className='flex items-center space-x-2 mt-2'>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleVote(video.id, video.upvotes ? false: true)}
                                            className='flex items-center space-x-1 bg-gray-800 text-white border-gray-700 hover:bg-gray-700'>
                                                {video.haveUpvoted ? (<ThumbsDown/>) : (<ThumbsUp/>)}
                                                <span>{video.upvotes}</span>
                                        </Button>
                                        
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    )
                        
                    )
                }
            
        </div>
        </div>



        <ToastContainer
        position='top-right'
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme='dark'
        />
    </div>)

}

