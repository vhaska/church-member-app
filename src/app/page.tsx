import { redirect } from "next/navigation";
/** Route the portal entry point through the dashboard's account check. */
export default function Home() { redirect("/dashboard"); }
