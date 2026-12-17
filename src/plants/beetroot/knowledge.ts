import type { KnowledgeEntry } from '../knowledge';

export const beetrootKnowledge: KnowledgeEntry = {
  botanicalName: 'Beta vulgaris subsp. vulgaris',
  family: 'Amaranthaceae (amaranth family)',
  description:
    'Beetroot is a root vegetable with a sweet, earthy, deep red bulb, though golden and striped types exist. Its leaves are edible too. Each corky "seed" is really a cluster that sprouts several seedlings.',
  growing: {
    sun: 'Full sun, or light shade.',
    soil: 'Light, well-drained soil that is not freshly manured, around neutral to slightly alkaline.',
    water: 'Steady moisture. Irregular watering causes tough roots and cracks.',
  },
  pestsAndDiseases: [
    { name: 'Leaf miners', note: 'Larvae that tunnel inside the leaves and leave pale blotches.' },
    { name: 'Slugs', note: 'Damage seedlings and young leaves.' },
    { name: 'Boron deficiency', note: 'Dark, rough patches inside the root on soils short of boron.' },
  ],
  harvestAndStorage:
    'Pull roots when around golf-ball to tennis-ball size, since big ones turn woody. Twist off the leaves rather than cutting them to stop the roots bleeding. Store in cool, damp sand or the fridge.',
  companions: {
    good: ['Onions', 'Cabbages', 'Lettuce'],
    avoid: ['Climbing beans'],
  },
  sources: [
    { name: 'Royal Horticultural Society: growing beetroot', url: 'https://www.rhs.org.uk/vegetables/beetroot/grow-your-own' },
    { name: 'Wikipedia: Beetroot', url: 'https://en.wikipedia.org/wiki/Beetroot' },
  ],
};
