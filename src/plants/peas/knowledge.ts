import type { KnowledgeEntry } from '../knowledge';

export const peasKnowledge: KnowledgeEntry = {
  botanicalName: 'Pisum sativum',
  family: 'Fabaceae (legume family)',
  description:
    'The garden pea is a climbing or bush legume grown for its sweet seeds in pods. Some types are eaten whole, such as mangetout and sugar snap. It likes cool weather and holds itself up with curling tendrils.',
  growing: {
    sun: 'Full sun, tolerating a little light shade.',
    soil: 'Fertile, well-drained soil with plenty of organic matter. Peas fix their own nitrogen.',
    water: 'Keep moist, especially when the plants flower and the pods fill.',
  },
  pestsAndDiseases: [
    { name: 'Pea moth', note: 'Small caterpillars eat the peas inside the pod; early or late sowings avoid the egg-laying period.' },
    { name: 'Pea and bean weevil', note: 'Notches the leaf edges of seedlings, usually harmless to older plants.' },
    { name: 'Powdery mildew', note: 'A white coating on leaves late in the season, worse in dry soil.' },
  ],
  harvestAndStorage:
    'Pick pods often while they are plump but young, since picking keeps the plant producing. Peas are sweetest fresh and lose sugar as they sit; freeze them soon after picking to store them.',
  companions: {
    good: ['Carrots', 'Radishes', 'Lettuce'],
    avoid: ['Onions', 'Garlic'],
  },
  sources: [
    { name: 'Royal Horticultural Society: growing peas', url: 'https://www.rhs.org.uk/vegetables/peas/grow-your-own' },
    { name: 'Wikipedia: Pea', url: 'https://en.wikipedia.org/wiki/Pea' },
  ],
};
