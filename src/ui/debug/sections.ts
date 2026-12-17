import type { ComponentType } from 'preact';
import type { Game } from '../../game';
import { ItemsSection } from './ItemsSection';
import { PlantsSection } from './PlantsSection';

export interface DebugSection {
  id: string;
  title: string;
  Component: ComponentType<{ game: Game }>;
}

/** Add a debug tool by writing a section component and listing it here. */
export const DEBUG_SECTIONS: DebugSection[] = [
  { id: 'items', title: 'Items', Component: ItemsSection },
  { id: 'plants', title: 'Plants', Component: PlantsSection },
];
