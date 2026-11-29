export type SearchStatus = "unconfigured"|"unsupported"|"cancelled"|"invalid"|"unavailable"|"error"|"unsupported_response";
export function searchTrips(base:string|undefined, query:{service:"cargo"|"passenger"|"tourism";origin:string;destination:string;date:string;quantity:string;returnDate?:string}, options?:{fetcher?:typeof fetch;timeoutMs?:number;signal?:AbortSignal}):Promise<SearchStatus>;
