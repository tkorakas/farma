import type { Structure } from '../sim/map';

/**
 * The tile panel's remove button text for a bed: "Remove", or once pressed on a dug bed, the confirm
 * step saying what is lost. Dead plants count, because they go too.
 */
export function removeBedLabel(bed: Structure, confirming: boolean): string {
  if (!confirming) return 'Remove bed';
  const plants = bed.crops?.filter((c) => c !== null).length ?? 0;
  if (plants === 0) return 'Confirm remove: the dug soil is lost';
  return `Confirm remove: ${plants} ${plants === 1 ? 'plant is' : 'plants are'} lost`;
}
