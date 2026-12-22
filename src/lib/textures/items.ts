/**
 * Flache Item-Bilder aus Mojangs Bedrock-Paket: welche Datei gehört zu welcher Item-ID?
 * Blöcke ohne eigenes Item-Bild zeichnet die App räumlich, wie im Inventar.
 */
import type { PackIndex } from './pack';

/** Items, deren Datei anders heißt – und Blöcke, die im Inventar flach gezeigt werden. */
const FILES: Record<string, string> = {
  bucket: 'bucket_empty',
  water_bucket: 'bucket_water',
  lava_bucket: 'bucket_lava',
  milk_bucket: 'bucket_milk',
  cod: 'fish_raw',
  cooked_cod: 'fish_cooked',
  salmon: 'fish_salmon_raw',
  melon_slice: 'melon',
  redstone: 'redstone_dust',
  slime_ball: 'slimeball',
  sugar_cane: 'reeds',
  totem_of_undying: 'totem',
  chicken: 'chicken_raw',
  cooked_chicken: 'chicken_cooked',
  beef: 'beef_raw',
  mutton: 'mutton_raw',
  porkchop: 'porkchop_raw',
  glass_bottle: 'potion_bottle_empty',
  bone_meal: 'dye_powder_white',
  cocoa_beans: 'dye_powder_brown',
  ink_sac: 'dye_powder_black',
  lapis_lazuli: 'dye_powder_blue',
  wheat_seeds: 'seeds_wheat',
  beetroot_seeds: 'seeds_beetroot',
  pumpkin_seeds: 'seeds_pumpkin',
  melon_seeds: 'seeds_melon',
  poisonous_potato: 'potato_poisonous',
  nautilus_shell: 'nautilus',
  enchanted_book: 'book_enchanted',
  golden_carrot: 'carrot_golden',
  golden_apple: 'apple_golden',
  minecart: 'minecart_normal',
  hopper_minecart: 'minecart_hopper',
  chest_minecart: 'minecart_chest',
  bow: 'bow_standby',
  crossbow: 'crossbow_standby',
  oak_sign: 'sign',
  oak_door: 'door_wood',
  iron_door: 'door_iron',
  white_bed: 'bed_white',
  red_bed: 'bed_red',
  bamboo: 'bamboo',
  hopper: 'hopper',
  repeater: 'repeater',
  comparator: 'comparator',
  cauldron: 'cauldron',
  campfire: 'campfire',
  soul_campfire: 'soul_campfire',
  brewing_stand: 'brewing_stand',
  flower_pot: 'flower_pot',
  cake: 'cake',
  item_frame: 'item_frame',
  kelp: 'kelp',
  nether_wart: 'nether_wart',
  chain: 'chain',
  iron_chain: 'chain',
};

/** Pfad des flachen Item-Bildes; null, wenn das Item als Block gezeichnet werden soll. */
export function itemTexture(id: string, index: PackIndex): string | null {
  const short = id.slice(id.indexOf(':') + 1);
  const file = FILES[short] ?? (index.blockFaces(short) ? null : short);
  return file ? `textures/items/${file}` : null;
}
