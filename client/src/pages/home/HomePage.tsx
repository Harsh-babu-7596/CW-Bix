import { useState } from 'react';
import { AboutSection } from './AboutSection';
import { CentresSection } from './CentresSection';
import { ContactSection } from './ContactSection';
import { HeroSection } from './HeroSection';
import { ProcessSection } from './ProcessSection';
import { ProductsSection } from './ProductsSection';
import { Scene } from './Scene';
import { ServicesSection } from './ServicesSection';

/** Home page, top to bottom. Each section lives in its own file in this folder. */
export default function HomePage() {
  // "Send an enquiry" on a product fills in the contact form at the bottom of the page.
  const [enquiry, setEnquiry] = useState('');
  return (
    <>
      <Scene>
        <HeroSection />
        <AboutSection />
      </Scene>
      <ServicesSection />
      <ProductsSection onEnquire={setEnquiry} />
      <CentresSection />
      <ProcessSection />
      <ContactSection enquiry={enquiry} />
    </>
  );
}
