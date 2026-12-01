import type { Metadata } from "next";
import { AdventCalendarClient } from "@/components/AdventCalendarClient";

export const metadata: Metadata = {
  title: "Adventskalender – CineCircle",
  description:
    "24 handverlesene Weihnachtsfilme, Kult-Specials und Serien-Weihnachtsepisoden im CineCircle Adventskalender.",
};

export default function AdventPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 pb-12 md:pb-20">
      <AdventCalendarClient />
    </div>
  );
}
