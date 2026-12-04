import LuxuryHeroSlider, { SliderItem } from "./components/LuxuryHeroSlider";
import { API_BASE_URL } from "./shop/data/api";
import About from "./components/About1";
import TimelessElegance from "./components/TimelessElegance";
import Craftsmanship from "./components/Craftsmanship";
import CategoryCircleSlider from "./components/CategoryCircleSlider";
import DynamicProductShowcase from "./components/DynamicProductShowcase";
import ShopByBudgetAndOccasion from "./components/ShopByBudgetAndOccasion";
import InteractiveStudioSpotlight from "./components/InteractiveStudioSpotlight";
import TestimonialSlider from "./components/TestimonialSlider";
import TrustPurityStrip from "./components/TrustPurityStrip";
import "./home.css";

async function getHomepageSliders(): Promise<SliderItem[] | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/homepage/sliders`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.success && Array.isArray(data.data) && data.data.length > 0) {
      return data.data;
    }
  } catch {
    // fallback gracefully
  }
  return null;
}

export default async function Home() {
  const initialSliders = await getHomepageSliders();

  return (
    <main className="home-page">
      {/*  Luxury Dynamic Hero Slider (Managed from Admin CMS) */}
      <LuxuryHeroSlider initialSliders={initialSliders || undefined} />

      {/* Main Content Sections — stacked with luxury dark espresso theme */}
      <div className="home-page-content-wrapper">
        {/* About Neos7 Gold Atelier */}
        <section className="about-section">
          <About />
        </section>

        {/* Section 1: Luxury-style "Shop by Category" circular slider */}
        <CategoryCircleSlider />

        {/* Section 2: Dynamic Catalog Showcase with 4 interactive tabs (Trending, Latest, 22K Gold, Solitaires) */}
        <DynamicProductShowcase />

        {/* Section 3: Timeless Elegance Diamond Heritage */}
        <section>
          <TimelessElegance />
        </section>

        {/* Section 4: Curated Occasions & Shop by Budget/Price Bracket */}
        <ShopByBudgetAndOccasion />

        {/* Section 5: Atelier Goldsmithing Craftsmanship */}
        <section>
          <Craftsmanship />
        </section>

        {/* Section 6: Interactive Feature Spotlight (Virtual AR Try-On & Live Video Concierge) */}
        <InteractiveStudioSpotlight />

        {/* Section 7: Collector Testimonials Carousel */}
        <TestimonialSlider />

        {/* Section 8: Haute Joaillerie Trust & Purity Hallmarks Assurance Strip */}
        <TrustPurityStrip />
      </div>
    </main>
  );
}
