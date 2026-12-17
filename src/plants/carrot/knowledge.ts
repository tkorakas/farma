import type { KnowledgeEntry } from '../knowledge';

export const carrotKnowledge: KnowledgeEntry = {
  botanicalName: 'Daucus carota subsp. sativus',
  family: 'Apiaceae (carrot family)',
  description:
    'The carrot is a biennial grown as an annual for its sweet, crunchy taproot. Roots are most often orange but can be purple, yellow, red or white. Feathery leaves grow above ground.',
  growing: {
    sun: 'Full sun, or very light shade.',
    soil: 'Deep, light, stone-free and sandy soil. Stones and fresh manure make roots fork.',
    water: 'Even moisture. A dry spell followed by heavy watering makes roots split.',
  },
  pestsAndDiseases: [
    { name: 'Carrot fly', note: 'Maggots tunnel into the roots; a low barrier of fine mesh keeps the flies out.' },
    { name: 'Cavity spot', note: 'Sunken lesions on roots linked to wet or compacted soil.' },
    { name: 'Aphids', note: 'Sap-sucking insects that can curl and weaken the leaves.' },
  ],
  harvestAndStorage:
    'Lift roots when they are a useful size, easing them out with a fork. Twist off the tops and store roots in a cool, dark, humid place; they keep for months.',
  companions: {
    good: ['Onions', 'Leeks', 'Lettuce'],
    avoid: ['Dill', 'Parsnips'],
  },
  sources: [
    { name: 'Royal Horticultural Society: growing carrots', url: 'https://www.rhs.org.uk/vegetables/carrots/grow-your-own' },
    { name: 'Wikipedia: Carrot', url: 'https://en.wikipedia.org/wiki/Carrot' },
  ],
};
