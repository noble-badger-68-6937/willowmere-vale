// The five-task chain that leads Mira across the vale to the beacon.
export const QUESTS = [
  {
    id: 'parcel', icon: '✉', title: 'The Sunparcel', reward: 0,
    objective: 'Talk to Elder Poppy in Brindleford Village.',
    target: { x: 880, y: 1790, label: 'Elder Poppy' }, kind: 'talk', npc: 'Elder Poppy',
  },
  {
    id: 'deliver', icon: '✉', title: 'A Parcel for the Miller', reward: 40,
    objective: 'Carry the glowing Sunparcel north to Bram at Tallow Windmill.',
    target: { x: 700, y: 665, label: 'Bram the Miller' }, kind: 'talk', npc: 'Bram the Miller',
  },
  {
    id: 'shards', icon: '★', title: 'Fallen Stars', reward: 60,
    objective: 'Gather 5 starshards — the Mushroom Grove is glittering with them.',
    target: { x: 1480, y: 970, label: 'Mushroom Grove' }, kind: 'collect', need: 5,
  },
  {
    id: 'drive', icon: '⚙', title: 'The Long Road East', reward: 80,
    objective: 'Take the brass runabout east, over the bridge, to The Old Stones.',
    target: { x: 2320, y: 1150, label: 'The Old Stones' }, kind: 'reach', radius: 150,
  },
  {
    id: 'beacon', icon: '☀', title: 'Light the Sunspire', reward: 150,
    objective: 'Climb to the Sunspire Beacon and light the brazier at dusk.',
    target: { x: 3120, y: 430, label: 'Sunspire Beacon' }, kind: 'beacon', radius: 165,
  },
];

export class QuestLog {
  constructor() {
    this.index = 0;
    this.collected = 0;
    this.finished = false;
  }

  get current() {
    return this.finished ? null : QUESTS[this.index] || null;
  }

  // Reach / collect quests complete on their own; talk and beacon quests
  // complete through interaction. Returns the finished quest or null.
  tryComplete(game) {
    const q = this.current;
    if (!q) return null;
    if (q.kind === 'collect' && this.collected >= q.need) return this.advance();
    if (q.kind === 'reach') {
      const d = Math.hypot(game.focus.x - q.target.x, game.focus.y - q.target.y);
      if (d <= q.radius && (game.driving || game.droveHere)) return this.advance();
    }
    return null;
  }

  completeByTalk(npcName) {
    const q = this.current;
    if (q && q.kind === 'talk' && q.npc === npcName) return this.advance();
    return null;
  }

  completeBeacon() {
    const q = this.current;
    if (q && q.kind === 'beacon') return this.advance();
    return null;
  }

  advance() {
    const done = this.current;
    this.index += 1;
    if (this.index >= QUESTS.length) this.finished = true;
    return done;
  }

  progressText() {
    const q = this.current;
    if (!q) return 'The vale is lit.';
    if (q.kind === 'collect') return `${q.objective} (${Math.min(this.collected, q.need)}/${q.need})`;
    return q.objective;
  }
}
