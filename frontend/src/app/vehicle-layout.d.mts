export type VehicleType="sedan"|"seven"|"sixteen"|"limousine";
export type VehicleLayout={type:VehicleType;label:string;capacity:number;seats:number;rows:number[][]};
export function vehicleTypes():Array<{id:VehicleType;label:string;capacity:number}>;
export function vehicleLayoutFor(type:VehicleType|string,requestedSeats:number):VehicleLayout|null;
