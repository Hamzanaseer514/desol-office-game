// Switch boards for the rooms that had none: beside the door, on clear wall at the side it opens from.
// yaw = the way the board faces.
const N = 0, S = Math.PI, E = Math.PI / 2;
export const MORE = [
  // the player's office
  ['a-kitchen', -3.45, -2.225, N], ['a-corridor', -3.45, -2.375, S], // inside the kitchen, and outside it
  ['a-power', -1.45, -2.225, N], ['a-corridor', -1.45, -2.375, S], // by the router, and outside it
  ['a-wc2', -1.95, -5.075, N],
  // the other office
  ['b-lobby', 1.22, 6.525, S], ['b-corridor', -1.45, 2.375, N], ['b-wc', 1.22, 6.675, N], ['b-wc2', -1.95, 5.075, S],
  ['b-small', -1.45, 2.225, S], ['b-prayer', -3.45, 2.225, S],
  // the café side
  ['c-lobby', 13.25, -6.525, N], ['c-corridor', 16.75, -2.375, S], ['c-wc', 13.25, -6.675, S], ['c-wc2', 16.45, -5.075, N],
  ['c-spare', 15.975, -2.225, N], ['c-kitchen', 17.975, -2.225, N], ['c-green', 19.275, -2.15, E],
  ['landing', 4.45, -1.425, N],
].map(([room, x, z, yaw]) => ({ room, x, z, yaw, o: {} }));
