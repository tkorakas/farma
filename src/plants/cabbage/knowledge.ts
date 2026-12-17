import type { KnowledgeEntry } from '../knowledge';

export const cabbageKnowledge: KnowledgeEntry = {
  botanicalName: 'Brassica oleracea (Capitata Group)',
  family: 'Brassicaceae (cabbage family)',
  description:
    'The cabbage is a hardy biennial grown as an annual for its dense head of leaves. Heads can be green, white or red, smooth or crinkled. Types sown at different times can be cut in almost any season.',
  growing: {
    sun: 'Full sun, though it tolerates light shade.',
    soil: 'Firm, fertile, moisture-retentive soil that is not acidic; lime helps.',
    water: 'Regular, deep watering, especially while the head forms.',
  },
  pestsAndDiseases: [
    { name: 'Cabbage white caterpillars', note: 'Eat large holes in leaves; netting stops butterflies laying eggs.' },
    { name: 'Clubroot', note: 'A soil disease that swells and deforms roots; it prefers acidic soil.' },
    { name: 'Pigeons', note: 'Peck leaves down to the ribs, especially in winter.' },
  ],
  harvestAndStorage:
    'Cut the head with a sharp knife when it feels firm and solid. Leave the stalk and the plant may grow small sprouts. Heads keep for weeks in a cool place.',
  companions: {
    good: ['Onions', 'Beetroot', 'Lettuce'],
    avoid: ['Strawberries', 'Tomatoes'],
  },
  sources: [
    { name: 'Royal Horticultural Society: growing cabbages', url: 'https://www.rhs.org.uk/vegetables/cabbages/grow-your-own' },
    { name: 'Wikipedia: Cabbage', url: 'https://en.wikipedia.org/wiki/Cabbage' },
  ],
};
