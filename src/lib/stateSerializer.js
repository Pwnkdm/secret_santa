import { Participant } from './models/Participant.js';
import { SecretAssignment } from './models/SecretAssignment.js';
import { AnonymousFact } from './models/AnonymousFact.js';
import { ChristmasClue } from './models/ChristmasClue.js';
import { RedEnvelope } from './models/RedEnvelope.js';
import { Submission } from './models/Submission.js';

export async function buildRoomState(room, { role = 'projector', participantId = null } = {}) {
  const roomId = room._id;

  const [participants, facts, clues, envelopes, assignments, submissions] = await Promise.all([
    Participant.find({ roomId }).sort({ officialId: 1, createdAt: 1 }).lean(),
    AnonymousFact.find({ roomId }).sort({ order: 1, createdAt: 1 }).lean(),
    ChristmasClue.find({ roomId }).sort({ order: 1, createdAt: 1 }).lean(),
    RedEnvelope.find({ roomId }).sort({ order: 1, createdAt: 1 }).lean(),
    SecretAssignment.find({ roomId }).sort({ revealOrder: 1, createdAt: 1 }).lean(),
    Submission.find({ roomId }).lean(),
  ]);

  const participantMap = new Map(participants.map((p) => [String(p._id), p]));

  const publicParticipants = participants.map((p) => ({
    _id: String(p._id),
    officialId: p.officialId,
    realName: p.realName,
    codename: p.codename,
    department: p.department,
    photoUrl: p.photoUrl,
    joined: p.joined,
    online: p.online,
    score: p.score,
    bonusScore: p.bonusScore,
    correctGuesses: p.correctGuesses,
    lastScoreDelta: p.lastScoreDelta,
  }));

  const leaderboard = [...publicParticipants].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctGuesses !== a.correctGuesses) return b.correctGuesses - a.correctGuesses;
    return a.realName.localeCompare(b.realName);
  });

  const sanitizedFacts = facts.map((f) => {
    const owner = participantMap.get(String(f.participantId));
    const showOwner = role === 'host' || f.revealed;
    return {
      _id: String(f._id),
      factText: f.factText,
      points: f.points,
      timeLimitSec: f.timeLimitSec,
      order: f.order,
      revealed: f.revealed,
      ...(showOwner
        ? {
            participantId: String(f.participantId),
            ownerOfficialId: owner?.officialId ?? null,
            ownerName: owner?.realName || 'Unknown',
            ownerCodename: owner?.codename || '',
            ownerPhotoUrl: owner?.photoUrl || '',
          }
        : {}),
    };
  });

  const sanitizedClues = clues.map((c) => {
    const showAnswer = role === 'host' || c.revealed;
    return {
      _id: String(c._id),
      type: c.type,
      title: c.title,
      prompt: c.prompt,
      hint: room.gameState?.hintRevealed || role === 'host' || c.revealed ? c.hint : '',
      hasHint: Boolean(c.hint),
      points: c.points,
      timeLimitSec: c.timeLimitSec,
      order: c.order,
      revealed: c.revealed,
      ...(showAnswer
        ? {
            answer: c.answer,
            acceptableAnswers: c.acceptableAnswers,
          }
        : {}),
    };
  });

  const sanitizedEnvelopes = envelopes.map((e) => ({
    _id: String(e._id),
    label: e.label,
    challengeType: e.challengeType,
    title: e.title,
    prompt: role === 'host' || e.opened || room.gameState?.activeItemId === String(e._id) ? e.prompt : '',
    clues: role === 'host' || e.opened || room.gameState?.activeItemId === String(e._id) ? e.clues : [],
    bonusPoints: e.bonusPoints,
    opened: e.opened,
    order: e.order,
  }));

  const serializedAssignments = assignments
    .filter((a) => role === 'host' || a.revealed)
    .map((a) => {
      const santa = participantMap.get(String(a.santaParticipantId));
      const recipient = participantMap.get(String(a.recipientParticipantId));
      return {
        _id: String(a._id),
        santaParticipantId: String(a.santaParticipantId),
        recipientParticipantId: String(a.recipientParticipantId),
        santaOfficialId: santa?.officialId ?? null,
        recipientOfficialId: recipient?.officialId ?? null,
        santaName: santa?.realName || 'Unknown',
        santaCodename: santa?.codename || '',
        santaPhotoUrl: santa?.photoUrl || '',
        recipientName: recipient?.realName || 'Unknown',
        recipientCodename: recipient?.codename || '',
        recipientPhotoUrl: recipient?.photoUrl || '',
        revealOrder: a.revealOrder,
        revealed: a.revealed,
      };
    });

  const activeItemId = room.gameState?.activeItemId;
  let activeRoundKey = null;
  if (room.currentGame === 2 && activeItemId) activeRoundKey = `fact:${activeItemId}`;
  if (room.currentGame === 3 && activeItemId) activeRoundKey = `clue:${activeItemId}`;
  if (room.currentGame === 4) activeRoundKey = 'suspect-board';

  const activeRoundSubmissions = activeRoundKey
    ? submissions.filter((s) => s.roundKey === activeRoundKey)
    : [];

  let activeRoundStats = {
    submittedCount: activeRoundSubmissions.length,
    totalJoined: publicParticipants.filter((p) => p.joined).length || publicParticipants.length,
    submittedParticipantIds: activeRoundSubmissions.map((s) => String(s.participantId)),
  };

  const isRevealedPhase = room.gameState?.phase === 'revealing' || room.gameState?.phase === 'completed';
  if (role === 'host' || (isRevealedPhase && room.currentGame !== 4)) {
    activeRoundStats.correctCount = activeRoundSubmissions.filter((s) => s.isCorrect).length;
    if (room.currentGame === 2) {
      const tally = {};
      for (const s of activeRoundSubmissions) {
        const gid = String(s.guessedParticipantId || '');
        if (gid) tally[gid] = (tally[gid] || 0) + 1;
      }
      activeRoundStats.guessTally = tally;
    }
    if (room.currentGame === 3) {
      activeRoundStats.winners = activeRoundSubmissions
        .filter((s) => s.isCorrect)
        .map((s) => {
          const p = participantMap.get(String(s.participantId));
          return {
            participantId: String(s.participantId),
            officialId: p?.officialId ?? null,
            realName: p?.realName || '',
            codename: p?.codename || '',
            photoUrl: p?.photoUrl || '',
            pointsAwarded: s.pointsAwarded,
          };
        });
    }
  }

  let mySubmissions = [];
  let me = null;
  if (role === 'player' && participantId) {
    me = publicParticipants.find((p) => p._id === String(participantId)) || null;
    mySubmissions = submissions
      .filter((s) => String(s.participantId) === String(participantId))
      .map((s) => ({
        roundKey: s.roundKey,
        gameNumber: s.gameNumber,
        guessedParticipantId: s.guessedParticipantId ? String(s.guessedParticipantId) : null,
        textAnswer: s.textAnswer,
        predictions: (s.predictions || []).map((pr) => ({
          recipientId: String(pr.recipientId),
          predictedSantaId: String(pr.predictedSantaId),
        })),
        isCorrect:
          room.gameState?.phase === 'revealing' ||
          room.gameState?.phase === 'completed' ||
          room.gameState?.suspectBoardScored
            ? s.isCorrect
            : null,
        correctCount: room.gameState?.suspectBoardScored ? s.correctCount : null,
        pointsAwarded: s.pointsAwarded,
        submittedAt: s.submittedAt,
      }));
  }

  const suspectBoardRecipientIds = assignments.map((a) => String(a.recipientParticipantId));

  return {
    room: {
      _id: String(room._id),
      code: room.code,
      title: room.title,
      status: room.status,
      currentGame: room.currentGame,
      gameState: room.gameState,
      serverNow: Date.now(),
    },
    participants: publicParticipants,
    leaderboard,
    facts: sanitizedFacts,
    clues: sanitizedClues,
    envelopes: sanitizedEnvelopes,
    assignments: serializedAssignments,
    assignmentCount: assignments.length,
    revealedAssignmentCount: assignments.filter((a) => a.revealed).length,
    suspectBoardRecipientIds,
    activeRoundStats,
    ...(role === 'player' ? { me, mySubmissions } : {}),
  };
}
