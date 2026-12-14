import { Seat, SeatZone } from '@/types/order';

interface SeatSeed {
  name: string;
  zone: SeatZone;
}

const SEAT_SEEDS: SeatSeed[] = [
  { name: 'MANG VỀ', zone: 'takeaway' },
  { name: 'SÂN 1', zone: 'san' },
  { name: 'SÂN 2', zone: 'san' },
  { name: 'VÕNG 1', zone: 'vong' },
  { name: 'VÕNG 2', zone: 'vong' },
  { name: 'VÕNG 3', zone: 'vong' },
  { name: 'BÀN 1', zone: 'ban' },
  { name: 'BÀN 2', zone: 'ban' },
  { name: 'BÀN 3', zone: 'ban' },
  { name: 'BÀN 4', zone: 'ban' },
  { name: 'BÀN 5', zone: 'ban' },
  { name: 'BÀN 6', zone: 'ban' },
  { name: 'BÀN 7', zone: 'ban' },
  { name: 'BÀN 8', zone: 'ban' },
  { name: 'BÀN 9', zone: 'ban' },
  { name: 'BÀN 10', zone: 'ban' },
  { name: 'BÀN 11', zone: 'ban' },
  { name: 'BÀN 12', zone: 'ban' },
  { name: 'BÀN 13', zone: 'ban' },
  { name: 'BÀN 14', zone: 'ban' },
  { name: 'BÀN 15', zone: 'ban' },
  { name: 'BÀN 16', zone: 'ban' },
  { name: 'BÀN 17', zone: 'ban' },
  { name: 'SONY', zone: 'ban' },
  { name: 'CHÚ BI', zone: 'ban' },
  { name: 'ÚT LOAN', zone: 'ban' },
  { name: 'CAMERA', zone: 'ban' },
  { name: 'CHÁNH', zone: 'ban' },
  { name: 'CHI', zone: 'ban' },
  { name: 'CHỊ HƯƠNG', zone: 'ban' },
  { name: 'CHỊ CÚC', zone: 'ban' },
  { name: 'A BÌNH', zone: 'ban' },
  { name: 'TRÍ', zone: 'ban' },
  { name: 'HƯNG - CAMERA', zone: 'ban' },
  { name: 'CHÚ CHẮN', zone: 'ban' },
  { name: 'PHÚ HUYỆN ĐỘI', zone: 'ban' },
  { name: 'HIẾU', zone: 'ban' },
  { name: 'VÕNG 4', zone: 'vong' },
  { name: 'B 18', zone: 'ban' },
  { name: 'B 19', zone: 'ban' },
];

export function createInitialSeats(): Seat[] {
  return SEAT_SEEDS.map((seed, index) => ({
    id: `seat-${index + 1}`,
    seatNumber: index + 1,
    defaultName: seed.name,
    name: seed.name,
    zone: seed.zone,
    items: [],
  }));
}

export function getSeatItemsTotal(seat: Seat): number {
  return seat.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
}

export function getSeatTotal(seat: Seat): number {
  if (seat.items.length === 0) return 0;
  return seat.priceOverride !== undefined ? seat.priceOverride : getSeatItemsTotal(seat);
}

export function findSeatByInput(seats: Seat[], rawInput: string): Seat | undefined {
  const cleaned = rawInput.trim().toLowerCase();
  if (!cleaned) return undefined;

  const exact = seats.find(
    (s) => s.name.toLowerCase() === cleaned || s.defaultName.toLowerCase() === cleaned
  );
  if (exact) return exact;

  // Match numeric table references like "05", "5", "bàn 05", "ban 5", "b 18"
  const numMatch = cleaned.match(/^(?:bàn|ban|b)?\s*0*(\d+)$/i);
  if (numMatch) {
    const num = Number(numMatch[1]);
    return seats.find((s) => {
      const def = s.defaultName.toLowerCase();
      return (
        def === `bàn ${num}` ||
        def === `b ${num}` ||
        def === `ban ${num}`
      );
    });
  }

  return undefined;
}

export function getSeatItemCount(seat: Seat): number {
  return seat.items.reduce((sum, item) => sum + item.quantity, 0);
}

export function formatSeatDuration(openedAt?: string): string {
  if (!openedAt) return '';
  const diffMs = Math.max(0, Date.now() - new Date(openedAt).getTime());
  const totalMinutes = Math.floor(diffMs / 60000);
  if (totalMinutes < 1) return 'Vừa mở';
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const mins = totalMinutes % 60;
  if (days > 0) {
    return hours > 0 ? `${days} ngày ${hours} giờ` : `${days} ngày`;
  }
  if (hours > 0) {
    return mins > 0 ? `${hours} giờ ${mins} phút` : `${hours} giờ`;
  }
  return `${mins} phút`;
}
