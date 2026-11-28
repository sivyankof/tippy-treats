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
    a.originY === b.originY
  );
}
