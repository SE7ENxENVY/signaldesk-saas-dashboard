import type { Metadata } from "next";
import { AssistantPage } from "@/components/assistant";
export const metadata: Metadata = { title: "AI assistant" };
export default function Page() { return <AssistantPage />; }
