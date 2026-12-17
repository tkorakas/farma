import type { KnowledgeEntry } from '../knowledge';

export const onionKnowledge: KnowledgeEntry = {
  botanicalName: 'Allium cepa',
  family: 'Amaryllidaceae (allium family)',
  description:
    'The onion is a biennial grown as an annual for its layered, pungent bulb. Bulbs form as the days lengthen. Bulb colour ranges from white and yellow to red.',
  growing: {
    sun: 'Full sun in an open site.',
    soil: 'Fertile, well-drained soil in a firm, weed-free bed. Heavy or wet soil causes rot.',
    water: 'Moderate while growing; ease off as bulbs ripen so they can dry.',
  },
  pestsAndDiseases: [
    { name: 'Onion white rot', note: 'A soil fungus that rots roots and covers bulbs in white fluff; it lingers for years.' },
    { name: 'Downy mildew', note: 'Greyish mould and yellowing on leaves in damp, mild weather.' },
    { name: 'Onion fly', note: 'Maggots that burrow into the bulb of young plants.' },
  ],
  harvestAndStorage:
    'Harvest when the tops bend over and yellow. Dry the bulbs in sun and air for a couple of weeks, then store them in a cool, dry, airy place.',
  companions: {
    good: ['Carrots', 'Beetroot', 'Lettuce'],
    avoid: ['Peas', 'Beans'],
  },
  sources: [
    { name: 'Royal Horticultural Society: growing onions', url: 'https://www.rhs.org.uk/vegetables/onions/grow-your-own' },
    { name: 'Wikipedia: Onion', url: 'https://en.wikipedia.org/wiki/Onion' },
  ],
};
