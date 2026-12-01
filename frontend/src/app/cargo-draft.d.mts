export type CargoDraft={pickup:string;dropoff:string;from:string;until:string;weight:string;volume:string;cargoType:string};
export function validateCargoDraft(d:CargoDraft):{valid:boolean;errors:Record<string,string>};
