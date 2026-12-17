import type { KnowledgeEntry } from '../knowledge';

export const pumpkinKnowledge: KnowledgeEntry = {
  botanicalName: 'Cucurbita pepo',
  family: 'Cucurbitaceae (gourd family)',
  description:
    'The pumpkin is a sprawling, warm-season vine that grows large, round fruit. It has big leaves and separate male and female flowers. The fruit and seeds are edible, and many varieties are grown for show.',
  growing: {
    sun: 'Full sun and shelter from wind.',
    soil: 'Very rich, moisture-retentive soil, often grown on a heap of compost.',
    water: 'Plentiful, at the base of the plant. Pumpkins are heavy feeders and drinkers.',
  },
  pestsAndDiseases: [
    { name: 'Powdery mildew', note: 'White powdery patches on leaves, worse in dry soil.' },
    { name: 'Slugs and snails', note: 'Strip seedlings and scar young fruit.' },
    { name: 'Cucumber mosaic virus', note: 'Spread by aphids; it mottles and distorts leaves.' },
  ],
  harvestAndStorage:
    'Cut with a good stalk once the skin is hard and the vine starts to die back, before the first frost. Cure in the sun for a week or so. A cool, dry place keeps them for months.',
  companions: {
    good: ['Sweetcorn', 'Beans', 'Nasturtium'],
    avoid: ['Potatoes'],
  },
  sources: [
    { name: 'Royal Horticultural Society: growing pumpkins', url: 'https://www.rhs.org.uk/vegetables/pumpkins/grow-your-own' },
    { name: 'Wikipedia: Pumpkin', url: 'https://en.wikipedia.org/wiki/Pumpkin' },
  ],
};
