import { ChristmasClue } from './models/ChristmasClue.js';
import { RedEnvelope } from './models/RedEnvelope.js';
import { Participant } from './models/Participant.js';
import { OFFICIAL_PARTICIPANTS } from './officialParticipants.js';
import { generateRandomSecret } from './auth.js';

export const DEFAULT_CLUES = [
  {
    type: 'emoji',
    title: 'Case Exhibit A — Emoji Cipher',
    prompt: '🛷 + 🦌 + 🔴👃 + 🌫️ = ?',
    hint: 'A famous guide on a foggy Christmas Eve.',
    answer: 'Rudolph',
    acceptableAnswers: ['rudolph', 'rudolph the red nosed reindeer', 'rudolph the red-nosed reindeer'],
    points: 150,
    timeLimitSec: 35,
    order: 0,
  },
  {
    type: 'riddle',
    title: 'Case Exhibit B — Holiday Riddle',
    prompt:
      'I have a snowy beard, wear crimson velvet, travel the globe in a single night, yet leave no footprints on the office carpet. Who am I?',
    hint: 'Check the title of tonight’s party.',
    answer: 'Santa Claus',
    acceptableAnswers: ['santa', 'santa claus', 'secret santa', 'father christmas', 'saint nick'],
    points: 150,
    timeLimitSec: 40,
    order: 1,
  },
  {
    type: 'scramble',
    title: 'Case Exhibit C — Scrambled Evidence',
    prompt: 'Unscramble the encrypted word:  T I M L E S O E T',
    hint: 'Often hung above doorways in December.',
    answer: 'Mistletoe',
    acceptableAnswers: ['mistletoe'],
    points: 150,
    timeLimitSec: 35,
    order: 2,
  },
  {
    type: 'number_code',
    title: 'Case Exhibit D — A=1 Cipher Code',
    prompt: 'Decode using A=1, B=2 ... Z=26:\n19 - 1 - 14 - 20 - 1',
    hint: 'Five letters. The prime suspect of December.',
    answer: 'Santa',
    acceptableAnswers: ['santa'],
    points: 200,
    timeLimitSec: 45,
    order: 3,
  },
  {
    type: 'missing_letter',
    title: 'Case Exhibit E — Redacted Word',
    prompt: 'Fill in the redacted letters:\nG _ N _ E _ B _ E _ D',
    hint: 'A spiced holiday treat shaped like a tiny suspect.',
    answer: 'Gingerbread',
    acceptableAnswers: ['gingerbread', 'gingerbread man'],
    points: 150,
    timeLimitSec: 35,
    order: 4,
  },
];

export const DEFAULT_ENVELOPES = [
  {
    label: 'SEAL I',
    challengeType: 'imitate',
    title: 'Undercover Impersonation',
    prompt:
      'Step into the spotlight and imitate another colleague in this room for 15 seconds — without saying their name! The room guesses who you are.',
    clues: ['Match their posture or signature catchphrase'],
    bonusPoints: 150,
    order: 0,
  },
  {
    label: 'SEAL II',
    challengeType: 'sing',
    title: 'Midnight Carol Interrogation',
    prompt: 'Sing the chorus of any Christmas song with dramatic detective-noir emotion!',
    clues: ['Bonus points if the team joins in'],
    bonusPoints: 120,
    order: 1,
  },
  {
    label: 'SEAL III',
    challengeType: 'three_clues',
    title: 'Three-Clue Dossier',
    prompt:
      'Pick a secret colleague in your head and give the room exactly THREE clever clues about them. First person to guess correctly shares the bonus!',
    clues: ['No physical pointing!', 'Keep clues work-friendly'],
    bonusPoints: 150,
    order: 2,
  },
  {
    label: 'SEAL IV',
    challengeType: 'office_incident',
    title: 'Declassified Office Incident',
    prompt: 'Confess or retell the funniest harmless office moment from 2026 in 30 seconds.',
    clues: ['Keep it festive and fun'],
    bonusPoints: 100,
    order: 3,
  },
  {
    label: 'SEAL V',
    challengeType: 'compliment',
    title: 'Golden Toast',
    prompt:
      'Deliver a genuine, movie-award-style 20-second compliment to the colleague sitting furthest from you.',
    clues: ['Make it memorable!'],
    bonusPoints: 100,
    order: 4,
  },
  {
    label: 'SEAL VI',
    challengeType: 'bonus_riddle',
    title: 'The Locked Vault Riddle',
    prompt:
      'Solve within 15 seconds: "What falls at the North Pole, never gets hurt, and vanishes when held in warm hands?"',
    clues: ['Answer: A Snowflake'],
    bonusPoints: 125,
    order: 5,
  },
  {
    label: 'SEAL VII',
    challengeType: 'dance',
    title: 'Festive Footwork',
    prompt: 'Perform a 10-second victory dance worthy of solving the Secret Santa mystery!',
    clues: ['Bonus style points from the Host'],
    bonusPoints: 150,
    order: 6,
  },
  {
    label: 'SEAL VIII',
    challengeType: 'three_clues',
    title: 'Alibi Check',
    prompt: 'Describe your ideal holiday vacation in 3 emojis spoken aloud — the room must guess the destination!',
    clues: ['Fast-paced round'],
    bonusPoints: 100,
    order: 7,
  },
];

export async function seedRoomDefaults(roomId) {
  const participantDocs = OFFICIAL_PARTICIPANTS.map((p) => ({
    roomId,
    officialId: p.id,
    realName: p.name,
    codename: '',
    photoUrl: '',
    joined: false,
    online: false,
    playerSecret: generateRandomSecret(),
  }));
  const clueDocs = DEFAULT_CLUES.map((c) => ({ ...c, roomId }));
  const envDocs = DEFAULT_ENVELOPES.map((e) => ({ ...e, roomId }));
  await Participant.insertMany(participantDocs);
  await ChristmasClue.insertMany(clueDocs);
  await RedEnvelope.insertMany(envDocs);
}
