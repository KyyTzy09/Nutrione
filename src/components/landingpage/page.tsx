"use client";

import { useEffect, useRef } from "react";
import Navbar from "@/components/landingpage/Navbar";
import Section1 from "@/components/landingpage/Halaman1";
import Section2 from "@/components/landingpage/Halaman2";
import Section3 from "@/components/landingpage/Halaman3";
import Section4 from "@/components/landingpage/Halaman4";

export default function LandingPage() {
  const containerRef = useRef<HTMLDivElement>(null);

  // Public landing page always stays in Light Mode (theme preference is per-user in dashboard)
  useEffect(() => {
    document.documentElement.classList.remove("dark");
  }, []);

  const scrollToSection = (index: number) => {
    const container = containerRef.current;
    if (!container) return;

    const section = container.children[index] as HTMLElement;
    section?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="bg-[#F7F7F5] text-[#141413]">
      <Navbar onNavigate={scrollToSection} />

      <main
        ref={containerRef}
        className="h-screen overflow-y-scroll snap-y snap-proximity scroll-smooth"
      >
        <section>
          <Section1 />
        </section>
        <section>
          <Section2 />
        </section>
        <section>
          <Section3 />
        </section>
        <section>
          <Section4 />
        </section>
      </main>
    </div>
  );
}
