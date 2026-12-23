// The Lantern Road task chain: five linked jobs that walk (then drive)
// the player across every corner of the vale, plus free-roam discoveries.

export const QUESTS = [
  { id: 'parcel', title: 'The Sunparcel', icon: '✉',
    objective: 'Talk to Elder Poppy in Brindleford Village',
    target: [880, 1790], targetName: 'Elder Poppy', kind: 'talk', npc: 'poppy',
    reward: 0, doneText: 'Elder Poppy presses a warm, humming parcel into your pack.' },
  { id: 'deliver', title: 'The Sunparcel', icon: '✉',
    objective: 'Deliver the Sunparcel to Bram at Tallow Windmill',
    target: [700, 665], targetName: 'Bram the Miller', kind: 'talk', npc: 'bram',
    reward: 40, doneText: 'Bram unwraps a jar of bottled sunrise. “For the beacon,” he winks.' },
  { id: 'shards', title: 'Fallen Stars', icon: '★',
    objective: 'Gather 5 starshards — the Mushroom Grove is full of them',
    target: [1480, 970], targetName: 'Mushroom Grove', kind: 'collect', need: 5,
    reward: 60, doneText: 'Five starshards chime together like tiny bells.' },
  { id: 'drive', title: 'The Long Road East', icon: '⚙',
    objective: 'Take the brass runabout over the bridge to the Old Stones',
    target: [2320, 1150], targetName: 'The Old Stones', kind: 'reach', needCart: true,
    reward: 80, doneText: 'The nine stones hum as the runabout rolls into the ring.' },
  { id: 'beacon', title: 'Light the Sunspire', icon: '☀',
    objective: 'Climb past Crystal Falls and light the Sunspire Beacon',
    target: [3120, 430], targetName: 'Sunspire Beacon', kind: 'beacon',
    reward: 150, doneText: 'The beacon blooms gold — and lanterns answer across the vale!' },
];

export class QuestLog {
  constructor() {
    this.index = 0;
    this.collected = 0;
    this.finished = false;
    this.completedTitles = [];
  }

  current() {
    return this.finished ? null : QUESTS[this.index];
  }

  // Returns a completion record when the current task is satisfied.
  tryComplete(game) {
    const q = this.current();
    if (!q) return null;
    let ok = false;
    if (q.kind === 'collect') ok = this.collected >= q.need;
    else if (q.kind === 'reach') {
      ok = game.distanceTo(q.target) < 150 && (!q.needCart || game.driving || game.droveHere);
    }
    if (!ok) return null;
    return this.advance(q);
  }

  completeByTalk(npcId) {
    const q = this.current();
    if (!q || q.kind !== 'talk' || q.npc !== npcId) return null;
    return this.advance(q);
  }

  completeBeacon() {
    const q = this.current();
    if (!q || q.kind !== 'beacon') return null;
    return this.advance(q);
  }

  advance(q) {
    this.completedTitles.push(q.title);
    this.index++;
    this.collected = 0;
    if (this.index >= QUESTS.length) this.finished = true;
    return { quest: q, reward: q.reward, next: this.current(), finished: this.finished };
  }

  progressText() {
    const q = this.current();
    if (!q) return 'Free roam — the vale is yours';
    if (q.kind === 'collect') return `${q.objective}  (${this.collected}/${q.need})`;
    return q.objective;
  }
}
