import { OFFICIAL_PARTICIPANTS, OFFICIAL_PARTICIPANT_COUNT } from '@/lib/officialParticipants';

import divyaImg from '@/assets/Divya Monga.png';
import dhanuImg from '@/assets/Dhanushree Condareddy.png';
import karishmaImg from '@/assets/Karishma Rajput.png';
import vidhyaImg from '@/assets/Vidya Sudarshan.png';
import himanshiImg from '@/assets/Himanshi Sharma.jpg';
import sharesthImg from '@/assets/Sharesth Vij.png';
import kumkumImg from '@/assets/kumkum.jpeg';
import pawanImg from '@/assets/pwnkdm.png';
import manviImg from '@/assets/Manvi Bhopali.png';
import prernaImg from '@/assets/prerna.jpeg';
import pavitraImg from '@/assets/Pavitra Prakash.png';
import sadiyaImg from '@/assets/sadiya_shaikh.jpeg';
import parryImg from '@/assets/parry_sood.jpg';
import mehakImg from '@/assets/Mehak guru.png';

const ASSET_BY_ID = {
  1: divyaImg,
  2: dhanuImg,
  3: karishmaImg,
  4: vidhyaImg,
  5: himanshiImg,
  6: sharesthImg,
  7: kumkumImg,
  8: pawanImg,
  9: manviImg,
  10: prernaImg,
  11: pavitraImg,
  12: sadiyaImg,
  13: parryImg,
  14: mehakImg,
};

function toUrl(asset) {
  if (!asset) return null;
  return typeof asset === 'string' ? asset : asset.src || null;
}

export const participants = OFFICIAL_PARTICIPANTS.map((entry) => {
  const image = toUrl(ASSET_BY_ID[entry.id]);
  const initials = entry.name.slice(0, 2).toUpperCase();
  return {
    id: entry.id,
    name: entry.name,
    image,
    imageFile: entry.imageFile,
    imageMissing: !image,
    initials,
  };
});

export { OFFICIAL_PARTICIPANT_COUNT };

const byId = new Map(participants.map((p) => [p.id, p]));
const byName = new Map(participants.map((p) => [p.name.toLowerCase(), p]));

export function getOfficialParticipant(participantOrNameOrId) {
  if (!participantOrNameOrId) return null;
  if (typeof participantOrNameOrId === 'number') {
    return byId.get(participantOrNameOrId) || null;
  }
  if (typeof participantOrNameOrId === 'string') {
    return byName.get(participantOrNameOrId.trim().toLowerCase()) || null;
  }
  if (participantOrNameOrId.officialId != null) {
    return byId.get(Number(participantOrNameOrId.officialId)) || null;
  }
  if (participantOrNameOrId.id != null) {
    return byId.get(Number(participantOrNameOrId.id)) || null;
  }
  const name = participantOrNameOrId.realName || participantOrNameOrId.name;
  return name ? byName.get(name.trim().toLowerCase()) || null : null;
}

export function resolveParticipantImage(participantOrNameOrId) {
  if (participantOrNameOrId && typeof participantOrNameOrId === 'object') {
    if (participantOrNameOrId.photoUrl) return participantOrNameOrId.photoUrl;
    if (participantOrNameOrId.image) return participantOrNameOrId.image;
  }
  const official = getOfficialParticipant(participantOrNameOrId);
  return official?.image || null;
}
