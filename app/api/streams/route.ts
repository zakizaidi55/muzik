import { NextRequest, NextResponse } from "next/server";
import {z} from "zod";
import {prismaClient} from "../../lib/db"
import { GetVideoDetails } from "youtube-search-api";
import { YT_REGEX } from "@/app/lib/utils";
import { getServerSession } from "next-auth";


const CreateStreamSchema = z.object({
    creatorId:z.string(),
    url:z.string()
})

export async function POST(req:NextRequest) {
    try {
        const data = CreateStreamSchema.parse(await req.json());
        const isYT = data.url.match(YT_REGEX);
        if(!isYT) {
            return NextResponse.json({
                message:"Wrong URL format"
        },  {
            status:411
        })
        }
        // url is of yt
        const extractedID = data.url.split("?v=")[1];
        const res = await GetVideoDetails(extractedID)
        console.log("res ", res);
        const thumbnails = res.thumbnail.thumbnails;
        thumbnails.sort((a:{width:number},b:{width:number}) => a.width < b.width ? -1: 1)
        const stream = await prismaClient.stream.create({
            data : {
                UserId:data.creatorId,
                url:data.url,
                extractedID,
                type:"Youtube",
                title:res.title ?? "Can't find title",
                smallImg:(thumbnails.length > 1 ? thumbnails[thumbnails.length-2].url : thumbnails[thumbnails.length-1].url) ?? "",
                bigImg:thumbnails[thumbnails.length-1].url ?? "" ,
            }
        })

        return NextResponse.json({
            ...stream,
            hasUpvoted:false,
            upvotes:0
        })
    } catch(e)  {
        console.error(e)
        return NextResponse.json({
            message:"Error while adding a stream",
        }, {
            status:411
        })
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

    const streams = await prismaClient.stream.findMany({
        where: {
            UserId: creatorId ?? ""
        },include : {
            _count: {
                select : {
                    upvotes:true
                }
            },
            upvotes:{
                where: {
                    userId:user?.id,
                }  
                
            }
        }
    })


    return NextResponse.json({
        streams: streams.map(({_count, ...rest}) => ({
            ...rest,
            upvotes:_count.upvotes ,
            haveUpvoted  : rest.upvotes.length ? true : false
        }))
    })
}