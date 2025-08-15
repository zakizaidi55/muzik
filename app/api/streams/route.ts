import { NextRequest, NextResponse } from "next/server";
import {z} from "zod";
import {prismaClient} from "../../lib/db"
import { GetVideoDetails } from "youtube-search-api";

const YT_REGEX = /^(?:(?:https?:)?\/\/)?(?:www\.)?(?:m\.)?(?:youtu(?:be)?\.com\/(?:v\/|embed\/|watch(?:\/|\?v=))|youtu\.be\/)((?:\w|-){11})(?:\S+)?$/;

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
        console.log(extractedID);
        const res = await GetVideoDetails(extractedID);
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
            message:"Added stream",
            id:stream.id,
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
    const creatorId = req.nextUrl.searchParams.get("creatorId");
    const streams = await prismaClient.stream.findMany({
        where: {
            UserId: creatorId ?? "",
        }
    })

    return NextResponse.json({
        streams
    })
}