"use client"
import { useEffect, useRef, useState } from 'react'
import { Button } from "@/components/ui/button" 
import { Input } from "@/components/ui/input" 
import { Card, CardContent } from "@/components/ui/card" 
import { ChevronUp, ChevronDown, Play, Share2 } from "lucide-react"
import { toast, ToastContainer } from 'react-toastify' 
import 'react-toastify/dist/ReactToastify.css'
import { signIn, signOut, useSession } from 'next-auth/react'
import LiteYouTubeEmbed from "react-lite-youtube-embed";
import 'react-lite-youtube-embed/dist/LiteYouTubeEmbed.css'
import { YT_REGEX } from '../lib/utils'
// @ts-ignore
import YouTubePlayer from 'youtube-player';

interface Video {
  id: string;
  type: string;
  url: string;
  extractedID: string;
  title: string;
  smallImg: string;
  bigImg: string;
  active: boolean;
  userId: string;
  upvotes: number;
  haveUpvoted: boolean;
}

export default function StreamComp({ creatorId, playVideo = false }: { creatorId: string; playVideo: boolean }) {
  const session = useSession();
  const [inputLink, setInputLink] = useState('');
  const [queue, setQueue] = useState<Video[]>([]);
  const [loading, setLoading] = useState(false);
  const [playVideoLoading, setPlayVideoLoading] = useState(false);
  const [currentVideos, setCurrentVideos] = useState<Video | null>(null);
  const videoPlayerRef = useRef<HTMLDivElement | null>(null);

  async function refreshStreams() {
    try {
      const res = await fetch(`/api/streams/?creatorId=${creatorId}`);
      const response = await res.json();
      setQueue(response.streams.sort((a: any, b: any) => (b.upvotes) - (a.upvotes)));
      setCurrentVideos(video => {
        if (video?.id === response?.activeStream?.stream?.id) {
          return video;
        } else {
          return response?.activeStream?.stream || null;
        }
      });
    } catch (e) {
      console.error("Error in fetching", e);
    }
  }

  // Initial load only
  useEffect(() => {
    refreshStreams();
  }, []);

  // ✅ Handle video playback
  useEffect(() => {
    if (!videoPlayerRef.current || !currentVideos?.extractedID) return;

    const player = YouTubePlayer(videoPlayerRef.current);
    player.loadVideoById(currentVideos.extractedID);
    player.playVideo();

    function eventHandler(event: any) {
      if (event.data === 0) {
        playNext();
      }
    }
    player.on('stateChange', eventHandler);

    return () => {
      player.off('stateChange', eventHandler);
      player.destroy();
    };
  }, [currentVideos, videoPlayerRef]);

  // Add to Queue
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const res = await fetch("/api/streams", {
      method: "POST",
      body: JSON.stringify({
        creatorId,
        url: inputLink,
      }),
    });

    const newVideo = await res.json();
    setQueue(prev => [...prev, newVideo]);
    setInputLink('');
    setLoading(false);

    await refreshStreams(); // refresh immediately
  };

  // ✅ Handle Vote
  const handleVote = async (id: string, isUpvote: boolean) => {
    setQueue(queue.map(video =>
      video.id === id ? {
        ...video,
        upvotes: isUpvote ? video.upvotes + 1 : video.upvotes - 1,
        haveUpvoted: !video.haveUpvoted,
      } : video
    ).sort((a, b) => b.upvotes - a.upvotes));

    await fetch(`/api/streams/${isUpvote ? "upvote" : "downvote"}`, {
      method: "POST",
      body: JSON.stringify({ streamId: id }),
    });

    await refreshStreams(); // keep it synced
  };

  //Play next video
  const playNext = async () => {
    if (queue.length > 0) {
      try {
        setPlayVideoLoading(true);
        const data = await fetch(`/api/streams/next`, { method: "GET" });
        const json = await data.json();

        setCurrentVideos(json.stream);
        setQueue(q => q.filter(x => x.id !== json.stream?.id));

        await refreshStreams(); //  refresh immediately
      } catch (e) {
        console.error('Error while playing video', e);
      } finally {
        setPlayVideoLoading(false);
      }
    }
  };

  const handleShare = () => {
    const sharableLink = `${window.location.origin}/creator/${creatorId}`;
    navigator.clipboard.writeText(sharableLink).then(() => {
      toast.success('Link Copied to clipboard');
    }, (err) => {
      console.error('could not copy text ', err);
      toast.error('Failed to copy link, please try again');
    });
  };

  return (
    <div className="flex flex-col min-h-screen bg-black text-gray-200 overflow-x-hidden overflow-y-hidden">
      <div className="max-w-7xl mx-auto p-6 space-y-6 w-full">
        {/* Header */}
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-white">Song Voting Queue</h1>
          <div className="flex gap-2">
            <Button onClick={handleShare} className="bg-purple-700 hover:bg-purple-800 text-white">
              <Share2 className="mr-2 h-4 w-4" /> Share
            </Button>
            {
              !session?.data?.user ?
                (<Button onClick={() => signIn()} className="bg-gradient-to-r from-purple-500 to-pink-500 text-white">
                  Sign In
                </Button>) :
                (<Button onClick={() => signOut({ callbackUrl: "/" })} className="bg-gradient-to-r from-purple-500 to-pink-500 text-white">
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
                placeholder="Paste your YouTube link here"
                value={inputLink}
                onChange={(e) => setInputLink(e.target.value)}
                className="bg-gray-900 text-white border-gray-700 placeholder-gray-500"
              />
              <Button disabled={loading} type="submit" className="w-full bg-purple-700 hover:bg-purple-800 text-white">
                {loading ? "Loading..." : "Add to Queue"}
              </Button>
            </form>

            {/* Preview */}
            {inputLink && inputLink.match(YT_REGEX) && !loading && (
              <Card className="bg-gray-900 border-gray-800">
                <CardContent className="p-4">
                  <LiteYouTubeEmbed title="" id={inputLink.split("?v=")[1]} />
                  <p className="mt-2 text-center text-gray-400">Video Preview</p>
                </CardContent>
              </Card>
            )}

            {/* Upcoming Songs */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-white">Upcoming Songs</h2>
              {queue.map(video => (
                <Card key={video.id} className="bg-gray-900 border-green-800">
                  <CardContent className="p-4 flex items-center space-x-7">
                    <img src={video.smallImg} alt={`Thumbnail for ${video.title}`} className="w-30 h-20 object-cover rounded" />
                    <div className="flex-grow">
                      <h3 className="font-semibold text-white">{video.title}</h3>
                      <div className="flex items-center space-x-2 mt-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleVote(video.id, !video.haveUpvoted)}
                          className="flex items-center space-x-1 bg-gray-800 text-white border-gray-700 hover:bg-gray-700">
                          {video.haveUpvoted ? (<ChevronDown />) : (<ChevronUp />)}
                          <span>{video.upvotes}</span>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* RIGHT: Now Playing */}
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-white">Now Playing</h2>
            <Card className="bg-gray-900 border-gray-800">
              <CardContent className="p-4">
                {currentVideos ? (
                  <>
                    {playVideo ?
                      (<iframe height="350" width="100%" src={`https://www.youtube.com/embed/${currentVideos.extractedID}?autoplay=1`} allow="autoplay"></iframe>) :
                      (<>
                        <img src={currentVideos.bigImg} alt="Current video" className="w-full h-72 object-cover rounded" />
                        <p className="mt-2 text-center font-semibold text-white">{currentVideos.title}</p>
                      </>)
                    }
                  </>
                ) : (
                  <p className="text-center py-8 text-gray-400">No Video Playing</p>
                )}
              </CardContent>
            </Card>
            {playVideo && (
              <Button disabled={playVideoLoading} onClick={playNext} className="w-full bg-purple-700 hover:bg-purple-800 text-white">
                <Play /> {playVideoLoading ? "Loading..." : "Play Next"}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Toast */}
      <ToastContainer position="top-right" autoClose={3000} theme="dark" />
    </div>
  );
}
