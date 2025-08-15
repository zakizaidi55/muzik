"use client"
import { signIn, signOut, useSession } from "next-auth/react";

export function Appbar() {
    const sesstion = useSession();
    return <div>
        <div className="flex justify-between">
            <div className="text-black">
                Muzik
            </div>
            <div>
                {sesstion?.data?.user && <button className="'m-2 p-2 bg-blue-400" onClick={() => signOut()}>Sign Out</button>}
                {!sesstion?.data?.user && <button className="'m-2 p-2 bg-blue-400" onClick={() => signIn()}>Sign in</button>}
            </div>
        </div>
    </div>
}
