import type {Metadata} from "next";
import {notFound} from "next/navigation";
import configuration from "@/configuration";
import Room from "@/app/components/Room/Room";

export const metadata: Metadata = {
    title: "Aniwheel room",
    description: "Join the room and spin the wheel together!",
    robots: {index: false},
};

export default async function RoomPage({params}: { params: Promise<{ code: string }> }) {
    if (!configuration.enableRooms) notFound();
    const {code} = await params;

    return <Room code={code === 'new' ? null : code.toUpperCase()}/>;
}
