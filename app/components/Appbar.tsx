"use client"
import { signIn, signOut, useSession } from "next-auth/react";
import { Button } from "@/components/ui/button"
import { Music } from "lucide-react"
export function Appbar() {
    const sesstion = useSession();
    return <div>
        <header className="border-b border-border bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
              <Music className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-display font-bold text-gray-900">Muzik</span>
          </div>
          <div className="flex items-center gap-3">
            {/* Todo: Add profile picture */}
            {/* {
                sesstion?.data?.user ? (<div>
                    <Button variant="ghost" className="text-gray-600 hover:text-gray-900" onClick={() => signOut()}>
                    Sign Out
                        </Button>
                </div>)  : (
                    <div>
                        <img/>
                    </div>
                )
                
            } */}
            {   
                !sesstion?.data?.user ?
                (<Button className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white" onClick={() => signIn()}>
                    Sign In
                </Button>) : 
                (
                    <Button variant="ghost" className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white" onClick={() => signOut()}>
                    Sign Out
                </Button>
                )
            }
              
            
          </div>
        </div>
      </header>
    </div>
}