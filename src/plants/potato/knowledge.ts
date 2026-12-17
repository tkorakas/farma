import type { KnowledgeEntry } from '../knowledge';

export const potatoKnowledge: KnowledgeEntry = {
  botanicalName: 'Solanum tuberosum',
  family: 'Solanaceae (nightshades)',
  description:
    'The potato is grown for its starchy underground tubers, which grow on the stems of the plant. It is planted from seed potatoes rather than true seeds. Earlies mature fast; maincrop types make bigger harvests.',
  growing: {
    sun: 'Full sun; frost damages the leaves.',
    soil: 'Deep, loose, slightly acidic, well-drained soil. Earth up the stems to cover growing tubers.',
    water: 'Regular, with a good soak when tubers form. Uneven watering causes scab and splitting.',
  },
  pestsAndDiseases: [
    { name: 'Blight', note: 'A fast-spreading disease that blackens leaves and rots tubers in warm, humid weather.' },
    { name: 'Potato cyst nematode', note: 'Soil pests that attack roots and cut yields.' },
    { name: 'Slugs', note: 'Tunnel into tubers in wet soils.' },
  ],
  harvestAndStorage:
    'Dig earlies when the plants flower; dig maincrop after the foliage dies back. Let the skins firm up, then store in the dark in a cool, frost-free place. Light turns tubers green and toxic.',
  companions: {
    good: ['Beans', 'Cabbages', 'Sweetcorn'],
    avoid: ['Tomatoes', 'Cucumbers'],
  },
  sources: [
    { name: 'Royal Horticultural Society: growing potatoes', url: 'https://www.rhs.org.uk/vegetables/potatoes/grow-your-own' },
    { name: 'Wikipedia: Potato', url: 'https://en.wikipedia.org/wiki/Potato' },
  ],
};
