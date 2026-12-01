export type Detail={version:1;id:string;service:"passenger"|"tourism"|"cargo";stops:{index:number;place:string;eta:string}[]};
export type Seat={code:string;row:number;column:number;available:boolean};
export type Inventory={version:1;id:string;from:number;to:number;seats:Seat[]};
export function decodeDetail(value:unknown,id:string):Detail|null;
export function decodeSeats(value:unknown,id:string,from:number,to:number):Inventory|null;
export function loadTripData<T>(base:string|undefined,path:string,params:Record<string,string|number>,decode:(v:unknown)=>T|null,options?:{fetcher?:typeof fetch;signal?:AbortSignal}):Promise<T|null>;
export function toggleSeat(selected:string[],seat:Seat,limit:number):string[];
