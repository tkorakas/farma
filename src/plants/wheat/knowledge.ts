import type { KnowledgeEntry } from '../knowledge';

export const wheatKnowledge: KnowledgeEntry = {
  botanicalName: 'Triticum aestivum',
  family: 'Poaceae (grasses)',
  description:
    'Wheat is a cereal grass grown for its grain, which is milled into flour for bread, pasta and many other foods. It is one of the most widely grown crops in the world. Each plant sends up several stems, each topped with a head of grain.',
  growing: {
    sun: 'Full sun. Wheat does best in open fields with plenty of light.',
    soil: 'Well-drained loam that holds some moisture. It tolerates many soils but dislikes waterlogging and very acidic ground.',
    water: 'Moderate. It needs steady moisture while it sprouts and fills its grain, and copes with drier spells while ripening.',
  },
  pestsAndDiseases: [
    { name: 'Rusts', note: 'Fungal diseases that leave orange or brown pustules on leaves and stems; resistant varieties help most.' },
    { name: 'Aphids', note: 'Small sap-sucking insects that weaken plants and can spread viruses.' },
    { name: 'Powdery mildew', note: 'A white fungal coating on leaves, more common in dense, humid stands.' },
  ],
  harvestAndStorage:
    'Harvest when the stems have turned golden and the grain is hard. Dry the grain well before storing it; damp grain moulds. Keep it cool, dry and sealed from rodents.',
  companions: {
    good: ['Clover', 'Peas', 'Beans'],
    avoid: [],
  },
  sources: [
    { name: 'Encyclopaedia Britannica: wheat', url: 'https://www.britannica.com/plant/wheat' },
    { name: 'Wikipedia: Wheat', url: 'https://en.wikipedia.org/wiki/Wheat' },
  ],
};
