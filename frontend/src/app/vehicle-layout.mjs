const layouts = {
  sedan: { label: "Ô tô 4 chỗ", capacity: 4, rows: [[1, 2], [3, 4]] },
  seven: { label: "Xe 7 chỗ", capacity: 7, rows: [[1, 2], [3, 4, 5], [6, 7]] },
  sixteen: { label: "Xe 16 chỗ", capacity: 16, rows: [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16]] },
  limousine: { label: "Limousine 9 chỗ", capacity: 9, rows: [[1, 2], [3, 4], [5, 6], [7, 8, 9]] }
};

export function vehicleTypes() {
  return Object.entries(layouts).map(([id, value]) => ({ id, label: value.label, capacity: value.capacity }));
}

export function vehicleLayoutFor(type, requestedSeats) {
  if (!Object.hasOwn(layouts, type)) return null;
  const layout = layouts[type];
  const seats = Number.isInteger(requestedSeats) && requestedSeats > 0
    ? Math.min(requestedSeats, layout.capacity)
    : layout.capacity;
  return {
    type,
    label: layout.label,
    capacity: layout.capacity,
    seats,
    rows: layout.rows.map(row => row.filter(number => number <= seats)).filter(row => row.length > 0)
  };
}
