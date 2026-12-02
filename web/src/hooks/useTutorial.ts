// Remembers whether the player has seen the tutorial and the low meter hint.
import { readValue, writeValue } from "../data/storage";

const TUTORIAL_KEY = "tutorial-seen";
const LOW_METER_KEY = "low-meter-hint-seen";

export const tutorialSeen = () => readValue(TUTORIAL_KEY) === "yes";
export const markTutorialSeen = () => writeValue(TUTORIAL_KEY, "yes");

export const lowMeterHintSeen = () => readValue(LOW_METER_KEY) === "yes";
export const markLowMeterHintSeen = () => writeValue(LOW_METER_KEY, "yes");
