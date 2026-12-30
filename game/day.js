// Rules of the working day: the clock, attendance and the HR phone call. No drawing, no DOM.
export const OFFICE_START = 11 * 60; // minutes after midnight
export const SECONDS_PER_MINUTE = 5; // real seconds for one office minute, on the way in
export const WORK_SECONDS_PER_MINUTE = 2; // faster once he has scanned in
const CALL_DELAY = 3; // real seconds before HR notices a late person

export const STARTS = [
  { id: 'early', label: 'Early bird', time: 10 * 60 + 40, note: 'Lots of time' },
  { id: 'close', label: 'Cutting it close', time: 10 * 60 + 58, note: 'Run!' },
  { id: 'late', label: 'Overslept', time: 11 * 60 + 12, note: 'HR is not happy' },
];

export const clockText = minutes => {
  const h = Math.floor(minutes / 60), m = Math.floor(minutes % 60);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

export function createDay(startTime) {
  let overdue = 0;
  return {
    time: startTime,
    attendance: null, // { time, late, minutesLate }
    phone: 'idle', // idle -> ringing -> talking -> done
    update(dt) {
      this.time += dt / (this.attendance ? WORK_SECONDS_PER_MINUTE : SECONDS_PER_MINUTE);
      if (this.attendance || this.phone !== 'idle' || this.time < OFFICE_START) return false;
      overdue += dt;
      if (overdue < CALL_DELAY) return false;
      this.phone = 'ringing';
      return true; // the phone starts to ring now
    },
    canScan() { return !this.attendance && this.phone !== 'ringing' && this.phone !== 'talking'; },
    scan() {
      if (!this.canScan()) return null;
      const late = this.time >= OFFICE_START;
      this.attendance = { time: this.time, late, minutesLate: late ? Math.floor(this.time - OFFICE_START) : 0 };
      return this.attendance;
    },
    answer() { if (this.phone === 'ringing') this.phone = 'talking'; },
    hangUp() { if (this.phone === 'talking') this.phone = 'done'; },
  };
}
