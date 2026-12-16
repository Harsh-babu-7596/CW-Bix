import { BrandContact } from './BrandContact';
import { BrandFaq } from './BrandFaq';
import { BrandHero } from './BrandHero';
import { BrandServices } from './BrandServices';
import { EpsonPrinters } from './EpsonPrinters';

export type BrandId = 'epson' | 'hp';

/** Epson and HP pages: same sections, different look (blue for Epson, graphite for HP). */
export default function BrandPage({ id }: { id: BrandId }) {
  return (
    <>
      <BrandHero id={id} />
      <BrandServices id={id} />
      {id === 'epson' && <EpsonPrinters />}
      <BrandFaq id={id} />
      <BrandContact id={id} />
    </>
  );
}
