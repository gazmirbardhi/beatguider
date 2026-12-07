import { NotFoundClient } from "@/components/panel/not-found-client";
import { siteStats } from "@/components/panel/site-shell";

export default function NotFound() {
  return <NotFoundClient stats={siteStats()} />;
}

export const metadata = {
  title: "ERR-404 · Signal not found",
  robots: { index: false, follow: true },
};
