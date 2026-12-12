import Navbar from "../components/landing/Navbar";
import Hero from "../components/landing/Hero";
import TrustStrip from "../components/landing/TrustStrip";
import FeaturesGrid from "../components/landing/FeaturesGrid";
import ScreenshotsGallery from "../components/landing/ScreenshotsGallery";
import HowItWorks from "../components/landing/HowItWorks";
import FreeForever from "../components/landing/FreeForever";
import Footer from "../components/landing/Footer";

export default function Landing() {
  return (
    <div className="font-body bg-white">
      <Navbar />
      <Hero />
      <TrustStrip />
      <section id="features" className="bg-white py-16 px-4">
        <h2 className="font-display font-extrabold text-3xl text-[#1F124C] text-center mb-2">
          Built for how repair shops actually work
        </h2>
        <p className="text-[#7B7296] text-center mb-10">
          Not a generic business tool — built around a repair counter.
        </p>
        <FeaturesGrid />
      </section>
      <section id="screenshots" className="bg-[#F4F0FF] py-16 px-4">
        <h2 className="font-display font-extrabold text-3xl text-[#1F124C] text-center mb-10">See It In Action</h2>
        <ScreenshotsGallery />
      </section>
      <HowItWorks />
      <FreeForever />
      <Footer />
    </div>
  );
}
