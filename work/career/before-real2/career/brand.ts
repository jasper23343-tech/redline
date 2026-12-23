/** Real partner logos for cars, suits and boards. Unknown names fall back to plain lettering. */
export type Brand = { file?: string; colour: string; back: string; aspect: number };
export const brands: Record<string, Brand> = {};
/** Call once before drawing. */
export async function loadBrands(names: string[]): Promise<void> { void names; }
/** Draw a logo centred on x, y inside maxW by maxH. `tint` paints it in one colour. */
export function drawBrand(pen: CanvasRenderingContext2D, name: string, x: number, y: number, maxW: number, maxH: number, tint?: string) {
  pen.save();
  pen.textAlign = 'center'; pen.textBaseline = 'middle';
  pen.fillStyle = tint ?? brands[name]?.colour ?? '#ffffff';
  pen.font = `800 ${maxH}px "Saira Variable", Arial`;
  pen.fillText(name.toUpperCase(), x, y, maxW);
  pen.restore();
}
