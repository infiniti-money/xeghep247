export type TripDraft={service:"cargo"|"passenger"|"tourism";origin:string;destination:string;departure:string;arrival:string;weight:string;volume:string;seats:string;kind:"one"|"round"|"charter";returnDeparture:string;stops:string};
export function validateTripDraft(input:TripDraft):{valid:boolean;errors:Record<string,string>};
