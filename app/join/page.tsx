import type { Metadata } from "next";
import { withPhotos, small } from "@/lib/content";
import { JoinScreen } from "@/components/site/join-screen";

export const metadata: Metadata = {
  title: "Sign in or join",
  robots: { index: false, follow: true },
  description: "Get your GIIS Robotics Club Pass: first word on event sign-ups for RWCC and the Pinnacle Event, and one short email a week.",
};

// Deliberately no site nav, ticker or guide: signing up is its own focused space.
export default function Join() {
  return (
    <main id="main">
      <JoinScreen faces={withPhotos.slice(0, 5).map((p) => ({ name: p.name, src: small(p.photo!) }))} />
    </main>
  );
}
