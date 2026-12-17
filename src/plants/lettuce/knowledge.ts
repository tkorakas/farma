import type { KnowledgeEntry } from '../knowledge';

export const lettuceKnowledge: KnowledgeEntry = {
  botanicalName: 'Lactuca sativa',
  family: 'Asteraceae (daisy family)',
  description:
    'Lettuce is a leafy annual grown for salads. It comes as loose-leaf, cos (romaine), butterhead and crisphead types. It prefers cool weather and runs to seed (bolts) when hot or dry.',
  growing: {
    sun: 'Full sun in cool weather; light shade in summer to delay bolting.',
    soil: 'Moisture-retentive, fertile, well-drained soil, around neutral.',
    water: 'Regular and even. Shallow roots dry out fast, and stress turns the leaves bitter.',
  },
  pestsAndDiseases: [
    { name: 'Slugs and snails', note: 'Eat holes in leaves and can ruin a crop overnight in damp weather.' },
    { name: 'Aphids', note: 'Colonise leaf undersides and the heart of the plant.' },
    { name: 'Downy mildew', note: 'A disease that yellows leaves and grows a grey mould beneath them in cool, damp conditions.' },
  ],
  harvestAndStorage:
    'Cut whole heads at the base, or pick outer leaves of loose-leaf types to let them keep growing. Harvest in the morning and eat soon; leaves wilt quickly.',
  companions: {
    good: ['Carrots', 'Radishes', 'Onions'],
    avoid: ['Celery'],
  },
  sources: [
    { name: 'Royal Horticultural Society: growing lettuces', url: 'https://www.rhs.org.uk/vegetables/lettuce/grow-your-own' },
    { name: 'Wikipedia: Lettuce', url: 'https://en.wikipedia.org/wiki/Lettuce' },
  ],
};
