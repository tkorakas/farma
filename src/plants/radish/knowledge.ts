import type { KnowledgeEntry } from '../knowledge';

export const radishKnowledge: KnowledgeEntry = {
  botanicalName: 'Raphanus sativus',
  family: 'Brassicaceae (cabbage family)',
  description:
    'The radish is a quick cool-season root crop grown for its crisp, peppery taproot. Roots can be round, oval or long, and red, white, pink or purple. It is one of the fastest vegetables from sowing to eating.',
  growing: {
    sun: 'Full sun to light shade; shade in hot weather helps stop plants bolting.',
    soil: 'Light, fertile, well-drained soil that is not too rich in nitrogen.',
    water: 'Steady moisture. Dry spells make roots woody, hot and split.',
  },
  pestsAndDiseases: [
    { name: 'Flea beetles', note: 'Tiny jumping beetles that pepper the leaves with small holes, worst on young seedlings.' },
    { name: 'Cabbage root fly', note: 'Maggots tunnel into the root; fine mesh over the crop keeps the flies off.' },
    { name: 'Slugs', note: 'Chew leaves and sometimes roots in damp weather.' },
  ],
  harvestAndStorage:
    'Pull while the roots are still small and firm, usually within a month or so of sowing. Old radishes turn pithy. Trim the leaves and keep roots in the fridge for a week or two.',
  companions: {
    good: ['Carrots', 'Lettuce', 'Peas'],
    avoid: ['Hyssop'],
  },
  sources: [
    { name: 'Royal Horticultural Society: growing radishes', url: 'https://www.rhs.org.uk/vegetables/radishes/grow-your-own' },
    { name: 'Wikipedia: Radish', url: 'https://en.wikipedia.org/wiki/Radish' },
  ],
};
