import type { Metadata } from "next";
import { FEED_TYPES } from "@/lib/site";
import { homeGraph } from "@/lib/structured-data";
import HomeClient from "./components/HomeClient";
import JsonLd from "./components/JsonLd";

export const metadata: Metadata = {
  title: { absolute: "alex chen | software engineer at melius, previously google" },
  alternates: { canonical: "/", types: FEED_TYPES },
};

export default function Home() {
  return (
    <>
      <JsonLd data={homeGraph()} />
      <HomeClient />
    </>
  );
}
