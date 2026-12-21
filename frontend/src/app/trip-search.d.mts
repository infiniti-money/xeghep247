export type SearchStatus = "unconfigured"|"unsupported"|"cancelled"|"invalid"|"unavailable"|"error"|"unsupported_response";
export type SearchStop = {index:number;name:string};
export type SearchTripBase = {id:string;service:"cargo"|"passenger"|"tourism";departureTime:string;arrivalTime:string};
export type SearchTrip = SearchTripBase & {vehicleType?:string;stops?:SearchStop[];returnTrip?:SearchTripBase & {vehicleType:string;stops:SearchStop[]}};
export type SearchResult = SearchStatus | {status:"success";trips:SearchTrip[]};
export function searchTrips(base:string|undefined, query:{service:"cargo"|"passenger"|"tourism";origin:string;destination:string;date:string;quantity:string;volume?:string;returnDate?:string;charter?:boolean}, options?:{fetcher?:typeof fetch;timeoutMs?:number;signal?:AbortSignal}):Promise<SearchResult>;
