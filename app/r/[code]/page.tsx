import type {Metadata} from "next";
import {notFound} from "next/navigation";
import configuration from "@/configuration";
import Footer from "@/app/components/Footer";
import Room from "@/app/components/Room/Room";

export const metadata: Metadata = {
    title: "Aniwheel room",
    description: "Join the room and spin the wheel together!",
    robots: {index: false},
};

export default async function RoomPage({params}: { params: Promise<{ code: string }> }) {
    if (!configuration.enableRooms) notFound();
    const {code} = await params;

    return (
        <div className="flex flex-col min-h-screen">
            <div className="flex flex-col flex-grow items-center bg-gray-900 text-white p-4 sm:p-10 lg:p-20">
                <main className="w-full max-w-screen-2xl flex flex-col gap-8">
                    <Room code={code === 'new' ? null : code.toUpperCase()}/>
                </main>
            </div>
            <Footer/>
        </div>
    );
}
