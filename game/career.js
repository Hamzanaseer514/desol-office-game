// Career mode: a working week, with points, ranks and an HR review on Friday.
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const KEY = 'desolGame.career';
const ARRIVALS = [10 * 60 + 40, 10 * 60 + 52, 10 * 60 + 58, 11 * 60 + 7];
const RANKS = [[0, 'Intern'], [120, 'Junior Developer'], [300, 'Developer'], [550, 'Senior Developer'], [900, 'Team Lead']];
export const WARNING_LATES = 3;

export const newCareer = name => ({ name, week: 1, day: 0, score: 0, lates: 0, reputation: 60, money: 0 });
export const rankFor = score => RANKS.filter(([min]) => score >= min).at(-1)[1];
export const arrivalTime = (random = Math.random) => ARRIVALS[Math.floor(random() * ARRIVALS.length)];

// the tickets of one day: four different ones, rotating through the week
export const ticketsFor = (career, projects) => {
  const first = career ? (career.week - 1) * DAYS.length + career.day : 0;
  return Array.from({ length: 4 }, (_, i) => projects[(first + i) % projects.length]);
};

// report = what the shift rules say about the day
export function finishDay(career, { late, minutesLate }, report) {
  const points = (late ? -10 - Math.min(minutesLate, 20) : 20) + report.stars * 10;
  const score = Math.max(0, career.score + points), lates = career.lates + (late ? 1 : 0);
  const friday = career.day === DAYS.length - 1;
  const review = report.fired ? 'HR has ended your contract. The next career starts from the beginning.' : !friday ? null : lates >= WARNING_LATES
    ? `HR warning: late ${lates} times this week.`
    : lates === 0 ? 'Perfect attendance this week. Well done!' : `Week complete. Late ${lates} time${lates > 1 ? 's' : ''}.`;
  return {
    points, review,
    promoted: rankFor(score) !== rankFor(career.score) && score > career.score ? rankFor(score) : null,
    next: report.fired ? null : {
      ...career, score, reputation: report.reputation, money: (career.money || 0) + report.salary,
      lates: friday ? 0 : lates, day: friday ? 0 : career.day + 1, week: career.week + (friday ? 1 : 0),
    },
  };
}

export function loadCareer() {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
}
export function saveCareer(career) {
  try { localStorage.setItem(KEY, JSON.stringify(career)); } catch { /* private window */ }
}
