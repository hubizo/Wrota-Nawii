import { AMBIENT_BARKS, AMBIENT_CONVERSATIONS, COMPANION_BANTER } from '../data/ambientDialogues';
import type { NpcData, PartyMember, SpeechBubble, TimeOfDayPhase, ZoneId } from '../types/game';
import { dist } from './IsoMath';

interface QueuedLine {
  entityId: string;
  speakerName: string;
  text: string;
  triggerAt: number;
  isCompanion: boolean;
}

export class AmbientSystem {
  private convTimer = 6;
  private barkTimer = 11;
  private banterTimer = 26;
  private queue: QueuedLine[] = [];
  private elapsed = 0;

  public reset(): void {
    this.convTimer = 5;
    this.barkTimer = 9;
    this.banterTimer = 22;
    this.queue = [];
  }

  public update(
    dt: number,
    zoneId: ZoneId,
    npcs: NpcData[],
    party: PartyMember[],
    flags: Record<string, boolean>,
    timePhase: TimeOfDayPhase,
    seenAmbientIds: string[],
    seenBanterIds: string[],
    speechBubbles: SpeechBubble[],
    onLogAmbient: (speaker: string, text: string) => void,
    onLogCompanion: (speaker: string, text: string) => void,
  ): void {
    this.elapsed += dt;

    // 1. Przetwórz zakolejkowane linie rozmów wieloturowych
    for (let i = this.queue.length - 1; i >= 0; i--) {
      const q = this.queue[i];
      if (this.elapsed >= q.triggerAt) {
        this.pushBubble(speechBubbles, q.entityId, q.speakerName, q.text, 3.4, !q.isCompanion, q.isCompanion);
        if (q.isCompanion) {
          onLogCompanion(q.speakerName, q.text);
        } else {
          onLogAmbient(q.speakerName, q.text);
        }
        this.queue.splice(i, 1);
      }
    }

    const leader = party[0];
    if (!leader || this.queue.length > 0) return;

    // 2. Wieloturowe rozmowy przechodniów
    this.convTimer -= dt;
    if (this.convTimer <= 0) {
      this.convTimer = 13 + Math.random() * 9;
      const nearby = npcs.filter((n) => dist(n.x, n.y, leader.x, leader.y) < 12);
      if (nearby.length >= 2) {
        const candidates = AMBIENT_CONVERSATIONS.filter((c) => {
          if (!c.zones.includes(zoneId)) return false;
          if (c.requireFlag && !flags[c.requireFlag]) return false;
          if (c.forbidFlag && flags[c.forbidFlag]) return false;
          if (c.timeOfDay && !c.timeOfDay.includes(timePhase)) return false;
          // Sprawdź, czy mówcy są obecni
          return c.lines.every((l) => nearby.some((n) => n.id === l.speakerRole || n.role === l.speakerRole));
        });

        if (candidates.length > 0) {
          const unseen = candidates.filter((c) => !seenAmbientIds.includes(c.id));
          const pick = (unseen.length > 0 ? unseen : candidates)[Math.floor(Math.random() * (unseen.length > 0 ? unseen.length : candidates.length))];
          if (!seenAmbientIds.includes(pick.id)) {
            seenAmbientIds.push(pick.id);
          }
          let t = this.elapsed;
          for (const line of pick.lines) {
            const speaker = nearby.find((n) => n.id === line.speakerRole) ?? nearby.find((n) => n.role === line.speakerRole);
            if (!speaker) continue;
            t += line.delay;
            this.queue.push({
              entityId: speaker.id,
              speakerName: speaker.name,
              text: line.text,
              triggerAt: t,
              isCompanion: false,
            });
          }
        }
      }
    }

    // 3. Pojedyncze kwestie przechodniów (Barks)
    this.barkTimer -= dt;
    if (this.barkTimer <= 0) {
      this.barkTimer = 10 + Math.random() * 8;
      const nearby = npcs.filter((n) => n.barkGroup && dist(n.x, n.y, leader.x, leader.y) < 10.5);
      if (nearby.length > 0) {
        const speaker = nearby[Math.floor(Math.random() * nearby.length)];
        const pool = AMBIENT_BARKS.filter((b) => {
          if (b.group !== speaker.barkGroup) return false;
          if (b.requireFlag && !flags[b.requireFlag]) return false;
          if (b.forbidFlag && flags[b.forbidFlag]) return false;
          if (b.timeOfDay && !b.timeOfDay.includes(timePhase)) return false;
          return true;
        });
        if (pool.length > 0) {
          const bark = pool[Math.floor(Math.random() * pool.length)];
          this.pushBubble(speechBubbles, speaker.id, speaker.name, bark.text, 3.3, true, false);
        }
      }
    }

    // 4. Pogawędki towarzyszy w drużynie (Banter)
    this.banterTimer -= dt;
    if (this.banterTimer <= 0 && party.length >= 2) {
      this.banterTimer = 36 + Math.random() * 20;
      const aliveIds = new Set(party.filter((m) => m.alive).map((m) => m.id));
      const pool = COMPANION_BANTER.filter((b) => {
        if (b.zones && !b.zones.includes(zoneId)) return false;
        if (seenBanterIds.includes(b.id)) return false;
        return b.companions.every((id) => aliveIds.has(id));
      });
      if (pool.length > 0) {
        const pick = pool[Math.floor(Math.random() * pool.length)];
        seenBanterIds.push(pick.id);
        let t = this.elapsed;
        for (const l of pick.lines) {
          const member = party.find((m) => m.id === l.speakerId);
          if (!member) continue;
          t += l.delay;
          this.queue.push({
            entityId: member.id,
            speakerName: member.name,
            text: l.text,
            triggerAt: t,
            isCompanion: true,
          });
        }
      }
    }
  }

  private pushBubble(
    list: SpeechBubble[],
    entityId: string,
    speakerName: string,
    text: string,
    duration: number,
    isAmbient: boolean,
    isCompanion: boolean,
  ): void {
    const idx = list.findIndex((b) => b.entityId === entityId);
    if (idx >= 0) list.splice(idx, 1);
    list.push({ entityId, speakerName, text, remaining: duration, duration, isAmbient, isCompanion });
  }
}
