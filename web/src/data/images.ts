// Addresses of a chapter's photos. The server and the demo build both serve them here.
import type { Card } from "../game/types";

// The folder of a chapter's photos.
export const imagesOf = (storyId: string) => `/stories/${storyId}/images`;
// The photo of a place, behind the cards.
export const placePhoto = (storyId: string, place: string) =>
  `${imagesOf(storyId)}/place-${place}.jpg`;
// The photo of a card, or of its place when the card has none.
export const cardPhoto = (storyId: string, card: Card) =>
  card.image ? `${imagesOf(storyId)}/${card.image}` : placePhoto(storyId, card.place);
// The frames of the vision, one for each of its lines.
export const visionPhoto = (storyId: string, line: number) =>
  `${imagesOf(storyId)}/vision-${line + 1}.jpg`;
// A moving shot of the vision, where a chapter has one. Its photo stays as the poster and fallback.
export const visionVideo = (storyId: string, line: number) =>
  `${imagesOf(storyId)}/vision-${line + 1}.mp4`;
