import type { KnowledgeEntry } from '../knowledge';

export const cucumberKnowledge: KnowledgeEntry = {
  botanicalName: 'Cucumis sativus',
  family: 'Cucurbitaceae (gourd family)',
  description:
    'The cucumber is a tender, fast-growing vine grown for its long, mild fruit. It climbs by tendrils, and varieties are grown for slicing or pickling. It needs warmth and cannot stand frost.',
  growing: {
    sun: 'Full sun and shelter from wind.',
    soil: 'Rich, moisture-retentive soil with plenty of compost.',
    water: 'Plentiful and regular. Water at the base and avoid wetting the leaves.',
  },
  pestsAndDiseases: [
    { name: 'Powdery mildew', note: 'A white powdery film on leaves, common when the soil is dry and the air is humid.' },
    { name: 'Aphids', note: 'Cluster on shoots and spread plant viruses.' },
    { name: 'Red spider mite', note: 'Tiny sap-suckers that mottle leaves in hot, dry conditions.' },
  ],
  harvestAndStorage:
    'Cut fruit with a short piece of stalk while they are still glossy and firm. Regular picking encourages more fruit. Cucumbers keep for about a week in the fridge.',
  companions: {
    good: ['Beans', 'Peas', 'Radishes'],
    avoid: ['Potatoes', 'Aromatic herbs'],
  },
  sources: [
    { name: 'Royal Horticultural Society: growing cucumbers', url: 'https://www.rhs.org.uk/vegetables/cucumbers/grow-your-own' },
    { name: 'Wikipedia: Cucumber', url: 'https://en.wikipedia.org/wiki/Cucumber' },
  ],
};
