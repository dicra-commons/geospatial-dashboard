declare module '@mapbox/mapbox-gl-draw' {
  import type { IControl } from 'maplibre-gl';

  class MapboxDraw implements IControl {
    constructor(options?: any);

    onAdd(map: any): HTMLElement;
    onRemove(map: any): void;

    getAll(): any;
    getMode(): string;
    changeMode(mode: string, options?: any): void;
    deleteAll(): void;
  }

  export default MapboxDraw;
}
