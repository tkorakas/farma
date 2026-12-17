import type { KnowledgeEntry } from '../knowledge';

export const tomatoKnowledge: KnowledgeEntry = {
  botanicalName: 'Solanum lycopersicum',
  family: 'Solanaceae (nightshades)',
  description:
    'The tomato is a warm-season vine grown for its juicy fruit. It is tender, so it cannot take frost, and it keeps flowering and fruiting through the summer when it is cared for. Many varieties exist, from tiny cherry types to large beefsteaks.',
  growing: {
    sun: 'Full sun: at least six to eight hours a day.',
    soil: 'Rich, well-drained soil with plenty of compost, slightly acidic to neutral.',
    water: 'Regular and even. Water at the base, deeply, and avoid long dry spells followed by a soaking, which splits the fruit.',
  },
  pestsAndDiseases: [
    { name: 'Blight', note: 'A fungus-like disease that blackens leaves and fruit in damp weather; give plants airflow and keep leaves dry.' },
    { name: 'Blossom end rot', note: 'A dark patch on the bottom of the fruit, usually from uneven watering.' },
    { name: 'Aphids and whitefly', note: 'Tiny insects on new growth and leaf undersides that weaken plants.' },
    { name: 'Hornworms', note: 'Large green caterpillars that strip leaves; pick them off by hand.' },
  ],
  harvestAndStorage:
    'Pick when the fruit is fully coloured and slightly soft. Store ripe tomatoes at room temperature, out of direct sun; the fridge dulls their flavour. Unripe fruit ripens indoors.',
  companions: {
    good: ['Basil', 'Carrots', 'Marigold'],
    avoid: ['Potatoes', 'Fennel', 'Brassicas'],
  },
  sources: [
    { name: 'Royal Horticultural Society: growing tomatoes', url: 'https://www.rhs.org.uk/vegetables/tomatoes/grow-your-own' },
    { name: 'University of Minnesota Extension: growing tomatoes', url: 'https://extension.umn.edu/vegetables/growing-tomatoes' },
  ],
};
