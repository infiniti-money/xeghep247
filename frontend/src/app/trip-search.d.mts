export type SearchStatus = "unconfigured"|"unsupported"|"cancelled"|"invalid"|"unavailable"|"error"|"unsupported_response";
export type SearchTrip = {id:string;service:"cargo"|"passenger"|"tourism";departureTime:string;arrivalTime:string};
export type SearchResult = SearchStatus | {status:"success";trips:SearchTrip[]};
export function searchTrips(base:string|undefined, query:{service:"cargo"|"passenger"|"tourism";origin:string;destination:string;date:string;quantity:string;volume?:string;returnDate?:string}, options?:{fetcher?:typeof fetch;timeoutMs?:number;signal?:AbortSignal}):Promise<SearchResult>;
