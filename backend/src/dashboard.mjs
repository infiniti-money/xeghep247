const keys={
 passenger:["pendingBookings","confirmedBookings","completedBookings"],
 shipper:["pendingOrders","matchedOrders","deliveredOrders"],
 driver:["openTrips","activeTrips","pendingDocuments"],
 admin:["pendingDocuments","unverifiedUsers","openTrips"]
};
export function decodeDashboard(data,role){
 if(!Object.hasOwn(keys,role)||!data||data.version!==1||data.role!==role||!data.metrics||typeof data.metrics!=="object")return null;
 const metrics={};for(const k of keys[role]){
  const v=data.metrics[k];if(!Number.isSafeInteger(v)||v<0)return null;metrics[k]=v;
 }
 return {version:1,role,metrics};
}
