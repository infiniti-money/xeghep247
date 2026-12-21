export type VehicleType="sedan"|"seven"|"sixteen"|"limousine";
export type TripDraft={returnVehicleType:VehicleType;service:"cargo"|"passenger"|"tourism";origin:string;destination:string;departure:string;arrival:string;weight:string;volume:string;seats:string;vehicleType:VehicleType;kind:"one"|"round"|"charter";returnDeparture:string;stops:string};
export function validateTripDraft(input:TripDraft):{valid:boolean;errors:Record<string,string>};
