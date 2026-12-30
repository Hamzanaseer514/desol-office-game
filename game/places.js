// Places in the office where something can be done during the day. Positions are metres [x, z].
export const PLACES = {
  chai: { spot: [-3.3, -1.55], face: [-3.3, -0.4], label: 'Make chai', say: 'Chai banate hain.' },
  lunch: { spot: [9.4, -3.2], face: [9.4, -3.9], label: 'Have lunch', say: 'Lunch at the café tables.' },
  meeting: { spot: [3.9, 6.6], face: [5.3, 7.2], label: 'Join the meeting', say: 'Heading to the meeting room.', room: 'b-meeting' },
  pingpong: { spot: [11.45, -7.45], face: [9.3, -7.65], label: 'Play table tennis', say: 'A match of table tennis.' },
  foosball: { spot: [10.75, -5.55], face: [9.95, -5.55], label: 'Play foosball', say: 'Foosball time.' },
  fight: { spot: [16.2, -6.7], face: [17.4, -5.6], label: 'Play Courtyard Clash', say: 'Time for a fight on the big screen.' },
  standup: { spot: [3.9, 6.6], face: [5.3, 7.2], label: 'Join the standup', say: 'Standup time.', room: 'b-meeting' },
  uno: { spot: [11.9, -0.95], face: [11.9, -2.25], label: 'UNO break', hidden: true },
  net: { spot: [-1.45, -1.15], face: [-2, -1.1], label: 'Restart the router', say: 'Checking the router in the inverter room.' },
};
export const near = (place, x, z) => Math.hypot(x - place.spot[0], z - place.spot[1]) < 1.2;
export const inRoom = (world, id, x, z) => !!world.rooms.find(r => r.id === id)?.world.some(r => x > r.x1 && x < r.x2 && z > r.z1 && z < r.z2);
