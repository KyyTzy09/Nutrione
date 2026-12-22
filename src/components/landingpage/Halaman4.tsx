import React from "react";
import Footer from "../ui/Footer";
import Cta from "./Cta";
import Faq from "./Faq";

export default function Section4() {
  return (
    <div className="min-h-screen snap-start">
      <Faq />
      <Cta />
      <Footer />
    </div>
  );
}
