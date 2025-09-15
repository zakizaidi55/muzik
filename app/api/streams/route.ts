import { NextRequest, NextResponse } from "next/server";
import {z} from "zod";
import {prismaClient} from "../../lib/db"
import { GetVideoDetails } from "youtube-search-api";
import { YT_REGEX } from "@/app/lib/utils";
import { getServerSession } from "next-auth";

const MAX_QUEUE_LEN = 20;
const CreateStreamSchema = z.object({
    creatorId:z.string(),
    url:z.string()
})

export async function POST(req: NextRequest) {
  try {
    const data = CreateStreamSchema.parse(await req.json());
    const isYT = data.url.match(YT_REGEX);
    if (!isYT) {
      return NextResponse.json({ message: "Wrong URL format" }, { status: 411 });
    }

    const session = await getServerSession();
    const user = await prismaClient.user.findFirst({
      where: { email: session?.user?.email ?? "" },
    });

    if (!user) {
      return NextResponse.json({ message: "Unauthorised" }, { status: 403 });
    }

    const existingActiveStream = await prismaClient.stream.count({
      where: { UserId: data.creatorId },
    });

    if (existingActiveStream > MAX_QUEUE_LEN) {
      return NextResponse.json({ message: "Already at limit" }, { status: 411 });
    }

    const extractedID = data.url.split("?v=")[1];
    const res = await GetVideoDetails(extractedID);
    const thumbnails = res.thumbnail.thumbnails;
    thumbnails.sort((a: { width: number }, b: { width: number }) =>
      a.width < b.width ? -1 : 1
    );

    const stream = await prismaClient.stream.create({
      data: {
        UserId: data.creatorId,
        addedById: user.id,         
        url: data.url,
        extractedID,
        type: "Youtube",  
        title: res.title ?? "Can't find title",
        smallImg:
          (thumbnails.length > 1
            ? thumbnails[thumbnails.length - 2].url
            : thumbnails[thumbnails.length - 1].url) ?? "",
        bigImg: thumbnails[thumbnails.length - 1].url ?? "",
      },
    });

    return NextResponse.json({ ...stream, hasUpvoted: false, upvotes: 0 });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { message: "Error while adding a stream" },
      { status: 411 }
    );
  }
}


export async function GET(req:NextRequest) {
    const session = await getServerSession();
        const user = await prismaClient.user.findFirst({
            where: {
                email:session?.user?.email ?? "",
            }
        })
    const creatorId = req.nextUrl.searchParams.get("creatorId");
    if(!creatorId) {
        return NextResponse.json({
            message:"Unauthorised"
        }, {
            status:403
        })
    }
    try {
        const [streams, activeStream] = await Promise.all ([prismaClient.stream.findMany({
        where: {
            UserId: creatorId,
            played:false,
        },
        include : {
            _count: {
                select : {
                    upvotes:true
                }
            },
            upvotes:{
                where: {
                    userId:user?.id
                }  
            }
        }
            
        }), 
        prismaClient.currentStream.findFirst({
            where: {
                userId:creatorId
            }, 
            include : {
                stream:true
            }
        })])

        return NextResponse.json({
            streams: streams.map(({_count, ...rest}) => ({
                ...rest,
                upvotes:_count.upvotes ,
                haveUpvoted  : rest.upvotes.length ? true : false
            })),
            activeStream
        })
    } catch(e) {
        console.error(e);
        return NextResponse.json({
            message:"Error in fetching current stream"
        }, {
            status:511
        })
    }
    
}