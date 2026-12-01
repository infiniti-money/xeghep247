import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCommand} from '../src/commands.ts';
const id=n=>'00000000-0000-0000-0000-'+String(n).padStart(12,'0');
const cargo={kind:'cargo:create',pickupPlaceId:id(1),dropoffPlaceId:id(2),pickupFrom:'2027-01-01T00:00:00Z',pickupUntil:'2027-01-01T01:00:00Z',weightKg:10,volumeM3:0.5,cargoType:'Hộp'};
const trip={kind:'trip:create',vehicleId:id(3),service:'tourism',originPlaceId:id(1),destinationPlaceId:id(2),departureTime:'2027-01-01T00:00:00Z',arrivalTime:'2027-01-01T03:00:00Z',capacity:4,volumeM3:null,stopIds:[id(4)],tourKind:'round',returnDeparture:'2027-01-02T00:00:00Z'};
test('đăng hàng, chuyến du lịch và giữ ghế hợp lệ',()=>{
 assert.deepEqual(parseCommand(cargo),cargo);assert.deepEqual(parseCommand(trip),trip);
 for(const service of ['cargo','passenger']){const t={...trip,service,volumeM3:service==='cargo'?1:null,stopIds:[],tourKind:null,returnDeparture:null};assert.deepEqual(parseCommand(t),t);}
 assert.deepEqual(parseCommand({kind:'seat:hold',bookingId:id(5),seatCodes:['A1','A2']}),{kind:'seat:hold',bookingId:id(5),seatCodes:['A1','A2']});
});
test('không nhận actor, trạng thái, giá hoặc trường thừa',()=>{
 for(const extra of [{actor:id(5)},{role:'admin'},{status:'confirmed'},{priceVnd:0},{isVerified:true}])assert.equal(parseCommand({...cargo,...extra}),null);
 assert.equal(parseCommand({kind:'cargo:cancel',matchId:id(5),actor:id(1)}),null);
});
test('chặn số bất hợp lệ, ngày sai và tuyến trùng',()=>{
 for(const extra of [{weightKg:Infinity},{weightKg:0},{volumeM3:1001},{volumeM3:0.001},{weightKg:'10'},{pickupFrom:'2027-02-30T00:00:00Z'},{dropoffPlaceId:id(1)},{pickupUntil:'2026-12-31T00:00:00Z'}])assert.equal(parseCommand({...cargo,...extra}),null);
});
test('khứ hồi và điểm trung gian không được bỏ qua',()=>{
 for(const extra of [{returnDeparture:null},{returnDeparture:'2027-01-01T02:00:00Z'},{stopIds:[id(1)]},{stopIds:[id(4),id(4)]},{capacity:2.5},{tourKind:'charter'}])assert.equal(parseCommand({...trip,...extra}),null);
 assert.ok(parseCommand({...trip,tourKind:'charter',returnDeparture:null}));
});
test('từ chối ghế trùng và hành động không hỗ trợ',()=>{
 for(const seatCodes of [[],['A1','A1'],['A 1'],Array(101).fill('A1')])assert.equal(parseCommand({kind:'seat:hold',bookingId:id(5),seatCodes}),null);
 for(const kind of ['cargo:confirm','cargo:cancel'])assert.deepEqual(parseCommand({kind,matchId:id(5)}),{kind,matchId:id(5)});
 for(const kind of ['seat:confirm','seat:cancel'])assert.deepEqual(parseCommand({kind,bookingId:id(5)}),{kind,bookingId:id(5)});
 assert.equal(parseCommand({kind:'admin:override'}),null);
});
