/** Everything of a text or picture that shows in the copy of it; a change of any of it thaws the object. */
export interface Look {
  /** The words of a text, or the texture and frame of a picture. */
  content: string;
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
  alpha: number;
  visible: boolean;
  flipX: boolean;
  flipY: boolean;
  originX: number;
  originY: number;
  scrollFactorX: number;
  scrollFactorY: number;
  depth: number;
}

/** What of a text decides how its picture looks: the words, the style and the size of the canvas it was drawn on. */
export interface TextKeyParts {
  text: string;
  fontFamily: string;
  fontSize: string | number;
  color: string;
  stroke: string;
  strokeThickness: number;
  shadow: string;
  /** Font style, alignment, background, padding and line spacing, in one string. */
  layout: string;
  canvasWidth: number;
  canvasHeight: number;
  ascent: number;
  descent: number;
}

/** One string for `TextKeyParts`: it differs whenever the text was drawn differently. */
export function textKey(p: TextKeyParts): string {
  return [
    p.text,
    p.fontFamily,
    p.fontSize,
    p.color,
    p.stroke,
    p.strokeThickness,
    p.shadow,
    p.layout,
    p.canvasWidth,
    p.canvasHeight,
    p.ascent,
    p.descent,
  ].join('\u0001');
}

export function sameLook(a: Look, b: Look): boolean {
  return (
    a.content === b.content &&
    a.x === b.x &&
    a.y === b.y &&
    a.scaleX === b.scaleX &&
    a.scaleY === b.scaleY &&
    a.rotation === b.rotation &&
    a.alpha === b.alpha &&
    a.visible === b.visible &&
    a.flipX === b.flipX &&
    a.flipY === b.flipY &&
    a.originX === b.originX &&
    a.originY === b.originY &&
    a.scrollFactorX === b.scrollFactorX &&
    a.scrollFactorY === b.scrollFactorY &&
    a.depth === b.depth
  );
}
