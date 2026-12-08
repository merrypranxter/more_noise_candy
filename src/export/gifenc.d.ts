declare module 'gifenc' {
 type RGB=number[];
 type Format='rgb444'|'rgb565'|'rgba4444';
 export function quantize(data:Uint8Array|Uint8ClampedArray,maxColors:number,options?:{format?:Format}):RGB[];
 export function applyPalette(data:Uint8Array|Uint8ClampedArray,palette:RGB[],format?:Format):Uint8Array;
 export function GIFEncoder(options?:{auto?:boolean;initialCapacity?:number}):{
  writeFrame(index:Uint8Array,width:number,height:number,options?:{palette?:RGB[];delay?:number;repeat?:number}):void;
  finish():void;bytes():Uint8Array;bytesView():Uint8Array;
 };
}
