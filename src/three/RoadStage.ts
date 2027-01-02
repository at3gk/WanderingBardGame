/**
 * The road — the stage the game actually happens on.
 *
 * This is the integration point: it owns the day's road, the streamed
 * world, the bard, the camera and the sky, and it sequences them against
 * the journey state machine. It deliberately owns no *rules*. Where to walk
 * comes from `core/road`, whether the day is over comes from `core/journey`,
 * what a busk is worth comes from `core/performance`. If a rule appears in
 * this file it is in the wrong place and the tests cannot see it.
 *
 * The walk is steered by the tune, not by a key (v0.8). The player's input
 * goes into the *music*, and the music is what keeps the bard moving: notes
 * scroll toward the barline while he walks, exactly as they do at a busk,
 * and the song meter those taps feed is what sets the stride. Nobody holds
 * a key to walk — but nobody walks for free either, because a walk that
 * plays itself is a walk being watched, and DESIGN.md's core-mechanic
 * section never sanctioned that.
 *
 * ## The one verb
 *
 * Tap, or press anything. That is the entire input surface, and it means
 * different things in only three places: while a tune is running — walking,
 * busking, or a fireside rehearsal — it plays the note that has reached the
 * barline, or at a view simply the next one; while the road is holding on
 * somebody met it means "walk on"; and at the fire with nothing left
 * to ask, it re-opens tonight's page. Nothing else in the game is
 * clickable except what is on that page, so nothing has to be found.
 *
 * ## Two clocks
 *
 * A tune is scheduled on the *audio* clock whenever there is one, and on the
 * simulation clock before the player has touched the screen (browsers will
 * not give out an AudioContext until then). `tuneNowMs` is the only place
 * that knows which, and everything downstream — the judge, the notes, the
 * adaptive backing — reads that one number. The two clocks drift by a
 * measurable amount over a session and a rhythm game is where that is
 * audible, so having a single answer to "what time is it in this tune"
 * matters more here than anywhere else in the codebase.
 *
 * The audio clock is the time sound is *computed*, not heard: the speaker
 * plays it `outputLatency` later (~40 ms on a desktop, 150-250 ms on
 * Bluetooth). `tuneNowMs` subtracts that (audio/heardClock.ts), so the
 * staff and the judge follow the ear rather than running ahead of it.
 */

import { pageHost, pageViewport } from '../ui/bigScreen';
import { PAGE_MOON_CLEAR, PAGE_TIP_CLEAR } from '../ui/hudLayout';
import { listenForHelperTaps } from '../ui/helperTap';
import { TouchRing } from '../ui/touchRing';
import { driftNote, type Glass } from '../ui/driftNote';
import { flyCoins, HeldCoin } from '../ui/heldCoin';
import { Drumming } from '../core/drumming';
import { isWideFrame } from '../core/frameShape';
import { wantsCalm } from '../core/calm';
import { Box3, Group, MathUtils, Raycaster, Scene, Vector3, type Material, type Object3D } from 'three';
import type { Looking } from './framePace';
import { loadQualityOverride, saveQualityOverride, type App, type Stage } from './App';
import { ToTheSeat, festivalEdge, onTheSeat, turnBetween, type Place } from './scenes/toTheSeat';
import { CameraRig, encounterMood, glanceToward, type CameraMood, type CameraSubject } from './CameraRig';
import {
  MEETING_STAR_RATE,
  firstStarDirection,
  greenLightDirection,
  moonDirection,
  moonHaloRadius,
  MOON_SETTLED_COS,
  ROAD_MOON_EASE_SEC,
  roadMoonAmount,
  roadMoonDirection,
  ROAD_MOON_SIZE,
} from './meetingStar';
import { Sky, applyTimeOfDay, skyStateAt } from './sky';
import { morningOf } from './mornings';
import { eveningOf } from './evenings';
import { LAND_KEYS } from './landKey';
import { fogReachAt } from './fogReach';
import { skylightSatGate } from './skylightGate';
import { isPrimaryContact } from './inputGesture';
import { birdHeight, viewLine, viewPlaces, VIEW_MAX_NOTES, ViewTune, type ViewNote } from '../core/viewTune';
import { PASSER_GONE_M, PASSER_MPS, PASSER_RIGHT_M, PASSER_RIGHT_WIDE_M, PASSER_SEEN_M, passerLooks, passerNeedsVerge, passerSpots, passerWaves } from '../core/passerBy';
import { ANSWER_GAP_MS, birdPitchHz, RoadAnswer } from '../core/roadAnswer';
import { answerPath, birdPath, bloomSpot, STOP_HALT_M } from './viewStaging';
import { roadSurfaceHeight, TERRAIN_REACH, TRAILHEAD_M, WorldStreamer } from './world/WorldStreamer';
import { Bard } from './actors/Bard';
import { ContactShadow } from './actors/ContactShadow';
import type { Traveller } from './actors/Traveller';
import { buildBuskCompany } from './actors/buskLooks';
import { buildPart, buildPasser } from './actors/meetingLooks';
import { FLOWN_SEC, flightAt } from '../core/birdFlight';
import { beginEscort, BESIDE, CRAB, type Escort, looksBack, stepEscort } from '../core/escort';
import { bringsYoung, knowsHim, metAgain, partFor } from '../core/meetingAgain';
import { ROOTED, castFor, type CastPart } from '../core/meetingCast';
import { MeetingStaff, meetingBeats } from '../core/meetingStaff';
import { AirRings, MEETING_AIR_RATE, starFlare } from '../core/airAnswer';
import { type MeetingVoice, meetingLine, meetingPlaces, MEETING_PATIENCE_MS, MeetingTune } from '../core/meetingTune';
import { Deer } from './actors/Deer';
import { Cat, Dog, Fox, type StagedCreature } from './actors/SmallCreatures';
import { addYoung } from './actors/young';
import { BLOOM_COLORS, Blooms } from './actors/Blooms';
import { Flock } from './actors/Flock';
import { Bird, Heron, Kingfisher, Nightingale, Owl } from './actors/Birds';
import { Hares } from './actors/Hares';
import { activeBookmark, setActiveBookmark } from '../core/profiles';
import type { Campfire } from './scenes/Campfire';
import type { FestivalGrounds } from './scenes/FestivalGrounds';
import {
  ParticleField,
  fallingLeaves,
  fireflies,
  kneeMist,
  sunShower,
  unseasonalSnow,
  glowBeetles,
  seedFluff,
  seedFluffTide,
  sunDust,
} from './fx/Particles';
import { SongNotes } from './fx/SongNotes';
import { BIOME_PALETTES, DEFAULT_PALETTE } from './world/palette';
import {
  BUSK_FACING_OFFSET,
  buskListenerSlots,
  buskPlaces,
  buskRank,
  cartOutward,
  festivalSlots,
  buskSlotJitter,
  FAREWELL_GONE_M,
  FAREWELL_SEC,
  farFigureScale,
  GREET_LISTENER,
  GREET_COMPANY,
  GREET_MET,
  greetTurn,
  type Greeting,
  hailing,
  homewardSpeed,
  stepAside,
  watchHeading,
  WAITING_SEEN_M,
  MET_SEEN_M,
  animalRadius,
  MEETING_BEARING,
  companyBearing,
  meetingBearing,
  MEETING_RADIUS,
  clearestSpot,
  sightCandidates,
  withinBand,
  type StagedSpot,
} from './roadStaging';
import { applyAudioSession, type NavigatorWithAudioSession } from '../audio/audioSession';
import { Turn } from '../core/soundTurn';
import { BOOK_FACE, Hud, type SongEntry } from '../ui/Hud';
import { readingHoldSec } from '../ui/readingHold';
import { applausePlan, playApplause } from '../audio/applause';
import { playPlankStep, stepAtMs, stepBy } from '../audio/plankSteps';
import {
  CROWD_AHEAD_SEC,
  type CrowdBeat,
  crowdBeats,
  firstBarMs,
  type CrowdPart,
  crowdParts,
  hum,
  joinsAt,
  playCrowdBeat,
  soundsOn,
} from '../audio/crowdPart';
import type { FreePlayScreen } from '../ui/freePlayScreen';
import type { FireLineScreen } from '../ui/fireLineScreen';
import { fireLine, type KeptLine, LINE_FOUND_BRIEF, LINE_START, lineByKey, lineFound, lineKey, lineFoundLine, mostUsefulLine, rememberLine, type LineNote } from '../core/fireLine';
import { freePlayRowLabel } from '../core/freePlay';
import type { ImportSongDialog } from '../ui/importSongDialog';
import { tomorrowSkyline } from '../core/skyline';
import { settingOffPace } from '../core/settingOff';
import { staffPresence, tuneLeadSec } from '../core/staffReturn';
import { TuneName } from '../core/tuneName';
import { OutOfStep, TuneWait } from '../core/tuneWait';
import { dayKey, mulberry32, randRange, subSeed } from '../core/rng';
import {
  biomeAt,
  generateRoad,
  nextStop,
  sampleRoad,
  terrainHeight,
  type DailyRoad,
  type RoadSample,
  type RoadStop,
} from '../core/road';
import {
  advance,
  canEnter,
  chooseInstrument,
  chooseSong,
  wearCloak,
  createJourney,
  earn,
  enterPhase,
  loadJourney,
  roadWalked,
  SETTING_OUT_M,
  staysOnRoad,
  noteFestival,
  noteMet,
  noteTune,
  noteFireLine,
  noteRehearsal,
  recordEntry,
  saveJourney,
  startNextLeg,
  unlockInstrument,
  visitStop,
  hasJourneyRecord,
  peekJournal,
  type JourneyState,
  type Phase,
  towardHour,
  legsToFestival,
} from '../core/journey';
import {
  instrumentById,
  isInstrumentId,
  instrumentsBy,
  type Instrument,
} from '../core/instruments';
import { beatIntervalMs, TRAVEL_TIME_MS } from '../core/beats';
import { expandSong, songDurationMs, songKey, type Song, type SongBeat } from '../core/song';
import { rehearsalLine } from '../core/rehearsal';
import { CALLED, buskCompanyOf } from '../core/buskCompany';
import { buskThanks } from '../core/buskWords';
import { byHeartTune, LeavingInk } from '../core/byHeart';
import { BOOK_TWO_SONGS, SONGS } from '../core/songs';
import { songForPass, songOnRoad, tuneOnTheWay } from '../core/songChoice';
import { deleteCustomSong, letGoFarewell, loadCustomSongs } from '../core/customSongs';
import {
  extendWalkTune,
  isBreath,
  startWalkTune as newWalkTune,
  sungIndex,
  turnWalkTune,
  untilBreathMs,
  WALK_SPEED,
  walkPaceFactor,
  type WalkTune,
} from '../core/walk';
import {
  applyJudgement,
  createBuskCrowd,
  thanksFor,
  DEFAULT_PERFORMANCE_CONFIG,
  WALK_PERFORMANCE_CONFIG,
  type BuskCrowd,
  type PerformanceConfig,
  createPerformance,
  judge,
  lateWindowMs,
  performanceSummary,
  pickBeat,
  tickBuskCrowd,
  tickPerformance,
  type PerformanceState,
} from '../core/performance';
import {
  ENCOUNTER_HOLD_SEC,
  encounterHoldSec,
  encounterEntry,
  leavesMemento,
  MEMENTO_KIND,
  rollPay,
  meetingFigureFor,
  meetingAir,
  meetingSky,
  withMeetingAir,
  type AirField,
  rollEncounter,
  wantsCompany,
  type MeetingPay,
  type EncounterDef,
  type EncounterRoll,
  type MeetingFigure,
  type MeetingSky,
} from '../core/encounters';
import { fireSky, type FireSky } from '../core/fireSky';
import { leftThing, type LeftThing } from '../core/caseLeft';
import { idleYield, IDLE_JOURNAL_KIND, loadIdle, saveIdle } from '../core/idle';
import type { LatePart } from '../core/latePart';
import { campfirePage, fireOffer, UNLOCK_KIND,
  otherBookmarkPage, type CampfirePage } from '../core/campfirePage';
import { HALF_STEP_SEC } from '../ui/choiceCard';
import { doorMark } from '../ui/doorMarks';
import { postcardMark } from '../ui/pageMarks';
import type { PostcardCard } from '../core/postcardCard';
import { roadName } from '../core/roadName';
import { cloakById } from '../core/cloaks';
import { cloakWithinReach, newlyFound, openedBookTwo, roadSign } from '../core/roadSign';
import { giftShown } from '../core/gifts';
import { Attention } from '../core/attention';
import { askOutright, claimOf, encounter, FireAnswers, letterGone, passedBy, readingOf, STANDING_LEAD_MS } from '../core/scaffold';
import { wearTier } from '../core/pageWear';
import { allSongWalks, loadScaffold, recordSongWalk, saveScaffold, songWalksFor } from '../core/scaffoldStorage';
import {
  BOOK_TWO_JOURNAL_LINE,
  FESTIVAL_CHOICE,
  HALF_STEP,
  festivalArrival,
  festivalFriends,
  festivalClosingLine,
  festivalSetList,
  FESTIVAL_LINE_HOLD_SEC,
  festivalBreathAfter,
  isFestivalEve,
} from '../core/festival';
import { revealLeads } from '../core/reveal';
import { keyDisplayName, stepInKey, type KeySignature } from '../core/notation';
import { HEADS_ALPHA, headsLevel, type HeadsLevel } from '../core/mastery';
import { Ambience, dayShape, playBirdCall } from '../audio/ambience';
import { playCoin, playMeetingVoice } from '../audio/meetingPart';
import {
  adaptiveDrive,
  initialAdaptiveState,
  updateAdaptive,
  type AdaptiveLayerId,
  type AdaptiveMode,
  type AdaptiveState,
} from '../audio/adaptive';
import { ambienceBusGain, MELODY_GAIN, melodyGain, musicBusGain, type MixInput } from '../audio/mix';
import { AUDIO_MANIFEST } from '../audio/manifest';
import { BACKING_LAYER_IDS, MASTER_GAIN, makeBackingVoice, makeOutput, type BackingVoice } from '../audio/output';
import { semitoneToFrequency } from '../audio/baseLoop';
import { playVoiceNote } from '../audio/instrumentVoice';
import { copyToShelf } from '../core/appShelf';
import { pictureChoices, type PictureChoice } from '../core/pictureChoice';
import { handOver, phoneFiles, whenFingerLifts } from '../core/phoneFiles';
import { loadSoundOn, saveSoundOn } from '../core/soundSwitch';
import { touchTick } from '../core/touchTick';
import { SoundWatch } from '../audio/soundWatch';
import { heardOffsetSec, settleHeardOffsetMs } from '../audio/heardClock';
import { bootMark } from '../core/bootMarks';
import { inputLagMs } from '../core/inputLag';

/** How close to a stop counts as arriving. */
const ARRIVE_RADIUS = STOP_HALT_M;
/** So far past where a passer-by was due, they are not sent. */
const PASSER_LATE_M = 6;
/** How far round toward him they turn as they pass, in radians. */
const PASSER_TURN = 0.4;
/** No birds go up this close to a stop: they would still be leaving when it starts. */
const ANSWER_CLEAR_M = 18;
/** No note flowers this close to the end of the road. */
const BLOOM_CAMP_M = 9;
/** How far short of the camp it is pitched: past where its fire is more than a few pixels. */
const CAMP_IN_SIGHT_M = 110;
/** The birds call once the player's own note has been heard. */
const ANSWER_CALL_SEC = 0.3;
/**
 * How far behind the bard an animal that does not leave stays drawn (the hares,
 * task 320; all but the dog and the birds, run 520): let go only once it is a
 * few pixels in the fog.
 */
const STAYS_M = 30;

/** Three notes going up, played by an instrument as it is taken in hand (run 499). */
const TRY_OUT: readonly number[] = [0, 4, 7];
const TRY_OUT_GAP_SEC = 0.22;

/**
 * The songbook's written tempo, before the instrument bends it.
 *
 * Ninety-two is a walking pace and a little under a heartbeat. The songbook
 * carries no tempo of its own — a written melody is pitches and durations —
 * so this is the one place the game decides how fast a quarter note is, and
 * `Instrument.tempoFeel` is what makes a bell's version of the same tune
 * unhurried and a drum's brisk.
 */
const BASE_BPM = 92;

function fromTrailhead(journey: JourneyState): JourneyState {
  return journey.s < TRAILHEAD_M ? { ...journey, s: TRAILHEAD_M } : journey;
}

/** Away this long, the road says welcome back without the app being reopened. */
const WELCOME_AFTER_MS = 30 * 60_000;
/** Notes played before he looks into the case, how long he holds up what is there, and when its coins go. */
const LEFT_AFTER_HITS = 4;
const LEFT_HOLD_SEC = 4.5;
const LEFT_COINS_AFTER_MS = 1300;

/** How long a note waits before three words are said about it. */
const HINT_AFTER_MS = 2500;

/** A clap this soon after a waited-for note is heard as being on it. */
const WITH_THE_NOTE_SEC = 0.08;

/**
 * Roughly how long a busk should last, in milliseconds.
 *
 * A busk is a whole number of passes through the tune — stopping mid-phrase
 * would be the one ugly edit in a game with no cuts in it — so this is a
 * floor rather than a length: the songbook's tunes run from about fifteen
 * seconds to about half a minute at walking tempo, and this sends the short
 * ones round twice and the long ones round once.
 *
 * Half a minute is the number that matters and it was chosen against the
 * warmth curve rather than by feel: at four hundredths of the remaining
 * headroom per note, thirty seconds of quarter notes is about forty notes,
 * which is where the crowd reaches the top of its range. A busk much
 * shorter than that could never fill a square; much longer and the road —
 * which is the thing the game is actually about — is out of sight for too
 * long. The busk ends by itself because there is no fail state to end it
 * and no button worth adding.
 */
const MIN_BUSK_MS = 30_000;
/** How far up the road a listener is when the tune first reaches them, and how briskly they come. */
const LISTENER_COMES_FROM_M = 7;
const LISTENER_WALK_SPEED = 1.8;
/** However short the tune, and however long. */
const MIN_BUSK_PASSES = 1;
const MAX_BUSK_PASSES = 3;

/** Quiet beat after the last note before the bard picks the case up. */
const BUSK_TAIL_MS = 1400;
/** At a busk the crowd fills the quiet, so it comes sooner (run 436). */
const BUSK_THANKS_AFTER_MS = 500;
/** How long somebody has to have kept the tune company to be thanked for it. */
const JOINED_IN_MS = 2500;
/** How long the listeners clap before the bard walks on, unless tapped. */
const BUSK_THANKS_SEC = 3;
/** Taps meant for the tune's last notes must not cut the thanks off unseen. */
const BUSK_THANKS_GUARD_SEC = 0.8;

/** The two people who can keep a journey on one phone (task 157). */
const BOOKMARK_NAMES = ['The first bookmark', 'The second bookmark'] as const;

const PHASE_TO_MOOD: Record<Phase, CameraMood> = {
  waking: 'walking',
  walking: 'walking',
  busking: 'busking',
  encounter: 'encounter',
  resting: 'resting',
};

/** How many are at the festival before he plays, and how many of its crowd are heard. */
const FESTIVAL_EARLY = 2;
const CROWD_HEARD_MAX = 4;
/** They come sooner than to a busk: a child landing one note in three still sees them all. */
const FESTIVAL_EAGER = 1.6;
const STAGE_LAMP = { ahead: 0.9, up: 2, color: 0xff9f5e, radius: 3, strength: 1.05 } as const;
/** The festival is looked at before it is read about. */
const FESTIVAL_PAGE_WAIT_SEC = 5;
/** They cheer this long at the end of the set, and nothing is asked meanwhile. */
const FESTIVAL_CHEER_SEC = 6;
/** And again, for a tap, while he is asked what next. */
const FESTIVAL_ENCORE_SEC = 2.5;
/** A tune by heart nobody goes on with is let go after this long. */
const HEART_LEFT_MS = 20_000;
/** The camera takes 1.6 s to settle on the fire; "Walk on" comes as it lands. */
const CAMP_PAGE_WAIT_SEC = 2;
/** And the paper this much later, so that the evening is seen first (M183). A tap brings it at once. */
const CAMP_SKY_SEC = 2;
/** He leaves the lane for the fire this far short of it: any later and the shot, turned to the fire, loses him. */
const CAMP_TURN_OFF_M = 9;
/** This far from the log the walk's shot becomes the fire's. From further off, that one has the fire out of an upright picture. */
const CAMP_SHOT_FROM_M = 5;
const CAMP_SHOT_SEC = 2;
/** How soon on his way the shot has turned to the fire. Sooner (1.2), and he is off the edge; later (0.8), and the fire is. */
const CAMP_SHOT_TURN = 1.05;
/**
 * At the festival he goes on past the fire's side to look up at the stage, and on an upright phone the two are almost
 * too far apart for one picture. So the shot keeps the walk's framing till he is nearly there (`from`), comes round
 * slower (`turn`), looks a little behind its own swing (`lag`, radians) and falls back (`back`, metres) (M220).
 */
const EDGE_SHOT = { from: 0.5, turn: 0.8, lag: 0.1, back: 1.6 } as const;
/** And he stands there this long before the page comes, however long the walk in was. */
const EDGE_STAND_SEC = 2.5;
/** Getting down onto the log. */
const SIT_DOWN_SEC = 0.8;
/** Taps this soon after sitting down were meant for the last notes. */
const CAMP_TAP_DEAF_SEC = 0.8;
/** Notes landed in one go before a tune counts as played. */
const TUNE_PLAYED_HITS = 4;

/** How long, and how high, somebody who knows him waves when he stops: the camera's turn, and a look. */
const HAIL_SEC = 3.6;
const HAIL_CHEER = 0.85;

/** Nothing on screen for tonight's page to keep off (no camp). */
const NO_POINTS: readonly { x: number; y: number }[] = [];

/** The second download (src/late.ts). */
export type LateParts = typeof import('../late');

export interface RoadStageOptions {
  /** Override the day, for the postcard tool and for tests. */
  dayKeyOverride?: string;
  seedOverride?: number;
  /** Where the DOM chrome is attached. Defaults to the document body. */
  hudHost?: HTMLElement;
}

type AnimalFigure = Exclude<MeetingFigure, 'person' | null>;

/** The top of the bard's hat over his feet, m. */
const HAT_TOP_M = 1.42;

/** How far up an animal the camera is asked whether it can see it. */
const SIGHT_LINES = [0.25, 0.5, 0.75] as const;

/** An animal to be met: the spots it might stand at, how hidden each tried so far is, and the one it got. */
interface MetAnimal {
  readonly creature: StagedCreature;
  readonly spots: readonly StagedSpot[];
  readonly blocked: number[];
  /** Which of `SIGHT_LINES` is next. */
  line: number;
  spot: StagedSpot | null;
}

export class RoadStage implements Stage {
  readonly scene = new Scene();
  catchingUp = false;
  /** The road being walked. Replaced in place by `walkOn` — a new leg is a new road. */
  road: DailyRoad;

  private readonly app: App;
  private readonly rig: CameraRig;
  private readonly sky = new Sky();
  readonly envDome = this.sky.envMesh;
  private world: WorldStreamer;
  private readonly bard: Bard;
  /** The bard's grounded contact mark. See ContactShadow. */
  private readonly contact = new ContactShadow();
  /**
   * The people on the road. One of each silhouette, built once and moved
   * around, because a busk needs three or four of them for six seconds and
   * building figures at the moment the music starts is the one place in the
   * frame budget where a hitch would actually be heard.
   */
  private readonly people: Traveller[] = [];
  /** The people of the meetings, by who they are; each built the first time they are met on a road. */
  private readonly met = new Map<CastPart, Traveller>();
  /**
   * The staged creatures (task 186), built lazily the first time each is
   * met — most walks meet none, and unused quadrupeds are not worth their
   * triangles at boot. One drift record serves whoever is currently
   * stood: `departing` flips when the walk resumes (`updateCreature`).
   */
  private readonly creatures = new Map<string, StagedCreature>();
  /** The next meeting, settled once he is near enough to see who it is; `people` while they stand there, `animal` once its place is looked for. */
  private nextMet: {
    readonly stop: RoadStop;
    readonly roll: EncounterRoll;
    readonly known: boolean;
    people: { person: Traveller; heading: number; rooted: boolean; side: number }[];
    animal: MetAnimal | null;
  } | null = null;
  /** Whoever is met here has met him before (`meetingAgain.ts`). */
  private knownHere = false;
  /** How much longer they wave at him for it. */
  private hailSec = 0;
  /** The post the last bird sat on, while it is still near enough to see. */
  private perch: Group | null = null;
  private creatureDrift: {
    figure: string;
    departing: boolean;
    /** A bird's: where along and beside the road its post stands, and how long it has been up. */
    flight?: { s: number; right: number; sec: number };
    /** The grey dog's own way of leaving (core/escort.ts), once he has set out. */
    escort?: Escort;
  } | null = null;
  private readonly shown: Traveller[] = [];
  private readonly actors = new Group();
  /** The birds a view sends up. */
  private readonly flock: Flock;
  private readonly blooms: Blooms;
  private bloomed = 0;
  /** Which lines of the walk's tune the road answers, and with how many birds. */
  private readonly roadAnswer = new RoadAnswer();
  private answerSide = 1;
  readonly figures = this.actors;
  /** The river's shader. See WorldStreamer.waterSample. */
  readonly late = {
    waiting: () => this.world.waterSample,
    show: (amount: number) => this.world.warmWater(amount),
  };
  private readonly notes: SongNotes;
  private readonly touchRing: TouchRing;
  private readonly hud: Hud;
  private readonly hudHost: HTMLElement;
  /** The free-play staff (task 176 piece 4), open at most one at a time. */
  private freePlayScreen: FreePlayScreen | null = null;
  private lineScreen: FireLineScreen | null = null;
  private importDialog: ImportSongDialog | null = null;

  private journey: JourneyState;
  /**
   * The time of day the sky is *currently* showing. Damped toward the
   * journey's dayFraction so that warping the player along the road (the
   * postcard tool, or an idle catch-up) does not strobe the sky.
   */
  private shownDayFraction: number;
  private saidTrailheadAside = false;
  private walking = false;
  /**
   * How far tomorrow's road has risen on the horizon, 0..1. Driven by the
   * phase rather than by the clock: the far range is the campfire's own
   * bookend, so it arrives when the fire is lit and leaves when the bard
   * stands up, and it does neither as a cut.
   */
  private tomorrowShown = 0;
  private saveTimer = 0;

  /** The stop the bard is currently stood at, if any. */
  private currentStop: RoadStop | null = null;
  /** What the bard is playing at a view, while he is at one (core/viewTune.ts). */
  private viewTune: ViewTune | null = null;
  /** What a tap plays while somebody is met (core/meetingTune.ts). */
  private meetingTune: MeetingTune | null = null;
  /** The line of either stop, written (core/meetingStaff.ts). */
  private standingStaff: MeetingStaff | null = null;
  /** Whether the walk has said which tune this is (core/tuneName.ts). */
  private readonly tuneName = new TuneName();
  /** The next note of the walk's tune when the walk stopped, as a place in its song. */
  private brokeOffAt: { song: Song; place: number } | null = null;
  /** Seconds left on a held moment — somebody met, or a busk's thanks. */
  private holdSec = 0;

  private readonly subject = { position: new Vector3(), heading: 0 };
  private readonly avoidScratch = new Vector3();
  private readonly sample: RoadSample = { s: 0, x: 0, y: 0, heading: 0 };
  private readonly escortSample: RoadSample = { s: 0, x: 0, y: 0, heading: 0 };
  /**
   * How far the bard's *figure* is turned off the road, and how far it has
   * actually got.
   *
   * Deliberately not part of `subject`: the rig builds its entire pose from
   * the subject's heading, so putting the turn there would swing the camera,
   * the road and the bard together and the frame would read exactly as it did
   * before. See `roadStaging.BUSK_FACING_OFFSET` for why the two moments that
   * use this want very different amounts of it.
   */
  private facing = 0;
  private shownFacing = 0;

  // --- the tune (the busk's, or the walk's) -------------------------------
  //
  // One performance at a time, whichever kind it is: `tuneMode` says whether
  // the notes in the air belong to a busk or to the walk itself (v0.8 — the
  // walk carries the tune too). The clock, the judge and the staff are
  // shared; what differs is what a note is worth (a busk pays coins, the
  // walk moves the bard) and how the schedule ends (a busk ends, the walk's
  // is extended for ever).
  private performance: PerformanceState | null = null;
  private tuneMode: 'busk' | 'walk' | 'rehearsal' | null = null;
  /** The song the fire is hearing, and when the attempt's schedule runs out. */
  private rehearsalSong: Song | null = null;
  private rehearsalEndMs = 0;
  /** How the notes leave while a tune is played by heart. Null at the festival, where they stand as earned. */
  private ink: LeavingInk | null = null;
  /** What the fire said of the tune played by heart tonight, for its page. */
  private heartHeard: { line: string; id: string } | null = null;
  /** The waited-for note the ink has already come back for. */
  private inkBackFor = -1;
  /** The festival's remaining set (task 163), when tonight is the festival eve. */
  private festivalQueue: Song[] | null = null;
  private festivalPlayed = 0;
  /** Its songs so far, by id. */
  private festivalHeard: string[] = [];
  /** Where he is on the night of the festival: at its edge, or on the stage. */
  private festivalPlace: 'edge' | 'stage' | null = null;
  private readonly stageAt = new Vector3();
  /** Notes played in the songs before this one. The crowd grows by all of them. */
  private festivalHits = 0;
  /** Seconds left of the cheering before the festival asks what next; 0 = none. */
  private festivalCheerSec = 0;
  /** Seconds until a tap can raise another cheer. */
  private cheerRestSec = 0;
  /** Seconds left of the quiet between festival songs (task 282); 0 = none. */
  private festivalBreathSec = 0;
  /** Seconds since camp was made while tonight's page is still to open, or null. */
  private campPageWaitSec: number | null = null;
  /** His way from the lane to the log, while he is on it. */
  private toSeat: ToTheSeat | null = null;
  /** Which way the shot faced as he left the lane. */
  private shotFrom = 0;
  /** He has only just sat down: tonight's sky has not been looked at yet. */
  private campSkyUnseen = false;
  /** The song on the staff, for the fire to read back. */
  private playingId = '';
  /** Notes hit in this performance before the tune now playing began. */
  private hitsBeforeTune = 0;
  private beats: SongBeat[] = [];
  private tuneBpm = BASE_BPM;
  private tuneBeatsPerBar = 4;
  /** When its first bar begins, on its own clock. */
  private tuneFirstBarMs = 0;
  private buskEndMs = 0;
  /** Seconds a tap is still taken for a late note (see `finishBusk`). */
  private holdGuardSec = 0;
  private hushApplause: (() => void) | null = null;
  /** Simulation-clock fallback for the tune, used before audio exists. */
  private tuneSimMs = 0;
  /**
   * Audio-clock time of tune-clock zero, or NaN when there is no audio yet.
   *
   * NaN rather than a negative sentinel, which is what this was first and
   * which was wrong: a busk that started before the audio did anchors at
   * `currentTime - elapsed`, and on a context a second old that is a
   * perfectly ordinary *negative* number. With -1 as the sentinel the busk
   * silently stayed on the simulation clock for the rest of the tune.
   */
  private tuneAnchorSec = Number.NaN;
  /**
   * How far the ear trails `ctx.currentTime`, in ms (audio/heardClock.ts).
   * `tuneNowMs` subtracts it so a note crosses the hit line — and is judged
   * — when the backing's beat under it is *heard*, not when it is computed.
   * Read when a tune is anchored, re-checked every frame in `updateAudio`
   * (a headphone swap changes it; `outputLatency` often reads 0 until audio
   * has flowed). 0 with no audio: the simulation clock has no speaker.
   */
  private heardOffsetMs = 0;
  /** Key of the tune now playing, so the backing stays in it (null: keyless Book One). */
  private tuneKey: KeySignature | null = null;
  private creditedCoins = 0;
  private creditedDelight = 0;
  /** Has the short hint been needed yet, and is it up right now. */
  private everHinted = false;
  private hintUp = false;
  /** The note standing at the barline until it is tapped (core/tuneWait.ts). */
  private readonly wait = new TuneWait();
  private readonly outOfStep = new OutOfStep();
  /** The session's first tune opens with its first note already waiting. */
  private tuneOpened = false;
  /** Set by `pose`: a posed stage has nobody to wait for. */
  private posed = false;
  /** The air the current meeting lifts (task 307); null when nobody is met. */
  /** The notes the air is still answering (core/airAnswer.ts). */
  private readonly rings = new AirRings();
  private metAir: Partial<Record<AirField, number>> | null = null;
  /**
   * The one thing in the sky: a meeting's first star (task 313), or the fire's ringed moon or
   * green light (run 509): wanted while there, and shown. The kind outlives the moment so
   * what arrived is what fades out.
   */
  private metStar = false;
  private metSkyKind: MeetingSky | FireSky = 'star';
  /** What stands over tonight's fire, or null (`core/fireSky.ts`). */
  private campSky: FireSky | null = null;
  private metMoonRing = 0.3;
  private metStarShown = 0;
  private readonly metStarDir = new Vector3(0, 1, 0);
  private readonly metStarEye = new Vector3();
  private readonly metStarLook = new Vector3();
  /** The moon over a road by moonlight, and the leg it was hung for. */
  private readonly roadMoonDir = new Vector3(0, 1, 0);
  private readonly scratchMoon = new Vector3();
  private roadMoonRing = 0.3;
  private roadMoonLeg = 0;
  /**
   * The busk's crowd as individuals (core/performance's `BuskCrowd`), and
   * where each of them is standing. `listenerSlots` is ordered the way the
   * model counts: index 0 is the first to have stopped, so the
   * model's `present` is always a prefix of it.
   */
  private buskCrowd: BuskCrowd | null = null;
  private readonly listenerSlots: Array<{
    person: Traveller;
    /** World bearing from the bard, fixed at gather time. */
    angle: number;
    /** Where they listen from. */
    radius: number;
    /** Where they are drawn right now: comes in to `radius` as they walk up. */
    shownRadius: number;
    /** Still up the road, and not drawn. */
    away: boolean;
    /** What they add to the tune, and from when on its clock. NaN until they are ready. */
    /** Null in a crowd that has every part already: they are seen to keep time, and not heard. */
    part: CrowdPart | null;
    joinsMs: number;
  }> = [];
  /** The busk's beats for the crowd to keep, and how far they are sounded and shown. */
  private crowdBeats: CrowdBeat[] = [];
  private crowdSounded = 0;
  private crowdShown = 0;
  /** The last step sounded on the bridge, or null off it. */
  private plankStep: number | null = null;
  /** Whoever is stood at the busk ahead, seen from down the road (run 468). */
  private waiting: { person: Traveller; stopId: string; tall: boolean } | null = null;
  /** A busk's crowd after the busk: they wave, and go home. */
  /** Whoever he is leaving behind. `from`, for people met, is the way they stood: they stay there. */
  private readonly farewell: Array<{ person: Traveller; gone: number; turned: number; from?: number; follows?: boolean }> = [];
  private farewellSec = 0;
  /** Somebody coming the other way, and where on the road they are (core/passerBy.ts). */
  private passer: { person: Traveller; s: number; waving: boolean } | null = null;
  private passersDue: number[] = [];
  private sinceNoteSec = Infinity;
  /** How warmly the last busk was thanked. Nobody waves at a tune that never sounded. */
  private thanks = 0;
  /** What somebody met will give for the line, and the coin they hold up meanwhile (M86). Not saved. */
  private pay: MeetingPay | null = null;
  private heldCoin: HeldCoin | null = null;
  /** Found in the case, and not looked at yet. See `showLeft`. */
  private left: LeftThing | null = null;
  private leftCoins = 0;
  private heldOver = 0;

  // --- the walk's own tune -----------------------------------------------
  private walkTune: WalkTune | null = null;

  /**
   * The learning model, live at last. Loaded once per stage (load applies
   * time-away decay and opens the session's gain caps), fed by every
   * judged tap, and saved with everything else in `persist`. The staff
   * reads it only through `revealLeads` — see core/reveal.ts for why a
   * fresh scaffold reproduces the old always-labelled staff exactly.
   */
  private readonly scaffold = loadScaffold();
  /** Which hits count as learning. Kept from tune to tune: it is about the thumb. */
  private readonly attention = new Attention();
  /**
   * Letter-reveal leads, parallel to `this.beats` BY REFERENCE: the walk
   * tune extends its beats array in place, so the staff must see this
   * array grow the same way — a fresh array each extension would strand
   * the notes' cursor against a stale one.
   */
  private readonly tuneLeads: number[] = [];
  /** How many notes one pass of the scheduled song holds. */
  private tuneNotesPerPass = 0;

  /**
   * The bookkeeping that turns completed, actually-played passes of the
   * pinned song into the diary fact the by-heart ladder reads (core/mastery.ts).
   */
  private lastWalkPass = 0;
  private hitsAtPassStart = 0;
  /**
   * Smoothed walking-speed multiplier. The *target* is `walkPaceFactor` of
   * the meter — instant, so recovery is instant — and this eases toward it
   * over a fraction of a second purely so the bard decelerates rather than
   * freezing mid-stride. Presentation, not rules.
   */
  private pace = 1;
  /**
   * Seconds since the bard set off from a meeting; the stride eases in over
   * `SETTING_OFF_SEC` (see `settingOffPace`, task 304). Infinity when he is
   * not setting off from anything.
   */
  private settingOffSec = Number.POSITIVE_INFINITY;
  /** Whether the bard is stood playing in place because the tune lapsed. */
  private halted = false;

  // --- the camp ----------------------------------------------------------
  private campfire: Campfire | null = null;
  /**
   * The festival's edge, on the thirteenth night only. Built beside the camp
   * rather than inside it so an ordinary night pays nothing for it — see
   * `FestivalGrounds`, which places itself beyond the camp's own extent.
   */
  private festivalGrounds: FestivalGrounds | null = null;

  // --- weather in a small way --------------------------------------------
  private readonly fields: Array<{ id: string; field: ParticleField; opacity: number }> = [];

  // --- audio -------------------------------------------------------------
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private ambience: Ambience | null = null;
  private adaptive: AdaptiveState = initialAdaptiveState();
  private readonly layers = new Map<AdaptiveLayerId, BackingVoice>();
  /** Set once if the browser refuses an AudioContext. The walk continues silently. */
  private audioFailed = false;
  private readonly soundWatch = new SoundWatch();
  /** Asks the phone to let the game be the one heard. */
  private readonly turn = new Turn();
  /** Epoch ms the game was hidden at, or null while it is on screen. */
  private leftAtMs: number | null = null;
  /** Silent on purpose until the next touch, e.g. the headphones came out. */
  private hushed = false;
  /** The player's own switch. Off, everything runs as usual at no volume. */
  private soundOn = loadSoundOn();
  /** The audio clock at the last played note: see `sound`. */
  private lastNoteSec = Number.NaN;

  private readonly onPointerDown = (event: PointerEvent) => {
    // Only the primary contact. A second finger landing mid-tune is a hand
    // shifting grip, not a second note. (task 175: pulled into
    // `isPrimaryContact` so this guarantee is unit-tested, not just DOM
    // wiring nobody can assert against.)
    if (!isPrimaryContact(event)) return;
    this.touchRing.at(event.clientX, event.clientY);
    this.tap(inputLagMs(performance.now(), event.timeStamp));
  };
  private readonly onKeyDown = (event: KeyboardEvent) => {
    // "Any key" excludes the ones the browser needs: Tab still moves focus
    // and a shortcut still works, because a game that eats those is a game
    // somebody cannot get out of.
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    // A button that was pressed with a key has had its answer.
    if (event.key === 'Tab') return;
    if (event.defaultPrevented && event.key !== 'Escape') return;
    if (event.key === 'Escape') {
      // An open screen that handled its own Escape has already closed.
      if (!event.defaultPrevented) this.back();
      return;
    }
    this.wakeSound();
    this.drumming.touch(event.timeStamp);
    this.tap(inputLagMs(performance.now(), event.timeStamp));
  };
  private readonly onPageHide = () => this.persist();
  private readonly onVisibility = () => (document.hidden ? this.leave() : this.comeBack());
  /** Any touch, on any screen, may bring back sound the phone has stopped. */
  private readonly onAnyTouch = () => this.wakeSound();
  /** Heard before whatever was touched, so that it can ask. */
  private readonly drumming = new Drumming();
  private readonly onEveryTouch = (event: PointerEvent) => this.drumming.touch(event.timeStamp);

  /**
   * Set the moment a keepsake import succeeds. From then on the records in
   * storage are truer than this stage's memory, and every write path is
   * held off until the reload re-reads them — otherwise the pagehide save
   * that fires *during* the reload would quietly overwrite the very save
   * the player just restored, and the keepsake would appear to do nothing.
   */
  private restoring = false;

  constructor(app: App, private readonly lateParts: LatePart<LateParts>, options: RoadStageOptions = {}) {
    this.app = app;

    const today = options.dayKeyOverride ?? dayKey();
    const resumed = loadJourney(today, options.dayKeyOverride ? undefined : Date.now());
    // Usually today; yesterday's when the day turned during this very walk.
    const key = resumed?.dayKey ?? today;
    // The road is the *leg's* road: a tab closed on a moonlit leg reopens on
    // that same moonlit road, not on the morning's shared one. Leg 0 is the
    // road the last fire promised, or today's (`roadWalked`). A day asked for
    // by name is that day's.
    const roadDay = options.dayKeyOverride ? key : (resumed?.roadDay ?? key);
    const walked = roadWalked({ dayKey: key, roadDay, legIndex: resumed?.legIndex ?? 0 });
    this.road = generateRoad(options.seedOverride ?? walked.seed, walked.key);
    bootMark('road');

    this.journey = fromTrailhead(resumed ?? createJourney(key, this.road.lengthM));
    // `waking` is a state with one exit and nothing in it, and a walk
    // reloaded mid-busk should resume on the road rather than in the middle
    // of somebody else's tune — the stop has not been marked visited yet, so
    // the bard simply arrives at it again, which is the kind version.
    // `resting` is the exception: the day is over and the fire is lit.
    if (this.journey.phase !== 'resting' && this.journey.phase !== 'walking') {
      this.journey = enterPhase(this.journey, 'walking');
    }
    this.walking = this.journey.phase === 'walking';
    this.shownDayFraction = this.journey.dayFraction;

    this.scene.add(this.sky.mesh);

    // Tomorrow's road, raised on the far skyline (ROADMAP 151 / 159).
    //
    // The day ends at a fire and the fire is meant to leave the player wanting
    // the next one. This is the whole of that promise: the silhouette down the
    // road is the shape of the road that will actually be walked tomorrow,
    // read off tomorrow's real seed by `tomorrowSkyline` rather than painted.
    // Anticipation the game can keep — nothing is being asked of the player,
    // no timer is running, and the horizon says the same thing whether they
    // come back tomorrow or in a fortnight.
    //
    // Set once, here, because the profile belongs to the day. The direction is
    // the heading at the very end of today's road, because that is literally
    // where they would keep walking if the day did not stop.
    // `key`, not `this.road.dayKey`: a moonlit leg's road key ('2026-08-04~1')
    // is not a calendar day, and `nextDayKey` would hand it back unchanged —
    // seeding a horizon no morning will ever walk. Tomorrow's promise is
    // always the next *day's* shared road, whichever leg tonight is.
    const roadEnd = sampleRoad(this.road, this.road.lengthM);
    this.sky.setTomorrowRoad(
      tomorrowSkyline(key),
      Math.sin(roadEnd.heading),
      Math.cos(roadEnd.heading),
    );

    bootMark('skyline');
    this.world = this.buildWorld();
    bootMark('world-build');

    this.bard = new Bard(app.globals);
    this.actors.add(this.bard.group);
    // A sibling of the bard, not a child of him: it is a mark on the GROUND,
    // it must not take his yaw, and hiding him for a measurement must leave
    // it standing so the figure/ground harness counts it as surround.
    this.actors.add(this.contact.mesh);
    this.flock = new Flock(app.globals, VIEW_MAX_NOTES);
    this.actors.add(this.flock.mesh);
    this.blooms = new Blooms(app.globals);
    this.actors.add(this.blooms.mesh);
    this.scene.add(this.actors);

    this.bard.setInstrument(this.instrument());
    this.bard.setCloak(cloakById(this.journey.cloakId));
    this.bard.setPose('walking', 0);
    bootMark('bard');

    this.buildPeople();
    bootMark('people');

    this.rig = new CameraRig();
    this.notes = new SongNotes({ camera: this.rig.camera, particleDensity: app.quality.particleDensity });
    this.scene.add(this.notes.group);
    this.notes.setInstrument(this.instrument());
    bootMark('notes');

    this.buildFields(app.quality.particleDensity);
    bootMark('fields');

    this.rig.setMood(PHASE_TO_MOOD[this.journey.phase], 0);

    // Aerial perspective, stated against the ground's own reach rather than
    // against the quality tier (the geometry itself, and why it lands at
    // these particular edges, is `fogReach.ts`'s own doc comment). Left
    // unset here rather than given a one-time default: `render()` sets it
    // every frame from the hour and biome before the first paint, same as
    // every other sky-driven uniform in this file (uSkyColor, uFogColor,
    // ...), which never get a constructor default either.

    // Only the bard's own chunk and its neighbours before the first frame;
    // the rest of the window streams in one chunk per frame (task 262).
    this.world.update(this.journey.s, true);
    this.syncSubject();
    bootMark('world-stream');

    this.hudHost = pageHost(options.hudHost ?? document.body);
    this.touchRing = new TouchRing(this.hudHost);
    this.hud = new Hud(this.hudHost, () => this.drumming.going, () => {
      // Still on its way only in the first second or two, or without a connection.
      return this.lateOr(() => {})?.privacyPage ?? null;
    });
    this.notes.roomAt = (across, down) => this.hud.roomAt(across, down);
    this.hud.setCoins(this.journey.coins);
    this.hud.setInstrument(this.instrument().name);
    this.hud.onMenu((open) => this.holdForMenu(open));
    this.hud.onInstrumentChosen((id) => this.takeOut(id));
    this.hud.onCloakChosen((id) => this.wear(id));
    this.hud.onSongChosen((id) => this.pinSong(id));
    this.hud.onPostcard(() => this.pressPostcard());
    this.hud.onWalkOn(() => this.walkOn());
    this.hud.onOffer((offer) => {
      if (offer === 'line') this.openLine();
      else if (offer === 'festival') this.takeTheStage();
      else this.startRehearsal();
    });
    this.hud.setSoundOn(this.soundOn);
    this.hud.onSoundSwitch((on) => this.switchSound(on));
    this.hud.onFreePlay(() => this.openFreePlay());
    this.hud.onImportMidi(() => this.openImportMidi());
    this.hud.onLetGo((id) => this.letTuneGo(id));
    this.hud.setSetupDoors(() => {
      const other: 0 | 1 = activeBookmark() === 1 ? 0 : 1;
      return [
        { label: BOOKMARK_NAMES[other], picture: other === 0 ? 'firstBookmark' : 'secondBookmark', open: () => this.switchBookmark(other) },
        { label: 'Save a copy of my walk', picture: 'save', open: () => this.keepsake('save') },
        { label: 'Bring back a saved walk', picture: 'restore', open: () => this.keepsake('restore') },
      ];
    });
    this.hud.setPictures(() => this.pictures(), (choice) => this.choosePicture(choice));
    // The other bookmark's page (task 157 piece 3): offered only when the
    // other bench cushion holds a journey at all. Composed lazily at tap
    // time so it reads whatever their record says TONIGHT, and their road
    // is named from their own day's shared-leg seed.
    if (hasJourneyRecord(activeBookmark() === 1 ? 0 : 1)) {
      this.hud.onOtherPage(() => {
        const other: 0 | 1 = activeBookmark() === 1 ? 0 : 1;
        const peeked = peekJournal(other);
        if (!peeked) return;
        this.hud.showPage(otherBookmarkPage(peeked, roadName(roadWalked(peeked).seed)));
      });
    }
    this.hud.setMode(this.journey.phase === 'resting' ? 'resting' : 'walking');
    if (this.journey.phase === 'resting') this.makeCamp();
    this.collectIdle();
    // After the camp, which is where an unlock is named and where the case
    // therefore gains its entries.
    this.refreshCase();
    this.refreshSongbook();
    // The road introduces itself. Everyone who walks daily is standing on
    // this same named road, which is the only sharedness this game wants. To a
    // newcomer it is one line said at the trailhead; somebody with a road behind
    // them, or beside a bookmark that has one, gets the sign (M15). Not at the
    // fire, where tonight's page says all of it.
    const setting = this.journey.s < SETTING_OUT_M;
    if (this.journey.phase !== 'resting') {
      if (this.journey.totalMetres > 0 || hasJourneyRecord(activeBookmark() === 1 ? 0 : 1)) {
        this.showSign(setting);
      } else if (setting) {
        this.sayRoadAside();
      }
    }

    // A day loaded mid-road opens with its tune already in the air: the
    // constructor never goes through `setPhase`, so the walk's tune has to
    // be raised here or the road is silent until the first stop.
    if (this.journey.phase === 'walking') this.startWalkingTune();
    bootMark('hud-tune');

    const road = app.renderer.domElement;
    road.setAttribute('role', 'button');
    road.setAttribute('aria-label', 'The road. Tap in time to play the tune.');
    road.addEventListener('pointerdown', this.onPointerDown);
    listenForHelperTaps(options.hudHost ?? document.body);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('pagehide', this.onPageHide);
    document.addEventListener('visibilitychange', this.onVisibility);
    // Both ends of a touch: Safari may only allow sound on the second.
    window.addEventListener('pointerdown', this.onAnyTouch, true);
    window.addEventListener('pointerup', this.onAnyTouch, true);
    window.addEventListener('pointerdown', this.onEveryTouch, true);
  }

  get camera() {
    return this.rig.camera;
  }

  /**
   * Where the fire (its flame, 0.5 m up, and its tip at its tallest) and the
   * seated bard (head height, 0.9 m up) are on screen, handed to the HUD so
   * tonight's page keeps off them (task 290). Empty when there is no camp.
   * `tools/camp-page.mjs` checks the first and last, `tools/flame-seen.mjs` the tip:
   * where the ground rises to the fire, the paper lay over it (M153).
   */
  private updatePageAvoid(): void {
    if (!this.campfire || this.journey.phase !== 'resting') {
      this.hud.setPageAvoid(NO_POINTS);
      return;
    }
    const cam = this.rig.camera;
    const { width, height } = pageViewport();
    const toScreen = (v: Vector3) => {
      v.project(cam);
      return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height };
    };
    const g = this.campfire.group.position;
    const f = this.campfire.layout.fire;
    const fire = toScreen(this.avoidScratch.set(g.x + f.x, g.y + 0.5, g.z + f.z));
    const tip = toScreen(this.avoidScratch.set(g.x + f.x, g.y + this.campfire.flameTipM, g.z + f.z));
    this.bard.group.getWorldPosition(this.avoidScratch);
    this.avoidScratch.y += 0.9;
    const bard = toScreen(this.avoidScratch);
    this.hud.setPageAvoid([fire, { ...tip, clear: PAGE_TIP_CLEAR }, bard], this.campSky === 'moon' ? PAGE_MOON_CLEAR : 0);
  }

  /**
   * Where the top of the bard's hat is, while the sign is up: the sign stands on
   * the bare lane just over it, so that what the road is today is seen above (M181).
   */
  private updateSignFoot(): void {
    if (!this.hud.isSignUp || this.journey.phase === 'resting') return;
    this.bard.group.getWorldPosition(this.avoidScratch);
    this.avoidScratch.y += HAT_TOP_M;
    this.avoidScratch.project(this.rig.camera);
    this.hud.setSignFoot(((1 - this.avoidScratch.y) / 2) * pageViewport().height);
  }

  get state(): JourneyState {
    return this.journey;
  }

  /** The bard's world position, for anything that wants to sit near them. */
  get bardPosition(): Vector3 {
    return this.subject.position;
  }

  private instrument(): Instrument {
    // A save can name an instrument this build has never heard of.
    const { instrumentId } = this.journey;
    return instrumentById(isInstrumentId(instrumentId) ? instrumentId : 'lute');
  }

  private syncSubject(): void {
    if (this.campfire && this.journey.phase === 'resting') {
      // At the fire the bard sits where the camp says, not where the road
      // does. The camp's layout put a seat by the coals and the whole scene
      // is built around it.
      const seat = this.campfire.seat;
      const anchor = this.campfire.group.position;
      if (this.festivalGrounds && this.festivalPlace === 'stage') {
        this.subject.position.copy(this.stageAt);
        this.subject.heading = this.festivalGrounds.stageHeading;
      } else if (this.festivalGrounds && this.festivalPlace === 'edge') {
        // Short of the fire, on his feet, looking up the grounds at the stage.
        const { x, z, heading } = this.festivalSpot();
        this.subject.position.set(x, terrainHeight(this.road, x, z), z);
        this.subject.heading = heading;
        if (this.toSeat) {
          this.placeAtSeat();
          return;
        }
      } else {
        this.subject.position.set(anchor.x + seat.x, anchor.y + seat.y, anchor.z + seat.z);
        this.subject.heading = seat.heading;
        this.placeAtSeat();
        return;
      }
    } else {
      sampleRoad(this.road, this.journey.s, this.sample);
      // The road's `s` is its world Z by construction (see WorldStreamer).
      this.subject.position.set(this.sample.x, this.sample.y, this.sample.s);
      this.subject.heading = this.sample.heading;
    }
    this.bard.group.position.copy(this.subject.position);
    this.bard.setHeading(this.subject.heading + this.shownFacing);

    // Not at the camp: there the fire is the light and its own pool is the
    // mark on the ground (see Campfire). A sun-driven contact shadow under a
    // seated bard would be a second, contradicting ground mark.
    const atCamp = this.journey.phase === 'resting';
    const sun = this.app.globals.uSunDirection.value;
    this.contact.update(
      this.subject.position.x,
      this.subject.position.z,
      sun.x,
      sun.y,
      sun.z,
      this.subject.position.y,
      (x, z) => terrainHeight(this.road, x, z),
      !atCamp,
    );
  }

  private festivalSpot(): Place {
    const { group, layout } = this.campfire!;
    return festivalEdge({ x: group.position.x + layout.fire.x, z: group.position.z + layout.fire.z }, this.stageAt);
  }

  /** At the fire: on his way to the log, or getting down onto it. `subject` comes in as the seat. */
  private placeAtSeat(): void {
    const { position, heading } = this.subject;
    const { group } = this.bard;
    const seat = { x: position.x, z: position.z, heading };
    const ground = (x: number, z: number) => terrainHeight(this.road, x, z);
    if (this.toSeat) {
      const him = this.toSeat.place();
      position.set(him.x, ground(him.x, him.z), him.z);
      this.bard.setHeading(him.heading);
      // The shot turns to the fire, which from the seat is the way he sits.
      const camp = this.campfire!;
      const to = this.toSeat.standing ? heading : Math.atan2(camp.group.position.x + camp.layout.fire.x - him.x, camp.group.position.z + camp.layout.fire.z - him.z);
      this.subject.heading = turnBetween(this.shotFrom, to, Math.min(1, this.toSeat.share * (this.toSeat.standing ? EDGE_SHOT.turn : CAMP_SHOT_TURN)));
    } else {
      const sat = this.bard.sitting;
      const him = onTheSeat(seat, sat);
      position.set(him.x, MathUtils.lerp(ground(him.x, him.z), position.y, sat), him.z);
      this.bard.setHeading(heading);
    }
    group.position.copy(position);
    // No sun's shadow here: the fire is the light (see `syncSubject`).
    const sun = this.app.globals.uSunDirection.value;
    this.contact.update(group.position.x, group.position.z, sun.x, sun.y, sun.z, position.y, ground, false);
  }

  /**
   * How much the picture matters just now (framePace.ts, M12). Calm is a road
   * where nothing has to be read off the motion: the fire, an open menu, a note
   * that waits. Meetings, views and anything with a running tune keep moving.
   */
  get looking(): Looking {
    if (this.freePlayScreen) return 'covered';
    if (this.hud.isMenuOpen) return 'calm';
    if (this.journey.phase === 'resting') return this.performance ? 'moving' : 'calm';
    return this.wait.standing && this.halted ? 'calm' : 'moving';
  }

  update(dt: number): void {
    const before = this.journey.s;
    this.watchSound();

    if (this.walking && this.journey.phase === 'walking') {
      // The tune gates the stride (v0.8): a healthy meter is a full walk, a
      // drained one slows the bard to a stop where he plays quietly in place.
      // The target is a pure function of the meter, so the first hit out of
      // a stall moves him on the same frame; the easing below is only so the
      // stop is a wind-down rather than a freeze. No tune — a hold, a phase
      // the walk passes through — means a full stride, never a penalty.
      const target =
        this.tuneMode === 'walk' && this.performance
          ? this.wait.standing || this.hud.isMenuOpen
            ? 0
            : walkPaceFactor(this.performance.meter)
          : 1;
      this.pace += (target - this.pace) * Math.min(1, dt * 2.5);
      const stopped = this.tuneMode === 'walk' && target === 0 && this.pace < 0.05;
      if (stopped !== this.halted) {
        this.halted = stopped;
        this.bard.setPose(stopped ? 'playing' : 'walking', 0.8);
        // He has stopped, so the tune does too: the next note waits.
        if (stopped && !this.wait.beat && !this.posed) {
          this.wait.begin(this.beats, this.tuneNowMs(), this.performance?.noteIndex);
        }
      }
      this.settingOffSec += dt;
      const stride = this.pace * settingOffPace(this.settingOffSec);
      this.journey = advance(this.journey, WALK_SPEED * stride * dt, this.road.lengthM);
      this.checkArrivals();
    }

    let travelled = this.journey.s - before;
    if (this.toSeat) {
      const { standing } = this.toSeat;
      const shotFrom = standing ? EDGE_SHOT.from : CAMP_SHOT_FROM_M;
      const far = this.toSeat.left > shotFrom;
      travelled = this.toSeat.walk(dt);
      if (far && this.toSeat.left <= shotFrom) this.rig.setMood(standing ? 'festival' : 'resting', CAMP_SHOT_SEC);
      if (this.toSeat.there) this.endWalkIn(SIT_DOWN_SEC);
    }
    // A turn of the head and shoulders, not a snap. Fast enough to have
    // happened by the time a stranger has finished their first sentence,
    // slow enough to read as somebody turning round.
    this.shownFacing += (this.facing - this.shownFacing) * Math.min(1, dt * 3.2);
    this.syncSubject();
    this.bard.update(dt, travelled);
    if (this.hailSec > 0) {
      this.hailSec -= dt;
      if (this.hailSec <= 0) for (const person of this.shown) person.setCheer(0, true);
    }
    for (const person of this.shown) person.update(dt);
    // Unconditional, like the travellers just above — not nested inside
    // updateBusk (where this lived from the deer's own piece until this
    // one). `LEGAL_TRANSITIONS` in journey.ts guarantees an encounter can
    // never sit next to a busk (`walking: ['busking', 'encounter', ...]`,
    // and `closeWalkTune`/`closeBusk` clear tuneMode before 'encounter'
    // starts), so `this.tuneMode` is always null for the entire time a
    // creature is staged and for the entire time it is departing after
    // — the life-signature update (breathing, head-tilt, tail wag) and
    // the departure drift were both dead code outside the ad-hoc
    // forced-busking harness every prior piece's live check used to
    // verify them, in real play a met creature never moved and never
    // actually left, only silently snapping to its next encounter's spot
    // (or a different species' stale ghost staying visible in the
    // background) whenever `placeMeeting` next repositioned it.
    this.updateCreature(dt, travelled);
    this.updateWaiting(dt);
    this.updateNextMet(dt);
    this.updateFarewell(dt);
    this.updatePasser(dt);

    this.updateView(dt);
    this.updateMeeting(dt);
    this.flock.update(dt);
    this.blooms.update(dt);
    if (this.holdGuardSec > 0) this.holdGuardSec -= dt;
    // Not behind an open menu: the walk would start where nobody can see it.
    if (this.holdSec > 0 && !this.hud.isMenuOpen) {
      this.holdSec -= dt;
      if (this.holdSec <= 0) this.resume();
    }

    if (this.festivalBreathSec > 0) {
      this.festivalBreathSec -= dt;
      if (this.festivalBreathSec <= 0 && this.festivalQueue?.length) this.startRehearsal();
    }
    if (this.cheerRestSec > 0) this.cheerRestSec -= dt;
    if (this.festivalCheerSec > 0) {
      this.festivalCheerSec -= dt;
      if (this.festivalCheerSec <= 0) this.showFestivalChoice();
    }
    if (this.festivalPlace) this.updateListeners(dt);

    if (this.performance) {
      if (this.tuneMode === 'busk') {
        this.tuneSimMs += dt * 1000;
        this.updateBusk(dt);
      } else if (this.tuneMode === 'walk' && this.walking && this.journey.phase === 'walking') {
        this.tuneSimMs += dt * 1000;
        this.updateWalkTune(dt);
      } else if (this.tuneMode === 'rehearsal') {
        this.tuneSimMs += dt * 1000;
        this.updateRehearsal(dt);
      }
    } else if (this.listenerSlots.length > 0) {
      // The tune is over; anybody still on the way gets there for the clapping.
      this.updateListeners(dt);
    }

    this.updateAudio();

    // The sky follows the journey's day fraction, damped. The damping
    // constant is long on purpose: the light should change at the pace of
    // an afternoon, and a player who notices the sun moving is watching the
    // wrong thing.
    this.shownDayFraction = towardHour(this.shownDayFraction, this.journey.dayFraction, Math.min(1, dt * 0.9));

    this.world.update(this.journey.s, false, this.catchingUp);
    this.comeToCamp();
    this.campfire?.update(dt, this.app.globals.uTime.value, this.camera);
    this.festivalGrounds?.update(dt, this.app.globals.uTime.value);
    if (this.festivalPlace === 'stage') this.lightTheStage();
    this.updateFields(dt);
    this.updatePageAvoid();
    this.updateSignFoot();
    this.hud.update(dt);
    this.updateCampPage(dt);

    this.saveTimer += dt;
    if (this.saveTimer > 5) {
      this.saveTimer = 0;
      if (!this.restoring) {
        saveJourney(this.journey);
        copyToShelf();
      }
    }
  }

  /**
   * Has the bard reached the next thing worth stopping for?
   *
   * Visited stops are recorded in the journey rather than here, so that
   * walking back and forth over a busking spot cannot farm it and so that
   * a reload does not re-trigger the stop you just left.
   */
  private checkArrivals(): void {
    const stop = nextStop(this.road, this.journey.s - ARRIVE_RADIUS);
    if (!stop) return;
    const near = stop.kind === 'campfire' && this.walksToSeat ? CAMP_TURN_OFF_M : ARRIVE_RADIUS;
    // A plain `includes` rather than a journey helper: this runs every frame,
    // and the journey here is already normalized.
    if (this.journey.visited.includes(stop.id)) return;
    if (Math.abs(stop.s - this.journey.s) > near) return;
    this.arriveAt(stop);
  }

  private arriveAt(stop: RoadStop): void {
    this.currentStop = stop;
    switch (stop.kind) {
      case 'campfire':
        this.setPhase('resting');
        break;
      case 'busk':
        this.setPhase('busking');
        break;
      case 'vista': {
        // A vista is a place you look at, not a state the game enters. The
        // walk stops, the camera hands the frame to the landscape, and the
        // bard plays the tune's last line to it. It was six silent seconds
        // until run 446, and looked like the game had stopped.
        const song = this.walkTune?.song;
        const beatMs = beatIntervalMs(this.tuneBpm);
        this.viewTune = song ? new ViewTune(viewLine(song), beatMs) : null;
        this.closeWalkTune();
        if (song) this.writeStandingLine(song, meetingBeats(song, viewPlaces(song), beatMs));
        this.fadeLayers();
        this.walking = false;
        this.rig.setMood('vista', 1.8);
        this.flock.clear();
        this.bard.setPose('playing', 0.6);
        // Nothing to play is nothing to stop for.
        if (!this.viewTune) this.resume();
        break;
      }
      default:
        this.setPhase('encounter');
        break;
    }
  }

  /**
   * Move the whole stage to a phase, or leave it exactly as it was.
   *
   * The phase graph is a star around `walking`, so anything that is not a
   * legal move from here is a legal move from there. Routing through the hub
   * rather than refusing keeps the postcard tool — which poses the game from
   * a standing start — able to ask for any phase it likes.
   *
   * There is one move even that cannot make: `resting` has no successors,
   * because a day ends once and the way to the next one is a new day, not a
   * transition. So the journey is advanced into a *local* value first and
   * the scene only follows if the machine actually agreed. The alternative,
   * which this file did first, tore the camp down and left the journey
   * sitting in `resting` — the scene and the state machine disagreeing about
   * what was happening, which is the exact failure the header's "it owns no
   * rules" is meant to prevent.
   */
  setPhase(phase: Phase): void {
    const previous = this.journey.phase;
    if (previous === phase) return;

    let next = this.journey;
    if (!canEnter(next, phase)) next = enterPhase(next, 'walking');
    next = enterPhase(next, phase);
    if (next.phase !== phase) return;

    // The new state is committed before the old phase is torn down, because
    // tearing a busk down banks the last fraction of a coin into the journey
    // and committing afterwards would throw that write away.
    this.journey = next;
    const crowd =
      previous === 'busking' && phase === 'walking'
        ? this.listenerSlots.filter((slot) => !slot.away).map((slot) => slot.person)
        : [];
    const met = previous === 'encounter' && phase === 'walking' ? [...this.shown] : [];
    if (previous === 'busking') this.closeBusk();
    if (previous === 'walking') this.closeWalkTune();
    if (previous === 'resting') this.strikeCamp();
    this.disperse();
    this.waveOff(crowd);
    if (met.length > 0) this.partFrom(met);

    this.rig.setMood(PHASE_TO_MOOD[phase], 1.6);
    this.walking = phase === 'walking';
    // The meeting's air goes with the meeting; the crossfade in
    // updateFields lets it settle rather than vanish.
    this.metAir = null;
    this.metStar = false;
    this.campSky = null;
    this.holdSec = 0;
    this.closeMeetingTune();
    this.dropPay();
    // Square back onto the road by default. The two moments that turn him off
    // it say so below, and both are moments he is *with* somebody.
    this.facing = 0;
    // The fire's own pose waits for `makeCamp`: he has to get to the log first.
    if (phase !== 'resting') this.bard.setPose(phase === 'busking' ? 'playing' : 'walking', 0.6);
    this.hud.setMode(phase === 'waking' ? 'walking' : phase);

    if (phase === 'busking') {
      this.startBusk();
      this.gatherListeners();
    }
    if (phase === 'encounter') {
      const met = this.startEncounter();
      this.placeMeeting(met);
      this.meetingTune = this.tuneForMeeting(met);
      if (this.pay && this.payer) {
        this.heldCoin = new HeldCoin(this.hudHost);
        this.hud.awaitCoins(true);
        this.heldOver = this.payer.headTop;
      }
      this.metAir = meetingAir(met);
      // Nobody stood (weather, an unstaged line): no turn toward an empty
      // field on a tall screen (task 305). Called inside the same frame as
      // the setMood above, so the blend starts from the same place.
      if (!meetingFigureFor(met)) this.rig.setMood(encounterMood(false), 1.6);
      const skyThing = meetingSky(met);
      if (skyThing) this.placeInSky(encounterMood(meetingFigureFor(met) !== null), skyThing);
      this.fadeLayers();
    }
    // The deer leaves when the walk resumes — without hurrying, which is
    // the line. The drift itself runs in updateDeer.
    if (phase !== 'encounter' && this.creatureDrift) this.creatureDrift.departing = true;
    if (phase === 'resting') {
      // A road with never a quiet moment: the fire's page tells of it.
      if (this.left) this.hud.setCoins(this.journey.coins);
      this.left = null;
      this.makeCamp();
      this.fadeLayers();
    }
    if (phase === 'walking') {
      this.hud.clearSay();
      this.startWalkingTune(previous === 'encounter');
    }
  }

  /** One frame of a view. It waits behind an open menu, like every other stop. */
  private updateView(dt: number): void {
    const view = this.viewTune;
    if (!view || this.hud.isMenuOpen) return;
    const note = view.tick(dt * 1000);
    if (note) this.playViewNote(note, 'good');
    this.moveStandingLine(dt, view.played);
    if (view.done) this.resume();
  }

  /** A note at a view: heard, seen in the hand, and a bird out of the grass. */
  private playViewNote(note: ViewNote, struck: 'perfect' | 'good'): void {
    const view = this.viewTune;
    if (!view) return;
    this.notes.strike(view.played - 1, struck);
    this.bard.pluck(1);
    this.world.pushView();
    this.sound(note, MELODY_GAIN);
    const { from, to } = birdPath(view.played - 1, view.notes.length, birdHeight(view.notes, note.semitone));
    this.flock.send(this.ahead(from, true), this.ahead(to, false));
  }

  /** The tune the walk broke off goes on at a meeting, from the note it had come to. */
  private tuneForMeeting(met: EncounterDef): MeetingTune {
    const { song, place } = this.brokeOffAt ?? { song: this.roadSong(), place: 0 };
    const beatMs = beatIntervalMs(this.tuneBpm);
    this.writeStandingLine(song, meetingBeats(song, meetingPlaces(song, place), beatMs), STANDING_LEAD_MS);
    return new MeetingTune(meetingLine(song, place), partFor(met.id, this.knownHere), beatMs, this.pay !== null);
  }

  /** The line on the staff, so that the next note is there to be seen and tapped, as everywhere else. */
  private writeStandingLine(song: Song, beats: SongBeat[], leads?: readonly number[]): void {
    this.standingStaff = new MeetingStaff(beats);
    const steps = beats.map((beat) => (beat.rest ? null : stepInKey(beat.semitone, songKey(song))));
    this.notes.setHeadsAlpha(1);
    this.notes.setKey(songKey(song));
    this.notes.setBeats(beats, revealLeads(this.scaffold, steps, steps.length, { struggling: false, lost: false, key: songKey(song) }, leads));
    this.notes.setActive(true);
  }

  /** One frame of it: the next note comes to the barline, and stands there. */
  private moveStandingLine(dt: number, played: number): void {
    if (!this.standingStaff) return;
    this.standingStaff.tick(dt * 1000, played);
    this.notes.setWaiting(this.standingStaff.waiting(played), this.standingStaff.stoodMs);
    this.notes.update(this.standingStaff.nowMs);
  }

  private closeMeetingTune(): void {
    this.meetingTune = null;
    this.closeStandingLine();
  }

  private closeStandingLine(): void {
    if (!this.standingStaff) return;
    this.standingStaff = null;
    this.notes.setWaiting(null);
    this.notes.setActive(false);
  }

  /** One frame of a meeting's tune: what they give back, and the end of a line that was played. */
  private updateMeeting(dt: number): void {
    const tune = this.meetingTune;
    if (tune && this.heldCoin && this.payer) this.heldCoin.place(this.onGlass(this.payer.group, this.heldOver));
    if (!tune || this.hud.isMenuOpen) return;
    this.moveStandingLine(dt, tune.played);
    // A line played to its end is the end of the stop, and not before.
    if (tune.over) this.holdSec = Math.max(this.holdSec, 1);
    const step = tune.tick(dt * 1000);
    if (step?.kind === 'pay') this.takePay();
    if (step?.kind === 'done') this.resume();
    if (step?.kind !== 'back' || !tune.backVoice) return;
    this.metHears(true);
    this.metPlays(tune.backVoice, step.note, true);
    this.noteAcross(step.note, true);
  }

  /** A tap at a meeting: the next note, and whoever is there takes it up. */
  private playMeetingNote(tune: MeetingTune): void {
    const note = tune.tap();
    if (!note) return;
    this.notes.strike(tune.played - 1, 'perfect');
    if (tune.played === 1) this.bard.setPose('playing', 0.5);
    const coming = this.standingStaff?.comingMs(tune.played) ?? 0;
    this.holdSec = Math.max(this.holdSec, (coming + MEETING_PATIENCE_MS) / 1000);
    this.bard.pluck(1);
    this.sound(note, MELODY_GAIN);
    touchTick();
    this.metHears();
    if (tune.voice) this.metPlays(tune.voice, note, false);
    this.noteAcross(note, false);
    this.heldCoin?.note(tune.played / tune.notes.length);
  }

  /** Whoever of those met holds the coin: the one in the middle. */
  private get payer(): Traveller | undefined {
    return this.shown[Math.floor(this.shown.length / 2)];
  }

  /** The line is played: the coin goes to the purse, and they are glad of it. */
  private takePay(): void {
    const { pay, heldCoin } = this;
    this.pay = null;
    this.heldCoin = null;
    if (!pay) return;
    this.hailSec = 0;
    this.journey = earn(this.journey, pay.coins, pay.delight);
    saveJourney(this.journey, true);
    for (const person of this.shown) person.setCheer(0.7, true);
    const landed = this.coinLanded;
    if (heldCoin) heldCoin.pay(this.hud.purseAt, Math.min(3, pay.coins), landed);
    else landed();
  }

  private readonly coinLanded = (): void => {
    this.hud.coinsLand(this.journey.coins);
    const destination = this.musicBus ?? this.master;
    if (this.ctx && destination) playCoin(this.ctx, destination);
  };

  /** The stop is over with the coin not given: back in the pocket, and nothing said. */
  private dropPay(): void {
    if (this.pay) this.hud.setCoins(this.journey.coins);
    // Not when it is paid and still in the air: that one lands by itself.
    if (this.heldCoin) this.hud.awaitCoins(false);
    this.pay = null;
    this.heldCoin?.putAway();
    this.heldCoin = null;
  }

  private metPlays(voice: MeetingVoice, note: ViewNote, alone: boolean): void {
    const { ctx } = this;
    const destination = this.musicBus ?? this.master;
    if (!ctx || !destination) return;
    const hz = semitoneToFrequency(AUDIO_MANIFEST.rootFrequencyHz, note.semitone);
    playMeetingVoice(ctx, destination, voice, hz, (note.beats * beatIntervalMs(this.tuneBpm)) / 1000, alone);
  }

  /** Whoever is met shows that a note reached them, or is `theirs`. */
  private metHears(theirs = false): void {
    for (const person of this.shown) person.onBeat();
    const animal = this.creatureDrift && this.creatures.get(this.creatureDrift.figure);
    if (theirs) animal?.heard.sing();
    else animal?.heard.note();
    animal?.young?.heard.note();
    // The weather, or the star: whatever is there instead of somebody.
    this.rings.note(this.app.globals.uTime.value);
    for (const { field } of this.fields) field.setRings(this.rings.at);
  }

  /** The note, seen going from the one who played it to the other. With nobody there it goes up. */
  private noteAcross(note: ViewNote, back: boolean): void {
    const tune = this.meetingTune;
    if (!tune) return;
    const him = this.onGlass(this.bard.group, 1);
    const animal = this.creatureDrift && this.creatures.get(this.creatureDrift.figure);
    // By turns, when there are two or three of them.
    const person = this.shown[tune.played % Math.max(1, this.shown.length)];
    const them = person
      ? this.onGlass(person.group, 1.2)
      : animal
        ? this.onGlass(animal.group, 0.6)
        : this.metStar
          ? this.skyOnGlass(this.metStarDir)
          : { x: him.x + pageViewport().width * 0.12, y: him.y - 90 };
    driftNote(this.hudHost, back ? them : him, back ? him : them, note.beats, birdHeight(tune.notes, note.semitone));
  }

  /** Where something in the sky is on the page. */
  private skyOnGlass(dir: Vector3): Glass {
    const { width, height } = pageViewport();
    const at = this.avoidScratch.copy(this.rig.camera.position).addScaledVector(dir, 100).project(this.rig.camera);
    return { x: ((at.x + 1) / 2) * width, y: Math.max(34, ((1 - at.y) / 2) * height) };
  }

  /** Where a figure is on the page, `up` metres above its feet. While the camera still turns to it, the edge it will come in by. */
  private onGlass(figure: Object3D, up: number): Glass {
    const { width, height } = pageViewport();
    figure.getWorldPosition(this.avoidScratch);
    this.avoidScratch.y += up;
    this.avoidScratch.project(this.rig.camera);
    const inside = (at: number, size: number): number => Math.min(size - 28, Math.max(28, at));
    return {
      x: inside(((this.avoidScratch.x + 1) / 2) * width, width),
      y: inside(((1 - this.avoidScratch.y) / 2) * height, height),
    };
  }

  /** A note of the walk was played: the lane flowers for it, up ahead (actors/Blooms.ts). */
  private bloom(beat: SongBeat): void {
    this.sinceNoteSec = 0;
    const index = this.bloomed++;
    const wide = isWideFrame(this.rig.camera.aspect);
    const { u, s, size } = bloomSpot(
      index,
      beat.semitone,
      wide,
      this.journey.s,
      this.road.stops,
      this.passer !== null && passerNeedsVerge(this.passer.s - this.journey.s),
      { roadAt: (at) => sampleRoad(this.road, at), side: this.rig.walkSide },
    );
    // Not among the camp's stones.
    if (s > this.road.lengthM - BLOOM_CAMP_M) return;
    // On the bridge, by the rail. On a wide screen that is behind the staff, so there they float beside it.
    const room = wide ? Infinity : this.world.laneRoomAt(s);
    const across = Math.max(-room, Math.min(room, u));
    const x = sampleRoad(this.road, s).x + across;
    const at = new Vector3(x, this.world.drawnHeight(s, across), s);
    this.blooms.open(at, size, BLOOM_COLORS[index % BLOOM_COLORS.length]);
  }

  /**
   * A note of the walk was played. If it ended a line, birds go up from the
   * grass ahead and call that note back (core/roadAnswer.ts).
   */
  private answerLine(beat: SongBeat): void {
    const { walkTune } = this;
    if (!walkTune) return;
    // The line that leads into a breath is the one to answer: then there is time to look up.
    const untilMs = untilBreathMs(walkTune, beat);
    const last = untilMs <= 4 * beatIntervalMs(this.tuneBpm) + 1;
    // Past a view the tune's name hangs in a top corner, where these birds would cross it: the next line has them.
    const named = this.hud.journalHoldLeft > 0 && this.world.viewSideAt(this.journey.s);
    const free = !named && this.nothingAhead() && (last || untilMs > ANSWER_GAP_MS);
    const count = this.roadAnswer.hit(sungIndex(walkTune, beat.index), beat.hitTimeMs, free);
    if (count === 0) return;
    const side = this.answerSide;
    this.answerSide = -side;
    const paths = Array.from({ length: count }, (_, i) => {
      const { from, to } = answerPath(i, side);
      return { from: this.ahead(from, true), to: this.ahead(to, false) };
    });
    const { heading } = this.subject;
    this.flock.scatter(paths, new Vector3(Math.sin(heading), 0.06, Math.cos(heading)));
    const destination = this.musicBus ?? this.master;
    if (!this.ctx || !destination) return;
    const hz = birdPitchHz(semitoneToFrequency(AUDIO_MANIFEST.rootFrequencyHz, beat.semitone));
    playBirdCall(this.ctx, destination, hz, this.ctx.currentTime + ANSWER_CALL_SEC);
  }

  /** Nothing is about to happen by itself; if something is, the sky is that thing's. */
  private nothingAhead(): boolean {
    const { s, visited } = this.journey;
    return !this.road.stops.some((stop) => stop.s > s && stop.s - s < ANSWER_CLEAR_M && !visited.includes(stop.id));
  }

  /** A place given as metres right, up and forward of the bard, in the world. */
  private ahead(place: { right: number; up: number; forward: number }, onGround: boolean): Vector3 {
    const { position, heading } = this.subject;
    const sin = Math.sin(heading);
    const cos = Math.cos(heading);
    const x = position.x + sin * place.forward - cos * place.right;
    const z = position.z + cos * place.forward + sin * place.right;
    return new Vector3(x, (onGround ? roadSurfaceHeight(this.road, x, z) : position.y) + place.up, z);
  }

  private leaveView(): void {
    this.viewTune = null;
    this.closeStandingLine();
    const { heading } = this.subject;
    this.flock.leave(new Vector3(Math.sin(heading), 0.35, Math.cos(heading)));
  }

  /** Leave the current stop and start walking again. */
  resume(): void {
    // Leaving a meeting, he sets off rather than striding off: the camera
    // is still turned toward whoever he met (task 304).
    if (this.journey.phase === 'encounter') this.settingOffSec = 0;
    if (this.currentStop) {
      // `visitStop` de-duplicates and keeps the list under the cap the save
      // loader enforces, so a fast double resume cannot record a stop twice.
      this.journey = visitStop(this.journey, this.currentStop.id);
      this.currentStop = null;
    }
    if (this.journey.phase === 'walking') {
      // A vista never left `walking`, so there is no transition to make —
      // only the pause to lift, the camera to hand back, and the tune to
      // pick up again.
      this.walking = true;
      this.holdSec = 0;
      this.leaveView();
      this.bard.setPose('walking', 0.8);
      this.rig.setMood('walking', 1.8);
      this.startWalkingTune(true);
      return;
    }
    this.setPhase('walking');
  }

  /**
   * Walk on from the fire into the night — the moonlit road (DESIGN.md,
   * "The true goal": hybrid pacing). `startNextLeg` owns the journey side
   * (resting-only, resets the road-shaped fields, keeps the day's purse);
   * this owns the scene's half: strike the camp, lay the new road, and set
   * out at dusk. The sky needs no seam — a leg's first light *is* dusk
   * (`dayFractionAt`'s night arc), which is exactly where the evening
   * already stood, so the shown fraction carries straight on.
   *
   * Nothing gates it and nothing here rewards it beyond the walk itself;
   * the kindness constraint lives in what is absent (see startNextLeg).
   */
  walkOn(): void {
    // Mid-rehearsal the fire is listening; the door is not offered then
    // (the page is folded), but a stale callback must still refuse.
    if (this.journey.phase !== 'resting' || this.performance) return;
    const next = startNextLeg(this.journey);
    if (next.legIndex === this.journey.legIndex) return;
    this.journey = fromTrailhead(next);

    this.strikeCamp();
    this.currentStop = null;
    this.disperse();

    // A new leg is a new road, and a new road is a new world: the streamer
    // and the travellers are both built around one road's seed, so both are
    // rebuilt — the same construction a resumed moonlit leg gets, which is
    // what keeps walking on and reloading indistinguishable.
    const walked = roadWalked(this.journey);
    this.road = generateRoad(walked.seed, walked.key);
    this.blooms.clear();
    this.scene.remove(this.world.group);
    this.world.dispose();
    this.world = this.buildWorld();
    // The water's program went with the old world, and this road may have a river.
    this.world.warmWater(0.5);
    for (const person of this.people) {
      this.actors.remove(person.group);
      person.dispose();
    }
    this.people.length = 0;
    this.disposeMet();
    this.buildPeople();

    // Tomorrow's promise keeps from the new road's end — same profile (the
    // next day is the same day), new heading to hang it on.
    const roadEnd = sampleRoad(this.road, this.road.lengthM);
    this.sky.setTomorrowRoad(
      tomorrowSkyline(this.journey.dayKey),
      Math.sin(roadEnd.heading),
      Math.cos(roadEnd.heading),
    );

    this.world.update(this.journey.s);
    this.syncSubject();
    // An instrument found at this fire is held out on the road from it, tonight as
    // tomorrow; the first note waits while that is looked at.
    // So is a cloak, on its own roads.
    const found = newlyFound(this.journey) !== null || cloakWithinReach(this.journey) !== null;
    if (found) this.tuneOpened = false;
    this.setPhase('walking');
    // At dusk again, even from a fire that burned until dawn.
    this.shownDayFraction = this.journey.dayFraction;
    // The new road starts elsewhere in world space: cut to it rather than
    // fly across the gap. The resting→walking blend still settles it.
    this.rig.cut();
    // The moonlit road introduces itself the way the morning's did.
    if (found) this.showSign(true);
    else this.hud.say(`${roadName(this.road.seed)}, by moonlight.`, 6);
    if (!this.restoring) saveJourney(this.journey, true);
  }

  /** The road's sign, with whatever may be pressed on it. */
  private showSign(setting: boolean): void {
    const other: 0 | 1 = activeBookmark() === 1 ? 0 : 1;
    const sign = roadSign(this.journey, this.road, allSongWalks(), setting);
    this.hud.showSign(
      sign,
      hasJourneyRecord(other)
        ? { label: BOOKMARK_NAMES[other], open: () => this.switchBookmark(other) }
        : undefined,
      () => {
        this.hud.putSignAway();
        if (sign.offer) this.takeOut(sign.offer);
        else if (sign.cloak) this.hud.openCloaks();
      },
    );
  }

  /** The streamed world for the current road, added to the scene. */
  private buildWorld(): WorldStreamer {
    const world = new WorldStreamer(this.road, this.app.globals, {
      foliageDensity: this.app.quality.foliageDensity,
      castShadows: this.app.quality.shadows,
      ahead: this.app.quality.tier === 'low' ? 5 : 7,
      behind: this.app.quality.tier === 'low' ? 2 : 3,
      festival: this.festivalAhead(),
      campfires: this.journey.campfires,
    });
    this.scene.add(world.group);
    return world;
  }

  /** The four who may stop at this road's busk, one of each silhouette. See `people`. */
  private buildPeople(): void {
    this.sendPasserOff();
    this.passersDue = passerSpots(this.road.stops);
    for (const person of buildBuskCompany(this.app.globals, this.journey.campfires, this.road.seed)) {
      person.group.visible = false;
      this.people.push(person);
      this.actors.add(person.group);
    }
  }

  // --- input -------------------------------------------------------------

  /**
   * The one verb.
   *
   * Every tap starts the audio if it has not started, because a browser
   * only hands out an AudioContext inside a gesture and this is the only
   * gesture the game has.
   *
   * `lagMs` is how long the event waited in the queue before this handler
   * ran (core/inputLag.ts, task 277): a note is judged where the finger
   * landed, not where a busy frame let the handler catch up.
   */
  private tap(lagMs = 0): void {
    this.startAudio();
    this.hud.putSignAway();
    // At a view the thumb goes on playing: every tap is the next note.
    if (this.viewTune) {
      const note = this.viewTune.tap();
      if (note) {
        this.playViewNote(note, 'perfect');
        touchTick();
      }
      return;
    }
    // And so it does for somebody met (M78): a line played ends the stop, and
    // so does standing still.
    if (this.meetingTune) {
      this.playMeetingNote(this.meetingTune);
      return;
    }
    // A busk's thanks: no tune is running, and the tap means "walk on". Not
    // from a thumb still going from the tune: it ends by itself for that one.
    if (this.holdSec > 0) {
      if (this.holdGuardSec <= 0 && !this.drumming.going) this.resume();
      return;
    }
    // Arriving, the thumb is still playing. Its last taps must not start the
    // rehearsal, or fold a page nobody has seen yet.
    if (this.journey.phase === 'resting' && !this.performance) {
      if (this.campPageWaitSec !== null) {
        if (this.campPageWaitSec > CAMP_TAP_DEAF_SEC && !this.drumming.going) this.openTonightsPage();
        return;
      }
      if (this.festivalCheerSec > 0) return;
      if (this.hud.isChoiceUp) return this.cheerAgain();
      if (this.hud.isPageArriving) return this.hud.hurryPage();
    }
    // Between two songs of the set a tap means "go on".
    if (this.journey.phase === 'resting' && !this.performance && this.festivalQueue) {
      this.startRehearsal();
      return;
    }
    // At the fire with nothing left to ask, a tap re-opens tonight's page —
    // the fire's one surface, and the walk-on door with it. Without this, a
    // page folded away (or a rehearsal finished, which folds it) would put
    // the moonlit road out of reach until a reload relit the fire.
    if (this.journey.phase === 'resting' && !this.performance && !this.hud.isPageOpen) {
      this.openTonightsPage();
      return;
    }
    if (this.performance) this.playNote(lagMs);
  }

  /**
   * The campfire rehearsal (DESIGN.md's mastery ladder, made a nightly
   * occasion): one pass of a tune they know, seated at the fire. It starts
   * written, its first note waiting, and the notes leave as they are played
   * (`LeavingInk`, run 529). A stumble brings them back until a few more are
   * found, and the journal writes the night warmly whatever happened. One attempt
   * per fire, so the asking stays an occasion.
   */
  private startRehearsal(): void {
    const onStage = this.festivalPlace === 'stage';
    // Raised early by a tap during the breath, or by the breath running
    // out: either way the wait is over.
    this.festivalBreathSec = 0;
    const biome = biomeAt(this.road, this.journey.s);

    // The festival eve turns the one attempt into the set: the carried
    // songs in carried order, each performed AS IT STANDS: the notes leave
    // while it is played as far as that song has earned, and a still-learning
    // one keeps its ink. At an ordinary fire they leave altogether.
    let song: Song;
    if (isFestivalEve(this.journey)) {
      if (!this.festivalQueue) {
        this.festivalQueue = this.festivalSongs();
        this.festivalPlayed = 0;
        this.festivalHeard = [];
        this.festivalHits = 0;
      }
      song = this.festivalQueue[0];
      this.ink = new LeavingInk(this.headsEarnedBy(song));
    } else {
      song = this.heartTune() ?? songForPass(this.journey.songChoice, biome, 0);
      this.ink = new LeavingInk();
    }
    this.inkBackFor = -1;
    const instrument = this.instrument();

    this.tuneBpm = BASE_BPM * instrument.tempoFeel;
    this.tuneBeatsPerBar = song.beatsPerBar;
    this.tuneFirstBarMs = firstBarMs(song, this.tuneBpm);
    this.tuneKey = song.key === undefined ? null : songKey(song);
    this.beats = expandSong(song, this.tuneBpm);
    this.performance = createPerformance();
    this.hitsBeforeTune = 0;
    this.tuneMode = 'rehearsal';
    this.rehearsalSong = song;
    if (onStage) {
      this.hushApplause?.();
      this.hushApplause = null;
      this.crowdBeats = crowdBeats(song, this.tuneBpm, 1);
      this.crowdSounded = 0;
      this.crowdShown = 0;
      for (const slot of this.listenerSlots) {
        slot.joinsMs = Number.NaN;
        slot.person.setCheer(0, true);
      }
      this.bard.setPose('playing', 0.5);
    }
    this.walkTune = null;
    this.anchorNewTune(tuneLeadSec(this.beats));
    if (!this.festivalQueue && !this.posed) this.wait.begin(this.beats, Number.NEGATIVE_INFINITY);
    this.rehearsalEndMs =
      this.beats[this.beats.length - 1].hitTimeMs + lateWindowMs() + BUSK_TAIL_MS;

    this.tuneNotesPerPass = song.notes.length;
    this.refreshLeads();
    this.applyHeadsAlpha();
    this.notes.setInstrument(instrument);
    // The song's key rides with its beats (task 165): a Book Two song's
    // paper carries its signature and spells its steps; every Book One
    // song resolves to C and takes the signature down.
    this.notes.setKey(songKey(song));
    this.notes.setBeats(this.beats, this.tuneLeads);
    this.notes.setActive(true);
    this.hud.hidePage();
    this.hud.sayTune(
      song.id,
      this.festivalQueue ? `${song.title}, for the festival.` : `${song.title}, for the fire.`,
      5,
    );
  }

  /**
   * On the stage the light that matters is the lamps', not the fire twelve
   * metres off: the shader's one near light hangs over the edge of the boards,
   * so the faces turned up to him are lit. Set after the campfire has set it.
   */
  private lightTheStage(): void {
    const { uHearthPosition, uHearthColor, uHearthRadius, uHearthStrength } = this.app.globals;
    const { heading } = this.subject;
    uHearthPosition.value.copy(this.stageAt);
    uHearthPosition.value.x += Math.sin(heading) * STAGE_LAMP.ahead;
    uHearthPosition.value.z += Math.cos(heading) * STAGE_LAMP.ahead;
    uHearthPosition.value.y += STAGE_LAMP.up;
    uHearthColor.value.setHex(STAGE_LAMP.color);
    uHearthRadius.value = STAGE_LAMP.radius;
    uHearthStrength.value = STAGE_LAMP.strength;
  }

  /** The set the festival asks for. */
  private festivalSongs(): Song[] {
    const biome = biomeAt(this.road, this.journey.s);
    const fallback = songForPass(this.journey.songChoice, biome, 0).id;
    // Dedupe on the RESOLVED song: a carried id this build no longer
    // knows (a newer build's song, a renamed one) falls back to the
    // rotation's tune, and two unknowns must not make the festival
    // hear the same fallback twice.
    const resolved = new Map<string, Song>();
    for (const id of festivalSetList(
      allSongWalks(),
      this.journey.songChoice,
      fallback,
      this.journey.festivalHeard,
      BOOK_TWO_SONGS.map((song) => song.id),
      this.journey.known,
    )) {
      const song = songForPass(id, biome, 0);
      if (!resolved.has(song.id)) resolved.set(song.id, song);
    }
    return [...resolved.values()];
  }

  /**
   * Up the grounds and on to the boards, behind a moment of dark: it is twelve
   * metres, and he would only slide there (run 523). The first song begins as it lifts.
   */
  private takeTheStage(): void {
    if (this.festivalPlace !== 'edge') return;
    this.startAudio();
    this.hud.hidePage();
    const grounds = this.festivalGrounds;
    this.hud.curtain(() => {
      // Midnight may have struck the camp meanwhile.
      if (!grounds || this.festivalGrounds !== grounds || this.performance) return;
      this.festivalPlace = 'stage';
      this.toSeat = null;
      this.syncSubject();
      this.rig.setMood('busking', 0);
      this.rig.cut();
      this.startRehearsal();
    });
  }

  private updateRehearsal(dt: number): void {
    const performance = this.performance;
    if (!performance) return;
    const now = this.tuneNowOrHeld(dt);
    if (!this.festivalQueue && this.wait.heldMs > HEART_LEFT_MS && !this.hud.isMenuOpen) return this.finishRehearsal(true);

    const result = tickPerformance(performance, now, this.beats, this.judgingConfig());
    this.notesWentBy(result.missed);
    this.inkForMissed(result.missed.length);

    if (this.festivalPlace === 'stage') {
      this.callOver((this.festivalHits + performance.hits) * FESTIVAL_EAGER);
      this.crowdKeepsTime(now, performance.hits);
    }

    this.bard.setWarmth(performance.warmth);
    this.notes.update(now);

    if (now > this.rehearsalEndMs) this.finishRehearsal();
  }

  /** `left`: nobody went on with it, so nothing is said or written about it. */
  private finishRehearsal(left = false): void {
    const performance = this.performance;
    const song = this.rehearsalSong;
    if (!performance || !song) return;

    const notes = song.notes.filter((note) => !note.rest).length;
    // The festival is told of what was played, not of what was remembered.
    const ink = this.festivalQueue ? null : this.ink;
    this.ink = null;
    const line = rehearsalLine(song.title, ink ? ink.share(performance.hits, notes) : performance.hits / Math.max(1, notes));
    this.stopWaiting();
    this.performance = null;
    this.tuneMode = null;
    this.rehearsalSong = null;

    // The festival set: write each song's line, then either raise the next
    // tune or close the evening. `noteFestival` is what retires the eve —
    // ordinary fires resume tomorrow, and the post-festival choice (the
    // arc's next piece) has a lifetime fact to hang from.
    if (this.festivalQueue) {
      this.journey = recordEntry(this.journey, { kind: 'festival', line });
      this.festivalPlayed += 1;
      this.festivalHeard.push(song.id);
      this.festivalHits += performance.hits;
      this.festivalQueue.shift();
      for (const slot of this.listenerSlots) slot.person.setClapping(false);
      // Nobody walks thirteen roads to be met with silence.
      this.thankHim(Math.max(0.5, thanksFor(performanceSummary(performance))), FESTIVAL_CHEER_SEC);
      if (this.festivalQueue.length > 0) {
        // A breath between songs (task 282): the line is read in quiet,
        // then the next title is raised. Raising it in the same frame
        // replaced the line before anyone could read it.
        this.notes.setActive(false);
        // The breath follows the line's real (reading) hold, task 285.
        this.festivalBreathSec = festivalBreathAfter(this.hud.say(line, FESTIVAL_LINE_HOLD_SEC));
        return;
      }
      const closing = festivalClosingLine(this.festivalPlayed);
      this.festivalQueue = null;
      this.journey = noteFestival(noteRehearsal(recordEntry(this.journey, { kind: 'festival', line: closing })), this.festivalHeard);
      saveJourney(this.journey, true);
      this.notes.setActive(false);
      this.notes.setHeadsAlpha(1);
      // The night the festival is performed, Book Two takes its shelf.
      this.refreshSongbook();
      this.bard.setPose('walking', 0.5);
      // Seen before it is asked about: they cheer, and the lamps burn.
      this.hud.say('They cheered until the lanterns shook.', FESTIVAL_CHEER_SEC);
      this.festivalCheerSec = FESTIVAL_CHEER_SEC;
      return;
    }

    const heard = !left && performance.hits > 0;
    if (heard) this.heartHeard = { line, id: song.id };
    if (heard) this.journey = recordEntry(this.journey, { kind: 'rehearsal', line });
    this.journey = noteRehearsal(this.journey, song.id);
    saveJourney(this.journey, true);
    this.notes.setActive(false);
    this.notes.setHeadsAlpha(1);
    // The page comes back by itself, as it does after the line.
    this.campPageWaitSec = heard ? CAMP_PAGE_WAIT_SEC - this.hud.say(line, 5) : 0;
  }

  /**
   * Notes nobody tapped. They dim, and while somebody is playing each one also
   * takes back a step toward losing its letter (core/scaffold.ts). Saved with
   * the next hit: a lost one is only a letter that goes a tap sooner.
   */
  private notesWentBy(missed: readonly number[]): void {
    if (missed.length === 0) return;
    const playing = this.attention.passed(globalThis.performance.now());
    for (const index of missed) {
      this.notes.soften(index);
      if (!playing) continue;
      this.outOfStep.wentBy();
      const beat = this.beats.find((b) => b.index === index);
      const step = beat && !beat.rest ? stepInKey(beat.semitone, this.tuneKey) : null;
      if (step !== null) passedBy(this.scaffold, step);
    }
    this.followIfLost();
  }

  /** Somebody is looking for the notes and finding them too late: go at their pace. */
  private followIfLost(): void {
    if (!this.outOfStep.lost || this.wait.beat || this.posed) return;
    this.outOfStep.forget();
    this.wait.follow(this.beats, this.tuneNowMs(), this.performance?.noteIndex);
  }

  private playNote(lagMs: number): void {
    const performance = this.performance;
    if (!performance) return;
    // Judged at the touch, not at dispatch. The pluck below still sounds
    // now: the ear can't be sent back in time, only the judge.
    // A note that is standing still has no timing to be late for.
    const now = this.tuneNowMs() - (this.wait.heldMs > 0 ? 0 : lagMs);
    const beat = pickBeat(performance, this.beats, now);
    // A tap between notes is not charged. There is no penalty for drumming
    // along, and no sound either: a click with no note behind it would teach
    // the player that the tune is somewhere it is not. The ring at the finger
    // (ui/touchRing.ts) is the same for every touch, so it says nothing here.
    // It is remembered, though: a note hit among stray taps still sounds and
    // pays, but takes no letter away (core/attention.ts).
    const touchedMs = globalThis.performance.now() - lagMs;
    if (!beat) {
      // Before the tune has begun there is nothing on the staff to have missed.
      // Nor in a breath between two verses: a thumb that keeps the beat through it is keeping time.
      if (now >= 0 && !isBreath(this.beats, now) && this.attention.stray(touchedMs)) {
        this.outOfStep.tapped(false);
        this.followIfLost();
      }
      return;
    }

    const judgement = judge(beat, now);
    applyJudgement(performance, judgement, this.judgingConfig(), { beatIndex: beat.index });

    // A note that stood waiting was not late for the tune, but it was still
    // being looked for, and it would have waited for anybody's tap.
    const found = this.wait.foundLate ? 'late' : judgement;
    this.outOfStep.tapped(found === 'perfect' || found === 'good');
    // Asked before this tap is counted: a phone put down for a while says nothing.
    const sought = this.wait.sought && this.wait.beat?.index === beat.index && this.attention.passed(touchedMs);
    const learned = this.attention.hit(found, touchedMs);
    if (this.ink && judgement !== 'miss') {
      this.ink.found(learned);
      this.applyHeadsAlpha();
    }
    if (learned) {
      const step = stepInKey(beat.semitone, this.tuneKey);
      if (step !== null) {
        encounter(this.scaffold, step);
        saveScaffold(this.scaffold);
      }
    } else if (sought) {
      // It would have gone by, so it takes back what a note gone by does.
      const step = stepInKey(beat.semitone, this.tuneKey);
      if (step !== null) passedBy(this.scaffold, step);
    }

    if (judgement === 'miss') {
      // A recall stumble returns one level of heads at once, on the walk, at
      // the fire and at the festival; a few found in time send it away again.
      this.inkForMissed(1);
      this.notes.soften(beat.index);
      return;
    }

    this.wait.played(this.beats, beat.index);
    this.followIfLost();
    // An early tap on the next tune's first note belongs to the next tune.
    this.turnTune(beat.index);
    if (performance.hits - this.hitsBeforeTune >= TUNE_PLAYED_HITS && !this.journey.tunes.includes(this.playingId)) {
      this.journey = noteTune(this.journey, this.playingId);
    }
    // They have it. The hint is not needed again, and comes down if it is up.
    this.everHinted = true;
    if (this.hintUp) {
      this.hintUp = false;
      this.hud.clearSay();
    }
    this.notes.strike(beat.index, judgement);
    this.bard.pluck(judgement === 'perfect' ? 1 : 0.75);
    this.sound(beat);
    touchTick();
    if (this.tuneMode === 'walk') {
      this.bloom(beat);
      this.answerLine(beat);
      if (this.creatureDrift?.escort) this.creatures.get(this.creatureDrift.figure)?.heard.note();
    } else if (this.tuneMode === 'busk' || this.festivalPlace === 'stage') this.crowdHums(beat);
  }

  /** How far `song` has earned its note heads away (core/mastery.ts). */
  private headsEarnedBy(song: Song): HeadsLevel {
    const steps = new Set<number>();
    for (const note of song.notes) {
      const step = note.rest ? null : stepInKey(note.semitone, songKey(song));
      if (step !== null) steps.add(step);
    }
    return headsLevel(this.scaffold, [...steps], songWalksFor(song.id));
  }

  /**
   * The walking tune's ink, as far as it has been earned by now. Only a *pinned*
   * song can lose it: carrying is the by-heart claim, and the wander rotation's
   * tunes were never carried (core/mastery.ts's header). It is written when the
   * tune sets out and leaves as it is played, as at the fire (M201, run 617).
   */
  private refreshHeads(song: Song): void {
    const earned = this.journey.songChoice === song.id ? this.headsEarnedBy(song) : 0;
    if (earned === 0) this.ink = null;
    else if (this.ink) this.ink.most = earned;
    else this.ink = new LeavingInk(earned);
    this.applyHeadsAlpha();
  }

  private applyHeadsAlpha(): void {
    this.notes.setHeadsAlpha(HEADS_ALPHA[this.ink?.level ?? 0]);
  }

  /** Notes missed or gone by, and one looked for: on an empty staff it has to be there to be found. */
  private inkForMissed(missed: number): void {
    if (!this.ink) return;
    const held = this.wait.beat;
    const sought = held !== null && this.wait.foundLate && this.inkBackFor !== held.index;
    if (sought) this.inkBackFor = held.index;
    const stumbles = missed + (sought ? 1 : 0);
    for (let i = 0; i < stumbles; i++) this.ink.stumbled();
    if (stumbles > 0) this.applyHeadsAlpha();
  }

  /**
   * Recompute the letter-reveal leads for the whole scheduled tune, in
   * place. Called when a tune is scheduled and whenever the walk extends
   * its schedule — which is also what lets a strengthening (or wobbling)
   * position change the dose of notes not yet spawned, while notes already
   * in flight keep the lead they were born with.
   */
  private refreshLeads(): void {
    const sung = this.beats.filter((b) => !b.breath);
    const steps = sung.map((b) => (b.rest ? null : stepInKey(b.semitone, this.tuneKey)));
    const struggling = this.performance ? this.performance.meter < 0.5 : false;
    const help = { struggling, lost: this.performance ? this.performance.meter < 0.15 : false, key: this.tuneKey };
    // Each tune's passes are counted from its own first note.
    const before = (index: number) => sung.filter((b) => b.index < index).length;
    const cuts = [0, before(this.walkTune?.fromIndex ?? 0), before(this.walkTune?.next?.fromIndex ?? Infinity)];
    const lengths = [this.tuneNotesPerPass, this.tuneNotesPerPass, this.walkTune?.next?.song.notes.length ?? 0];
    const leads = cuts.flatMap((from, i) => revealLeads(this.scaffold, steps.slice(from, cuts[i + 1]), lengths[i], help));
    this.tuneLeads.length = 0;
    let at = 0;
    for (const beat of this.beats) this.tuneLeads.push(beat.breath ? TRAVEL_TIME_MS : leads[at++]);
  }

  // --- busking -----------------------------------------------------------

  /** The tune for this stretch of road: the chosen one, or the next in its turn. */
  private roadSong(): Song {
    const { songChoice, campfires, visited } = this.journey;
    return songOnRoad(songChoice, this.road, campfires, visited.length);
  }

  private startBusk(): void {
    const instrument = this.instrument();
    const song = this.roadSong();

    // The instrument bends the clock around the songbook rather than the
    // other way about: the tune is the tune, and a bell plays it slowly.
    this.tuneBpm = BASE_BPM * instrument.tempoFeel;
    this.tuneBeatsPerBar = song.beatsPerBar;
    this.tuneFirstBarMs = firstBarMs(song, this.tuneBpm);
    this.tuneKey = song.key === undefined ? null : songKey(song);

    const passLength = songDurationMs(song, this.tuneBpm);
    const passes = Math.max(
      MIN_BUSK_PASSES,
      Math.min(MAX_BUSK_PASSES, Math.ceil(MIN_BUSK_MS / Math.max(1, passLength))),
    );
    this.beats = [];
    for (let pass = 0; pass < passes; pass++) {
      this.beats.push(
        ...expandSong(song, this.tuneBpm, passLength * pass, song.notes.length * pass),
      );
    }

    this.crowdBeats = crowdBeats(song, this.tuneBpm, passes);
    this.crowdSounded = 0;
    this.crowdShown = 0;

    this.performance = createPerformance();
    this.hitsBeforeTune = 0;
    this.thanks = 0;
    this.tuneMode = 'busk';
    this.walkTune = null;
    this.creditedCoins = 0;
    this.creditedDelight = 0;
    this.anchorNewTune(tuneLeadSec(this.beats));
    this.buskEndMs =
      this.beats[this.beats.length - 1].hitTimeMs + lateWindowMs() + BUSK_THANKS_AFTER_MS;

    this.tuneNotesPerPass = song.notes.length;
    this.refreshLeads();
    // A busk performs to a crowd from the page, ink and all: the by-heart
    // fade belongs to the walk, the fire and the festival.
    this.ink = null;
    this.notes.setHeadsAlpha(1);
    this.notes.setInstrument(instrument);
    // The song's key rides with its beats (task 165): a Book Two song's
    // paper carries its signature and spells its steps; every Book One
    // song resolves to C and takes the signature down.
    this.notes.setKey(songKey(song));
    this.notes.setBeats(this.beats, this.tuneLeads);
    this.notes.setActive(true);
    this.bard.setWarmth(0);

    this.playingId = song.id;
    this.tuneName.said(song.id);
    this.hud.nameBusk(song.id, song.title, 4);
  }

  private updateBusk(dt: number): void {
    const performance = this.performance;
    if (!performance) return;

    const now = this.tuneNowOrHeld(dt);
    const result = tickPerformance(performance, now, this.beats, this.judgingConfig());
    this.notesWentBy(result.missed);

    // Somebody comes over every few notes played, and nobody goes (run 464).
    // The model says when; this scene only walks the figure in.
    this.callOver(performance.hits, now / this.beats[this.beats.length - 1].hitTimeMs);
    this.updateListeners(dt);
    this.crowdKeepsTime(now, performance.hits);

    this.bard.setWarmth(performance.warmth);
    this.notes.update(now);

    // Coins are banked a whole coin at a time rather than every frame. The
    // journey's `earn` copies its lists on every call, and sixty copies a
    // second of a growing journal to move a hundredth of a coin is the kind
    // of waste that only shows up on the phone it ruins.
    const owedCoins = Math.floor(performance.coins) - this.creditedCoins;
    const owedDelight = Math.floor(performance.delight) - this.creditedDelight;
    if (owedCoins > 0 || owedDelight > 0) {
      this.journey = earn(this.journey, Math.max(0, owedCoins), Math.max(0, owedDelight));
      this.creditedCoins += Math.max(0, owedCoins);
      this.creditedDelight += Math.max(0, owedDelight);
    }
    this.hud.setCoins(this.journey.coins + (performance.coins - this.creditedCoins));

    if (now > this.buskEndMs) this.finishBusk();
  }

  /** One more comes over, if this many notes have earned it and the tune is far enough on. */
  private callOver(hits: number, through?: number): void {
    if (!this.buskCrowd || !tickBuskCrowd(this.buskCrowd, hits, through)) return;
    const slot = this.listenerSlots[this.buskCrowd.present - 1];
    if (slot) slot.away = false;
  }

  /** Whoever is there puts their arms up and claps. */
  private thankHim(thanks: number, lengthSec: number, named: Traveller | null = null): void {
    let clapping = 0;
    for (const slot of this.listenerSlots) {
      if (slot.away) continue;
      clapping++;
      // Whoever the words are about is the one to look at: they cheer, and the rest clap.
      if (!named) slot.person.setCheer(thanks);
      else if (slot.person === named) slot.person.setCheer(1);
      else slot.person.setApplauding(true);
    }
    if (!this.ctx || !this.master) return;
    const seed = this.currentStop ? this.currentStop.seed : this.road.seed;
    const plan = applausePlan(clapping, thanks, seed, lengthSec);
    this.hushApplause = playApplause(this.ctx, this.musicBus ?? this.master, plan);
  }

  /**
   * Whoever has come over joins in, on the next bar (audio/crowdPart.ts). Not
   * before the first note: nobody keeps time to a tune that has not begun.
   */
  private crowdKeepsTime(now: number, hits: number): void {
    for (const slot of this.listenerSlots) {
      if (hits === 0 || slot.away || slot.shownRadius > slot.radius || !Number.isNaN(slot.joinsMs)) continue;
      slot.joinsMs = joinsAt(this.crowdBeats, now + this.heardOffsetMs + CROWD_AHEAD_SEC * 1000);
      slot.person.setClapping(slot.part === 'hands');
    }
    const { ctx } = this;
    const destination = this.musicBus ?? this.master;
    const audible = ctx && destination && Number.isFinite(this.tuneAnchorSec);
    // Sent to the audio clock a little early, and shown when it is heard.
    // Never past a note that is waiting: they clap when it is played, not at it.
    const held = this.wait.beat;
    const sentTo = Math.min(
      now + this.heardOffsetMs + CROWD_AHEAD_SEC * 1000,
      held ? held.hitTimeMs - 1 : Number.POSITIVE_INFINITY,
    );
    for (; this.crowdBeats[this.crowdSounded]?.atMs <= sentTo; this.crowdSounded++) {
      const beat = this.crowdBeats[this.crowdSounded];
      if (!audible) continue;
      let at = this.tuneAnchorSec + beat.atMs / 1000;
      // With a tune that is following somebody, on the note as they play it.
      if (this.wait.beat && ctx.currentTime - at < WITH_THE_NOTE_SEC) at = Math.max(at, ctx.currentTime);
      // A clap after the beat is worse than none.
      if (at < ctx.currentTime) continue;
      for (const { part, joinsMs } of this.listenerSlots) {
        if (part && beat.atMs >= joinsMs && soundsOn(part, beat)) playCrowdBeat(ctx, destination, part, at);
      }
    }
    for (; this.crowdBeats[this.crowdShown]?.atMs <= now; this.crowdShown++) {
      const beat = this.crowdBeats[this.crowdShown];
      for (const { part, joinsMs, person } of this.listenerSlots) {
        if (beat.atMs >= joinsMs && (part ? soundsOn(part, beat) : beat.strong)) person.onBeat();
      }
    }
  }

  /** The voices in the crowd take up the note just played. */
  private crowdHums(beat: SongBeat): void {
    const { ctx } = this;
    const destination = this.musicBus ?? this.master;
    const hz = semitoneToFrequency(AUDIO_MANIFEST.rootFrequencyHz, beat.semitone);
    const holdSec = (beat.beats * beatIntervalMs(this.tuneBpm)) / 1000;
    for (const { part, joinsMs, person } of this.listenerSlots) {
      if (!(beat.hitTimeMs >= joinsMs) || (part !== 'voice' && part !== 'low voice')) continue;
      person.onBeat();
      if (ctx && destination && Number.isFinite(this.tuneAnchorSec)) hum(ctx, destination, part, hz, holdSec);
    }
  }

  /**
   * The tune is over. Bank what is left, write the evening down, and let the
   * people who stopped say thank you before walking on.
   *
   * They used to vanish on this frame, and thirty-five words about them came up
   * over the next notes instead (M21, run 436). Now the staff clears, they
   * clap, and the line is short enough to be read before a note moves. The
   * hold is `holdSec`, so a tap walks on, as at a meeting.
   */
  private finishBusk(): void {
    const performance = this.performance;
    if (!performance) return;
    const summary = performanceSummary(performance);
    const here = this.listenerSlots.filter((slot) => !slot.away);
    // Somebody whose bar came round only at the very end was not heard joining in.
    const heardBy = (this.beats.at(-1)?.hitTimeMs ?? 0) - JOINED_IN_MS;
    const called = CALLED[buskCompanyOf(this.journey.campfires)];
    const { said, who } = buskThanks(
      summary,
      this.buskCrowd,
      here.map(({ person, part, joinsMs }) => ({ kind: person.kind, called: called[person.kind], part: joinsMs < heardBy ? part : null })),
      this.journey.campfires,
    );
    this.journey = recordEntry(this.journey, { kind: 'busk', line: said });
    // Done with now: closed during the thanks, the game must not open on the
    // same busk again.
    if (this.currentStop) this.journey = visitStop(this.journey, this.currentStop.id);

    const thanks = (this.thanks = thanksFor(summary));
    this.endBuskTune();
    this.bard.setPose('walking', 0.5);
    this.hud.setCoins(this.journey.coins);
    this.holdSec = readingHoldSec(said, BUSK_THANKS_SEC);
    this.holdGuardSec = BUSK_THANKS_GUARD_SEC;
    this.hud.say(said, this.holdSec);
    this.thankHim(thanks, this.holdSec, who === null ? null : here[who].person);
    saveJourney(this.journey, true);
  }

  /**
   * Tear the busk down without judging it.
   *
   * Separate from `finishBusk` on purpose: this runs whenever the phase
   * leaves busking for any reason, including a pose driven by the postcard
   * tool, and it must never write a journal entry for a busk that did not
   * happen.
   */
  private closeBusk(): void {
    this.endBuskTune();
    for (const slot of this.listenerSlots) {
      slot.person.setCheer(0, true);
      slot.person.setApplauding(false);
    }
    this.hushApplause?.();
    this.hushApplause = null;
    this.holdGuardSec = 0;
    this.buskCrowd = null;
    this.listenerSlots.length = 0;
    // The band plays on. The walk picks the tune straight back up, and the
    // mode flip trims the busk-only layers on the next bar line — fading
    // everything here was what made leaving a busk sound like the game
    // switching off (see audio/mix.ts's bus layout).
  }

  /** Bank the last fraction of a coin and take the busk's notes away. */
  private endBuskTune(): void {
    const performance = this.performance;
    if (performance) {
      const owed = performance.coins - this.creditedCoins;
      if (owed > 0) this.journey = earn(this.journey, owed, 0);
    }
    for (const slot of this.listenerSlots) slot.person.setClapping(false);
    this.performance = null;
    this.tuneMode = null;
    this.beats = [];
    this.stopWaiting();
    this.notes.setActive(false);
    this.bard.setWarmth(0);
  }

  /**
   * The judging contract for whichever tune is in the air. One place, so a
   * tap and a lapsed note can never be charged against different meters.
   */
  private judgingConfig(): PerformanceConfig {
    // The busk keeps the original meter (a short social set, leaned into);
    // the walk and the fire's rehearsal share the gentle one.
    return this.tuneMode === 'busk' ? DEFAULT_PERFORMANCE_CONFIG : WALK_PERFORMANCE_CONFIG;
  }

  private tuneNowMs(): number {
    if (this.ctx && Number.isFinite(this.tuneAnchorSec)) {
      return this.wait.clock(
        (this.ctx.currentTime - this.tuneAnchorSec) * 1000 - this.heardOffsetMs,
      );
    }
    return this.wait.clock(this.tuneSimMs);
  }

  /**
   * The tune's time this frame. Held on a waiting note, the clocks are carried
   * along with it, so the tune goes on from this note whenever the tap comes.
   */
  private tuneNowOrHeld(dt: number): number {
    const now = this.tuneNowMs();
    // The walk can wait all day. A busk has an end, and must get there even if
    // the phone has been put down.
    if (this.tuneMode !== 'walk' && this.wait.abandoned && !this.hud.isMenuOpen) this.wait.giveUp();
    if (this.wait.tick(now, dt * 1000)) {
      this.tuneSimMs = now;
      this.anchorToSimClock();
      this.hintIfStuck();
    }
    this.notes.setWaiting(this.wait.heldMs > 0 ? (this.wait.beat?.index ?? null) : null);
    return now;
  }

  private stopWaiting(): void {
    this.wait.cancel();
    this.notes.setWaiting(null);
  }

  /**
   * Three words, for whoever is still looking at a waiting note once the road
   * has said its name. The note itself is the instruction; this only repeats
   * it, and it goes the moment they tap.
   */
  private hintIfStuck(): void {
    if (this.everHinted || this.wait.heldMs < HINT_AFTER_MS) return;
    if (this.hud.isMenuOpen || this.hud.isSignUp || this.hud.journalHoldLeft > 0 || this.hud.hasWaitingLine) return;
    this.everHinted = true;
    this.hintUp = true;
    this.hud.say('Tap the note.', 3600);
  }

  /**
   * Anchor a new tune on the audio clock, `leadSec` ahead of now. Reads the
   * heard offset fresh, since a new tune is the natural moment to re-trust
   * whatever the output path currently reports.
   */
  private anchorNewTune(leadSec: number): void {
    this.tuneSimMs = -leadSec * 1000;
    this.heardOffsetMs = heardOffsetSec(this.ctx) * 1000;
    this.tuneAnchorSec =
      this.ctx && !this.soundWatch.stopped ? this.ctx.currentTime + leadSec : Number.NaN;
    this.outOfStep.forget();
    // They needed the last tune to wait, so this one does until they don't.
    if (this.wait.following && !this.posed) this.wait.follow(this.beats, Number.NEGATIVE_INFINITY);
  }

  /**
   * Re-anchor the audio clock so `tuneNowMs` reads exactly `tuneSimMs` —
   * the tune keeps the time it has been flying on, offset and all.
   */
  private anchorToSimClock(): void {
    // No sound, no audio clock: the tune is on the game's own (SoundWatch).
    if (!this.ctx || this.soundWatch.stopped) return;
    this.heardOffsetMs = heardOffsetSec(this.ctx) * 1000;
    this.tuneAnchorSec = this.ctx.currentTime - (this.tuneSimMs + this.heardOffsetMs) / 1000;
  }

  // --- the walk's tune ----------------------------------------------------

  /**
   * Put the current song's notes in the air over the road (v0.8 item 1).
   *
   * The walk is played, not watched: the same staff, the same generous
   * windows and the same one tap as a busk, running continuously while the
   * bard walks. What differs from a busk is what it is *for* — no coins, no
   * crowd to gather, no end. The meter is the whole readout, and the stride
   * is the meter's (see `update`).
   *
   * The song comes from the player's pinned choice when there is one, and
   * from the road's own turn (`tunesOfLeg`) when they are wandering, one song per stretch of
   * walking. A pinned song repeats for as long as it is pinned, which is the
   * point — repetition is how the letters come off the notes.
   */
  private startWalkingTune(staffUp = false): void {
    // Never stomp a running tune: entering `walking` twice, or from a pose,
    // must not restart the schedule under the notes already flying.
    if (this.performance) return;
    const instrument = this.instrument();
    const song = this.roadSong();

    this.tuneBpm = BASE_BPM * instrument.tempoFeel;
    this.tuneBeatsPerBar = song.beatsPerBar;
    this.tuneFirstBarMs = firstBarMs(song, this.tuneBpm);
    this.tuneKey = song.key === undefined ? null : songKey(song);
    this.playingId = song.id;
    const { songChoice, campfires, visited } = this.journey;
    const other = tuneOnTheWay(song, songChoice, this.road, campfires, visited.length);
    const stop = nextStop(this.road, this.journey.s);
    this.walkTune = newWalkTune(
      song,
      this.tuneBpm,
      other && stop ? { song: other, roadMs: ((stop.s - this.journey.s) / WALK_SPEED) * 1000 } : undefined,
    );
    this.beats = this.walkTune.beats;
    this.roadAnswer.begin(song);
    this.tuneName.begin(song.id, !this.tuneOpened);

    this.performance = createPerformance();
    this.hitsBeforeTune = 0;
    this.tuneMode = 'walk';
    // A meeting's or a view's line was on the staff until now: the paper stays,
    // and this tune's first note comes onto it at once (core/staffReturn.ts).
    this.anchorNewTune(tuneLeadSec(this.beats, staffUp));

    this.tuneNotesPerPass = song.notes.length;
    this.refreshLeads();
    this.lastWalkPass = 0;
    this.hitsAtPassStart = 0;
    this.ink = null;
    this.inkBackFor = -1;
    this.refreshHeads(song);
    this.notes.setInstrument(instrument);
    // The song's key rides with its beats (task 165): a Book Two song's
    // paper carries its signature and spells its steps; every Book One
    // song resolves to C and takes the signature down.
    this.notes.setKey(songKey(song));
    this.notes.setBeats(this.beats, this.tuneLeads);
    // The first of a visit is simply there; it is what they are to tap.
    this.notes.setActive(true, this.tuneOpened && !staffUp);
    this.bard.setWarmth(0);

    // The first tune of a visit opens with its first note already at the
    // barline, waiting, and the bard standing ready: the tap is what starts
    // both. Later tunes this visit arrive on their own, because the player
    // is already walking.
    if (!this.tuneOpened && !this.posed) {
      this.tuneOpened = true;
      this.wait.begin(this.beats, 0);
      if (this.wait.beat) {
        this.tuneSimMs = this.wait.beat.hitTimeMs;
        this.anchorToSimClock();
        this.pace = 0;
        this.halted = true;
        this.bard.setPose('playing', 0);
      }
    }
  }

  /**
   * One frame of the walking tune: keep the endless schedule ahead of the
   * clock, charge lapsed notes to the meter (and to nothing else), and move
   * the staff along the road with the bard.
   */
  private updateWalkTune(dt: number): void {
    const performance = this.performance;
    const tune = this.walkTune;
    if (!performance || !tune) return;

    const now = this.tuneNowOrHeld(dt);
    // In place, so the judge and the staff keep reading the same array.
    const beatsBefore = this.beats.length;
    extendWalkTune(tune, now);
    // The leads array must grow with it — and refreshing the whole thing
    // (cheap, a few hundred entries) is what lets the dose of unspawned
    // notes track the scaffold as it learns tonight's playing.
    if (this.beats.length !== beatsBefore) this.refreshLeads();

    // Pass boundary: a pass that was
    // actually played (at least one hit — an idle stretch is not
    // carrying) writes the diary fact the by-heart ladder reads.
    const pass = Math.floor((sungIndex(tune, performance.noteIndex) - tune.fromIndex) / Math.max(1, tune.song.notes.length));
    if (pass > this.lastWalkPass) {
      this.lastWalkPass = pass;
      const played = performance.hits > this.hitsAtPassStart;
      this.hitsAtPassStart = performance.hits;
      if (played && this.journey.songChoice === tune.song.id) {
        recordSongWalk(tune.song.id, this.scaffold);
      }
      // After a breath there has to be something to come in on.
      if (pass % tune.versePasses === 0) this.ink?.breathed();
      this.refreshHeads(tune.song);
    }

    const result = tickPerformance(performance, now, this.beats, this.judgingConfig());
    this.notesWentBy(result.missed);
    // On a ghosted or clean staff, a note lapsing untapped IS the recall
    // stumble the design promises to answer: the ink comes back a level.
    this.inkForMissed(result.missed.length);

    this.turnTune(performance.noteIndex);
    this.stepOnPlanks(now);
    this.bard.setWarmth(performance.warmth);
    this.notes.update(now);
    this.showLeft();
    this.nameTune(tune.song, performance.hits, now);
  }

  /** The tune's name, once, when there is a quiet moment for it (core/tuneName.ts). */
  private nameTune(song: Song, hits: number, now: number): void {
    const { hud } = this;
    const quiet = !hud.isMenuOpen && !hud.isSignUp && hud.journalHoldLeft <= 0 && !hud.hasWaitingLine && !this.flock.isOverhead;
    if (this.tuneName.ready(hits, staffPresence(now, this.beats) >= 1, quiet)) this.sayTuneName(song);
  }

  private sayTuneName(song: Song): void {
    this.tuneName.said(song.id);
    const building = this.world.viewSideAt(this.journey.s);
    if (building) this.hud.nameClearOf(building, song.id, song.title, 4);
    else this.hud.sayTune(song.id, song.title, 4);
  }

  /** His steps knock on the bridge, in the tune's time (audio/plankSteps.ts). */
  private stepOnPlanks(now: number): void {
    const { ctx } = this;
    const destination = this.musicBus ?? this.master;
    if (!ctx || !destination || !Number.isFinite(this.tuneAnchorSec) || this.pace < 0.5 || !this.world.onPlanksAt(this.journey.s)) {
      this.plankStep = null;
      return;
    }
    const beatMs = beatIntervalMs(this.tuneBpm);
    const held = this.wait.beat;
    const due = stepBy(
      Math.min(now + this.heardOffsetMs + CROWD_AHEAD_SEC * 1000, held ? held.hitTimeMs - 1 : Infinity),
      this.tuneFirstBarMs,
      beatMs,
    );
    // Another tune, or the first moment on the wood: count from here.
    if (this.plankStep === null || due < this.plankStep - 2) this.plankStep = due;
    for (; this.plankStep < due; ) {
      this.plankStep++;
      const at = this.tuneAnchorSec + stepAtMs(this.plankStep, this.tuneFirstBarMs, beatMs) / 1000;
      // Late is off the beat: worse than none.
      if (at >= ctx.currentTime) playPlankStep(ctx, destination, this.plankStep, at);
    }
  }

  /**
   * The walk goes over to its second tune, once the first one's last note is behind
   * (core/walk.ts). The new notes are on the staff already; what changes here is
   * whatever asks which tune it is.
   */
  private turnTune(noteIndex: number): void {
    const tune = this.walkTune;
    if (this.tuneMode !== 'walk' || !tune || !turnWalkTune(tune, noteIndex)) return;
    const { song } = tune;
    this.playingId = song.id;
    this.hitsBeforeTune = this.performance?.hits ?? 0;
    this.tuneNotesPerPass = song.notes.length;
    this.tuneBeatsPerBar = song.beatsPerBar;
    this.tuneFirstBarMs = tune.fromMs + firstBarMs(song, this.tuneBpm);
    this.tuneKey = song.key === undefined ? null : songKey(song);
    this.roadAnswer.change(song, tune.fromIndex);
    this.sayTuneName(song);
  }

  /**
   * Take the walk's notes out of the air, without judging anything.
   *
   * Runs whenever the walk hands the frame to something else — a busk, an
   * encounter, a vista, the camp. Nothing is banked because the walk banks
   * nothing: its tune pays in stride, and the stride has already happened.
   */
  private closeWalkTune(): void {
    if (this.tuneMode !== 'walk') return;
    if (this.walkTune) {
      const { walkTune } = this;
      const { song, fromIndex } = walkTune;
      // The first note neither played nor gone by.
      const from = this.performance?.noteIndex ?? 0;
      const next = this.beats.find((beat) => !beat.rest && beat.index >= from);
      this.brokeOffAt = { song, place: next ? (sungIndex(walkTune, next.index) - fromIndex) % song.notes.length : 0 };
    }
    this.performance = null;
    this.tuneMode = null;
    this.walkTune = null;
    this.tuneName.drop();
    this.beats = [];
    this.stopWaiting();
    if (this.hintUp) {
      this.hintUp = false;
      this.hud.clearSay();
    }
    this.halted = false;
    this.pace = 1;
    this.notes.setActive(false);
    this.bard.setWarmth(0);
    // Deliberately no `fadeLayers()` here: a pin-swap or an arriving busk
    // closes this tune and raises another within a frame, and the band
    // should carry across that seam. The moments that really are tune-less
    // — a vista, somebody met, the camp — fade the band at their own call
    // sites, where the decision reads as what it is.
  }

  // --- the people on the road ---------------------------------------------

  /**
   * Stand somebody on the ground near the bard.
   *
   * `bearing` is measured from the bard's own forward direction and `radius`
   * in metres (`side` to their own left of that, for people met together), so a caller describes an arrangement the way you would
   * describe it out loud — "one at four metres, half a turn to the left" —
   * rather than in world coordinates that stop meaning anything the moment
   * the road bends.
   *
   * The height comes from `roadSurfaceHeight` **at the figure's own x and z**
   * and never from the bard's, which is the only version that survives a
   * slope: a listener four metres off a road climbing at a tenth would
   * otherwise stand forty centimetres in the air or forty into the hill.
   * Measured against the drawn terrain ribbon's own triangles at the busking
   * pose, every staged figure sits within a millimetre of the surface.
   */
  private stand(person: Traveller, bearing: number, radius: number, attention: number, side = 0): void {
    const { position, heading } = this.subject;
    this.standAt(person, position, heading + bearing, radius, side);
    person.setAttention(attention);
    this.shown.push(person);
  }

  /** `stand`, for a bard at `from`, who need not be there yet. */
  private standAt(person: Traveller, from: { x: number; z: number }, angle: number, radius: number, side: number): void {
    const x = from.x + Math.sin(angle) * radius - Math.cos(angle) * side;
    const z = from.z + Math.cos(angle) * radius + Math.sin(angle) * side;
    // The drawn surface, not the landform: a listener who stops in a wheel
    // rut stands in it rather than on the flat road that used to be there.
    person.group.position.set(x, roadSurfaceHeight(this.road, x, z), z);
    // Facing back down their own bearing, which is the bard.
    person.setHeading(angle + Math.PI);
    person.group.visible = true;
  }

  private disposeMet(): void {
    // Some of them may still be waving behind him, or waiting.
    this.waveOff([]);
    this.sendNextMetHome();
    this.nextMet = null;
    for (const person of this.met.values()) {
      this.actors.remove(person.group);
      person.dispose();
    }
    this.met.clear();
  }

  /** Everybody goes on their way. Called on every phase change. */
  private disperse(): void {
    this.hailSec = 0;
    for (const person of this.shown) {
      person.group.visible = false;
      person.setCheer(0);
    }
    this.shown.length = 0;
    this.waveOff([]);
    this.sendWaitingHome();
    this.sendNextMetHome();
  }

  /** Off the road; who they are stays settled, for the meeting itself. */
  private sendNextMetHome(): void {
    if (!this.nextMet) return;
    for (const { person } of this.nextMet.people) {
      person.group.visible = false;
      person.group.scale.setScalar(1);
      person.setCheer(0);
    }
    this.nextMet.people = [];
    if (this.nextMet.animal?.spot) this.showAnimal(this.nextMet.animal.creature, false);
  }

  /** Who is met at a stop, and whether they know him. */
  private rollMeeting(seed: number, s: number, count: number): { roll: EncounterRoll; known: boolean } {
    const { met, toldOnce, dayFraction } = this.journey;
    // The land behind them in the picture, not the last of the one he halts in (M133).
    const roll = rollEncounter(seed, biomeAt(this.road, s), dayFraction, { exclude: met, company: wantsCompany(met, count) });
    return { roll, known: knowsHim(roll.def.id, toldOnce) };
  }

  /** The people of a meeting, each built the first time, and where they stand from him. */
  private companyMet(met: EncounterDef, seed: number): { bearing: number; radius: number; people: { person: Traveller; part: CastPart; side: number }[] } {
    const rand = mulberry32(subSeed(seed, 'meeting'));
    const drawn = withinBand(MEETING_BEARING, rand());
    // Who it is comes from the words, not from this draw (M38). It is still
    // taken, so everybody goes on standing where they always stood.
    rand();
    const radius = withinBand(MEETING_RADIUS, rand());
    const cast = castFor(met.id);
    const people = cast.map(({ part, side }, i) => {
      let person = this.met.get(part);
      if (!person) {
        person = buildPart(this.app.globals, part, this.road.seed + i * 17);
        this.met.set(part, person);
        this.actors.add(person.group);
      }
      return { person, part, side };
    });
    return { bearing: companyBearing(drawn, cast.length, this.rig.screenTallness), radius, people };
  }

  /**
   * Whoever he will meet next, stood there while he is still walking up (M160, run 585). They
   * were not on the road until he halted, and then they were beside him. They turn with him as he
   * comes, and somebody who knows him waves.
   */
  private updateNextMet(dt: number): void {
    if (this.journey.phase !== 'walking') return;
    const stop = nextStop(this.road, this.journey.s + ARRIVE_RADIUS);
    const at = stop && (stop.kind === 'encounter' || stop.kind === 'crossroads') && !this.journey.visited.includes(stop.id) ? stop.s - ARRIVE_RADIUS : Infinity;
    const toGo = at - this.journey.s;
    // The same person may still be waving from the last meeting.
    if (!stop || toGo > MET_SEEN_M || this.farewell.length > 0) {
      this.sendNextMetHome();
      return;
    }
    if (this.nextMet?.stop !== stop) {
      this.sendNextMetHome();
      this.nextMet = { stop, ...this.rollMeeting(stop.seed, stop.s, this.journey.totalEncounters + 1), people: [], animal: null };
    }
    const { nextMet } = this;
    const figure = meetingFigureFor(nextMet.roll.def);
    if (figure && figure !== 'person') this.awaitAnimal(figure, at, toGo, dt);
    if (figure !== 'person') return;
    if (nextMet.people.length === 0) {
      const { bearing, radius, people } = this.companyMet(nextMet.roll.def, stop.seed);
      const { x, heading } = sampleRoad(this.road, at);
      nextMet.people = people.map(({ person, part, side }) => {
        this.standAt(person, { x, z: at }, heading + bearing, radius, side);
        person.setAttention(1);
        return { person, heading: person.group.rotation.y, rooted: ROOTED.has(part), side };
      });
    }
    const { position } = this.subject;
    for (const { person, heading, rooted, side } of nextMet.people) {
      const { x, z } = person.group.position;
      // To the place beside him that each of them faces once he is there, so nobody turns when he halts.
      const toHim = Math.atan2(position.x + Math.cos(heading) * side - x, position.z - Math.sin(heading) * side - z);
      if (!rooted) person.setHeading(watchHeading(heading, toHim));
      person.group.scale.setScalar(farFigureScale(toGo));
      person.setCheer(nextMet.known ? hailing(toGo) : 0, true);
      person.update(dt);
    }
  }

  /**
   * An animal waits for him as people do (M161, run 586). Its place is looked for from where he
   * will halt, one sight line a frame, as each is a search of the whole view and the tune is going.
   */
  private awaitAnimal(figure: AnimalFigure, at: number, toGo: number, dt: number): void {
    const { nextMet } = this;
    // It may still be sitting where he last met it.
    if (!nextMet || this.creatureDrift?.figure === figure) return;
    nextMet.animal ??= this.animalMet(nextMet.roll.def, figure, nextMet.stop.seed, nextMet.known);
    const { animal } = nextMet;
    const { creature } = animal;
    if (!animal.spot) {
      const { x, y, heading } = sampleRoad(this.road, at);
      this.lookForSpot(animal, { position: new Vector3(x, y, at), heading });
      return;
    }
    this.showAnimal(creature, true, farFigureScale(toGo));
    creature.update(dt);
    creature.young?.update(dt);
  }

  private showAnimal(creature: StagedCreature, visible: boolean, scale = 1): void {
    for (const part of [creature.group, creature.perch]) {
      if (!part) continue;
      part.visible = visible;
      part.scale.setScalar(scale);
    }
  }

  private sendWaitingHome(): void {
    if (!this.waiting) return;
    const { group } = this.waiting.person;
    group.visible = false;
    group.scale.setScalar(1);
    this.waiting = null;
  }

  /**
   * Who listens at a busk, in the order the crowd model counts, and where each
   * of them stands. All of it from the stop's own seed.
   */
  private buskCompany(seed: number): Array<{ person: Traveller; bearing: number; radius: number }> {
    const rand = mulberry32(subSeed(seed, 'busk/listeners'));
    const order = this.people.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const slots = buskListenerSlots(this.rig.screenTallness);
    const jitter = buskSlotJitter(this.rig.screenTallness);
    const count = Math.min(
      slots.length,
      // Three or four: with two, nothing happened after the fifth note (M102).
      Math.min(this.people.length, 3 + Math.floor(rand() * 2)),
    );
    const drawn = order.slice(0, count);
    const kinds = drawn.map((i) => this.people[i].kind);
    const who = drawn.sort((a, b) => buskRank(this.people[a].kind, kinds) - buskRank(this.people[b].kind, kinds));
    const places = buskPlaces(who.map((i) => this.people[i].kind));
    who.forEach((i, at) => this.people[i].setMirrored(cartOutward(this.people[i].kind, places[at])));
    return who.map((i, at) => ({
      person: this.people[i],
      bearing: slots[places[at]].bearing + randRange(rand, -jitter.bearing, jitter.bearing),
      radius: slots[places[at]].radius + randRange(rand, -jitter.radius, jitter.radius),
    }));
  }

  /**
   * The first of a busk's crowd, stood where the busk will find them while the
   * bard is still walking there, calling him over. The place is worked out from
   * where he will stop, so nothing moves when he does.
   */
  private updateWaiting(dt: number): void {
    if (this.journey.phase !== 'walking') return;
    const stop = nextStop(this.road, this.journey.s + ARRIVE_RADIUS, 'busk');
    const at = stop && !this.journey.visited.includes(stop.id) ? stop.s - ARRIVE_RADIUS : Infinity;
    const toGo = at - this.journey.s;
    if (!stop || toGo > WAITING_SEEN_M) {
      this.sendWaitingHome();
      return;
    }
    const tall = buskListenerSlots(this.rig.screenTallness) === buskListenerSlots(1);
    if (this.waiting?.stopId !== stop.id || this.waiting.tall !== tall) {
      this.sendWaitingHome();
      const { person, bearing, radius } = this.buskCompany(stop.seed)[0];
      const { x, heading } = sampleRoad(this.road, at);
      const px = x + Math.sin(heading + bearing) * radius;
      const pz = at + Math.cos(heading + bearing) * radius;
      person.group.position.set(px, roadSurfaceHeight(this.road, px, pz), pz);
      person.setHeading(heading + bearing + Math.PI);
      person.setAttention(1);
      person.group.visible = true;
      this.waiting = { person, stopId: stop.id, tall };
    }
    this.waiting.person.group.scale.setScalar(farFigureScale(toGo));
    this.waiting.person.setCheer(hailing(toGo), true);
    this.waiting.person.update(dt);
  }

  /** Somebody walking the other way, who waves if there is a tune to wave at (core/passerBy.ts). */
  private updatePasser(dt: number): void {
    this.sinceNoteSec += dt;
    const { s, campfires, phase } = this.journey;
    if (phase !== 'walking') {
      this.sendPasserOff();
      return;
    }
    // An open book hides the road, and nobody should go by behind it.
    if (this.hud.isMenuOpen) return;
    if (!this.passer) {
      // A walk taken up again past the place has missed them.
      while (this.passersDue.length > 0 && s > this.passersDue[0] + PASSER_LATE_M) this.passersDue.shift();
      if (this.passersDue.length === 0 || s < this.passersDue[0]) return;
      // By fires, not by the day's leg: that begins again each morning, and so did they (M180).
      const turn = campfires * 2 + this.passersDue.length;
      this.passersDue.shift();
      const person = buildPasser(this.app.globals, turn);
      this.actors.add(person.group);
      this.passer = { person, s: s + PASSER_SEEN_M, waving: false };
    }
    const { passer } = this;
    const { person } = passer;
    passer.s -= PASSER_MPS * dt;
    const forward = passer.s - s;
    if (forward < -PASSER_GONE_M) {
      this.sendPasserOff();
      return;
    }
    const { x, heading } = sampleRoad(this.road, passer.s, this.escortSample);
    const beside = isWideFrame(this.rig.camera.aspect) ? PASSER_RIGHT_WIDE_M : PASSER_RIGHT_M;
    const right = Math.min(beside, this.world.laneRoomAt(passer.s) - 0.3);
    const px = x - Math.cos(heading) * right;
    const pz = passer.s + Math.sin(heading) * right;
    person.group.position.set(px, roadSurfaceHeight(this.road, px, pz), pz);
    person.group.scale.setScalar(farFigureScale(forward));
    const looks = passerLooks(forward);
    person.setHeading(heading + Math.PI + looks * PASSER_TURN);
    person.setAttention(looks * 0.5);
    // Once begun it is kept up: a wave that stops at a long note reads as a change of mind.
    passer.waving ||= passerWaves(forward, this.sinceNoteSec);
    person.setCheer(passer.waving ? 1 : 0, true);
    person.walk(PASSER_MPS * dt);
    person.update(dt);
  }

  private sendPasserOff(): void {
    if (!this.passer) return;
    this.actors.remove(this.passer.person.group);
    this.passer.person.dispose();
    this.passer = null;
  }

  /** Leave these people on the road, waving. An empty list takes everybody off it. */
  private waveOff(crowd: readonly Traveller[]): void {
    for (const { person } of this.farewell) {
      person.group.visible = false;
      person.setCheer(0);
    }
    this.farewell.length = 0;
    for (const person of crowd) {
      person.group.visible = true;
      person.setCheer(this.thanks);
      this.farewell.push({ person, gone: 0, turned: 0 });
    }
    this.farewellSec = FAREWELL_SEC;
  }

  /**
   * Leave the people of a meeting where they were met, waving (M121, run 551). They were
   * gone in one frame, with the camera still on them. Whoever can turns to watch him go.
   */
  private partFrom(company: readonly Traveller[]): void {
    const rooted = new Set([...this.met].filter(([part]) => ROOTED.has(part)).map(([, person]) => person));
    for (const person of company) {
      person.group.visible = true;
      person.setCheer(HAIL_CHEER, true);
      this.farewell.push({
        person,
        gone: 0,
        turned: 0,
        from: person.group.rotation.y,
        follows: !rooted.has(person),
      });
    }
    this.farewellSec = FAREWELL_SEC;
  }

  /**
   * They set off home, out from the road, as he sets off along it. The elder sits
   * where she is and watches him go by. Gone once they are behind the camera.
   */
  private updateFarewell(dt: number): void {
    if (this.farewell.length === 0) return;
    this.farewellSec -= dt;
    const { position, heading } = this.subject;
    const sin = Math.sin(heading);
    const cos = Math.cos(heading);
    const since = FAREWELL_SEC - this.farewellSec;
    let near = false;
    for (const leaver of this.farewell) {
      const { person } = leaver;
      const at = person.group.position;
      const dx = at.x - position.x;
      const dz = at.z - position.z;
      const forward = dx * sin + dz * cos;
      const right = -dx * cos + dz * sin;
      if (forward > -FAREWELL_GONE_M) near = true;
      if (leaver.from !== undefined) {
        if (leaver.follows) person.setHeading(watchHeading(leaver.from, Math.atan2(-dx, -dz)));
        if (this.farewellSec <= 0) person.setCheer(0, true);
        person.update(dt);
        continue;
      }
      let moved = stepAside(right, dt) - right;
      let turned = 0;
      if (person.kind !== 'elder') {
        const side = right < 0 ? -1 : 1;
        const speed = homewardSpeed(since, leaver.gone);
        leaver.gone += speed * dt;
        person.rollCart(speed * dt);
        moved = side * Math.max(Math.abs(moved), speed * dt);
        // Turned the way they go, by the shorter way round from facing him.
        const toHim = Math.atan2(-dx, -dz);
        const home = Math.atan2(-cos * side, sin * side);
        const turn = Math.atan2(Math.sin(home - toHim), Math.cos(home - toHim));
        leaver.turned += ((speed > 0 ? 1 : 0) - leaver.turned) * Math.min(1, dt * 6);
        turned = turn * leaver.turned;
      }
      if (moved !== 0) {
        at.x -= cos * moved;
        at.z += sin * moved;
        const steps = Math.abs(Math.sin(leaver.gone * 4.2)) * 0.06;
        at.y = roadSurfaceHeight(this.road, at.x, at.z) + steps;
      }
      person.setHeading(Math.atan2(-dx, -dz) + turned);
      if (this.farewellSec <= 0) person.setCheer(0, true);
      person.update(dt);
    }
    if (!near) this.waveOff([]);
  }

  /**
   * Who stopped to listen.
   *
   * The arrangement itself — which bearing, which radius, and why those and
   * not others — lives in `roadStaging`, where it can be swept against the
   * real camera by a test. All this does is deal the shuffled figures into it
   * and hand the crowd model the count.
   *
   * The slots are ordered the way the crowd model counts: slot 0 is whoever
   * has stopped already, and the arc **grows outward** as others come over,
   * rather than being rearranged. A two-listener busk is one either side of
   * the bard and still reads as an audience.
   *
   * The arrangement is seeded from the stop, so the same square draws the
   * same crowd for every player on the same day. That matters more than it
   * sounds: the road is shared, and a crowd that differed between two people
   * standing in the same place would be the one thing in the day that did.
   */
  private gatherListeners(): void {
    const company = this.buskCompany(this.currentStop ? this.currentStop.seed : this.road.seed);
    this.listenerSlots.length = 0;
    const parts = crowdParts(
      company.map(({ person }) => ({ handsFree: person.handsFree, child: person.kind === 'child' })),
    );
    for (const [i, { person, bearing, radius }] of company.entries()) {
      this.stand(person, bearing, radius, 1);
      this.listenerSlots.push({
        person,
        angle: this.subject.heading + bearing,
        radius,
        shownRadius: radius,
        away: false,
        part: parts[i],
        joinsMs: Number.NaN,
      });
    }
    this.buskCrowd = createBuskCrowd(company.length);
    // Everybody but the first is still up the road, and comes as he plays.
    this.listenerSlots.forEach((slot, i) => {
      slot.away = i >= (this.buskCrowd?.present ?? 0);
      if (slot.away) slot.shownRadius = slot.radius + LISTENER_COMES_FROM_M;
    });
    this.updateListeners(0);
    // Angled into the group rather than square down the road. Small on
    // purpose — see `BUSK_FACING_OFFSET`, where the arithmetic that says a
    // bigger turn would cost the lute is written down.
    this.facing = BUSK_FACING_OFFSET;
  }

  /**
   * The festival's crowd: the four who stop at any busk, and the people met on
   * the way here. Two are there already, waving him in. The rest come as he plays.
   */
  private gatherFestival(): void {
    const { stageHeading } = this.festivalGrounds!;
    const friends = festivalFriends(this.journey.met).map((part, i) => {
      let person = this.met.get(part);
      if (!person) {
        person = buildPart(this.app.globals, part, this.road.seed + i * 17);
        this.met.set(part, person);
        this.actors.add(person.group);
      }
      return person;
    });
    // Children in front, then whoever sits, and the pedlar's pack at the back.
    const place = (person: Traveller): number => ['child', 'elder', 'walker', 'pedlar'].indexOf(person.kind);
    for (const person of this.people) person.setMirrored(false);
    const company = [...this.people, ...friends].sort((a, b) => place(a) - place(b));
    const slots = festivalSlots(this.rig.screenTallness).map((spot, i) => ({ ...spot, person: company[i] })).filter(({ person }) => person);
    // Whoever sits was here first: they cannot walk up.
    const early = (person: Traveller): number => (person.kind === 'elder' ? 0 : 1);
    slots.sort((a, b) => early(a.person) - early(b.person));
    const here = Math.max(FESTIVAL_EARLY, slots.filter(({ person }) => early(person) === 0).length);
    const parts = crowdParts(
      slots.slice(0, CROWD_HEARD_MAX).map(({ person }) => ({ handsFree: person.handsFree, child: person.kind === 'child' })),
    );
    this.listenerSlots.length = 0;
    slots.forEach(({ person, bearing, radius }, i) => {
      const away = i >= here;
      this.stand(person, bearing, radius, 1);
      this.listenerSlots.push({
        person,
        angle: stageHeading + bearing,
        radius,
        shownRadius: away ? radius + LISTENER_COMES_FROM_M : radius,
        away,
        part: parts[i] ?? null,
        joinsMs: Number.NaN,
      });
      if (!away) person.setCheer(0.6, true);
    });
    this.buskCrowd = { ...createBuskCrowd(this.listenerSlots.length), present: here };
  }

  /**
   * Walk the people who have been drawn in to their places. They come down
   * their own bearing, facing the bard, and stop. Somebody still up the road
   * is not drawn.
   */
  private updateListeners(dt: number): void {
    for (const slot of this.listenerSlots) {
      slot.person.group.visible = !slot.away;
      if (slot.away) continue;
      const left = slot.shownRadius - slot.radius;
      const step = Math.min(left, LISTENER_WALK_SPEED * dt);
      slot.shownRadius -= step;
      slot.person.rollCart(step);
      // Steps, so that he walks up and does not slide.
      const steps = left > 0.02 ? Math.abs(Math.sin(left * 4.2)) * 0.06 : 0;
      const from = this.festivalPlace ? this.stageAt : this.subject.position;
      const x = from.x + Math.sin(slot.angle) * slot.shownRadius;
      const z = from.z + Math.cos(slot.angle) * slot.shownRadius;
      slot.person.group.position.set(x, roadSurfaceHeight(this.road, x, z) + steps, z);
      slot.person.setHeading(Math.atan2(this.subject.position.x - x, this.subject.position.z - z));
      slot.person.setAttention(1);
    }
  }

  /** A met creature stood at `spot` off a bard at `from`, facing him. */
  private standCreature(creature: StagedCreature, spot: StagedSpot, from: CameraSubject): void {
    const angle = from.heading + spot.bearing;
    const x = from.position.x + Math.sin(angle) * spot.radius;
    const z = from.position.z + Math.cos(angle) * spot.radius;
    creature.group.position.set(x, roadSurfaceHeight(this.road, x, z), z);
    creature.setHeading(angle + Math.PI);
    creature.leaving = false;
    if (!creature.perch) return;
    creature.perch.position.copy(creature.group.position);
    creature.perch.rotation.y = angle;
  }

  private readonly sightRay = new Raycaster();
  private readonly sightBox = new Box3();
  private readonly sightEye = new Vector3();
  private readonly sightAim = new Vector3();

  /**
   * Whether the world blocks a sight line to a creature stood at `spot`, one of
   * the three in `SIGHT_LINES` (task 302): from where the encounter camera settles on this
   * screen (`CameraRig.settledPosition`) to a quarter, half and three
   * quarters up the figure. The same three lines `tools/meeting-frame.mjs` checks
   * against the live camera; only the world (terrain, scatter, trees,
   * dressing) is asked, since nothing else stands in a meeting's way.
   */
  private blockedSight(creature: StagedCreature, spot: StagedSpot, from: CameraSubject, k: number): boolean {
    this.standCreature(creature, spot, from);
    creature.group.updateMatrixWorld(true);
    const box = this.sightBox.setFromObject(creature.group);
    if (box.isEmpty()) return false;
    const eye = this.rig.settledPosition('encounter', from, this.sightEye);
    // The rig's own hillside clearance (`CameraRig.update`), so a camera
    // lifted off a slope is asked from where it really stands.
    eye.y = Math.max(eye.y, terrainHeight(this.road, eye.x, eye.z) + 1.1);
    this.world.group.updateMatrixWorld(true);
    const aim = this.sightAim.set(
      (box.min.x + box.max.x) / 2,
      box.min.y + (box.max.y - box.min.y) * k,
      (box.min.z + box.max.z) / 2,
    );
    const dist = aim.distanceTo(eye);
    this.sightRay.set(eye, aim.sub(eye).normalize());
    this.sightRay.near = 0.05;
    this.sightRay.far = dist - 0.05;
    return this.sightRay.intersectObject(this.world.group, true).some((x) => seenBy(x.object));
  }

  /**
   * Somebody met at a crossroads.
   *
   * One figure, stood at the distance two people actually stop at to talk and
   * turned back toward the bard — and, the half of it that was missing, **the
   * bard turned toward them**. A frame in which one person is facing another
   * who is facing up the road is not a meeting; it is a stranger being
   * ignored, which is what every encounter postcard this game has taken had
   * in it.
   *
   * The band itself is in `roadStaging`, on the same side of the road the
   * encounter camera already swings its look toward, so the figure arrives
   * where the frame is already pointed.
   */
  /**
   * Put the first star, or the fire's moon or green light, in the sky of the shot the stop will settle into
   * (task 313): asked of the rig's settled view, not the camera's current
   * one, which is still mid-blend from walking when this runs.
   */
  private placeInSky(mood: CameraMood, kind: MeetingSky | FireSky): void {
    const eye = this.rig.settledPosition(mood, this.subject, this.metStarEye);
    const fov = this.rig.settledLook(mood, this.subject, this.metStarLook);
    // The sun where the meeting's sky has it: the shown hour, not the clock.
    const sun = skyStateAt(this.shownDayFraction).sunDirection;
    const aspect = this.rig.camera.aspect;
    const dir =
      kind === 'moon'
        ? moonDirection(eye, this.metStarLook, fov, aspect, this.hud.skyRow)
        : kind === 'green'
          ? greenLightDirection(eye, this.metStarLook)
          : firstStarDirection(eye, this.metStarLook, fov, aspect, sun);
    this.metStarDir.set(dir.x, dir.y, dir.z);
    this.metMoonRing = moonHaloRadius(fov, aspect);
    this.metSkyKind = kind;
    this.metStar = true;
  }

  /**
   * The ringed moon over the fire. While the camera swings round to the fire it
   * waits in the sky of the shot to come; from then it keeps its place on the
   * screen, slowly, because the camera's breath carried it 14 px down behind the
   * page and the strip above the page has none to spare (M184).
   */
  private hangFireMoon(dt: number): void {
    const cam = this.rig.camera;
    const held = this.scratchMoon.copy(this.metStarDir);
    const fresh = this.metStarShown === 0;
    this.placeInSky('resting', 'moon');
    if (fresh) return;
    const look = cam.getWorldDirection(this.avoidScratch);
    if (this.metStarLook.sub(this.metStarEye).normalize().dot(look) > MOON_SETTLED_COS) {
      const d = moonDirection(cam.position, look.add(cam.position), cam.fov, cam.aspect, this.hud.skyRow);
      this.metStarDir.set(d.x, d.y, d.z);
    }
    this.metStarDir.lerp(held, Math.exp(-dt / ROAD_MOON_EASE_SEC)).normalize();
  }

  /**
   * The moon a road walked on into the night is named for (M82, run 511). It keeps
   * its place in the walk's real shot, whose camera trails him and so looks lower than
   * the settled one, but slowly: a bend or the camera's breath moves under it. At a stop
   * the bard stands and it stays where it was, and the camera turns away or toward it.
   */
  private hangRoadMoon(starness: number, dt: number): void {
    const cam = this.rig.camera;
    const walking = this.rig.currentMood === 'walking';
    const leg = this.journey.legIndex;
    const fresh = this.roadMoonLeg !== leg;
    if (walking || fresh) {
      let fov = cam.fov;
      const eye = this.metStarEye;
      const look = this.metStarLook;
      if (walking) {
        eye.copy(cam.position);
        cam.getWorldDirection(look).add(eye);
      } else {
        // Opened again at a stop: the walk's shot from here is the nearest guess.
        this.rig.settledPosition('walking', this.subject, eye);
        fov = this.rig.settledLook('walking', this.subject, look);
      }
      const d = roadMoonDirection(eye, look, fov, cam.aspect, this.journey.s / Math.max(1, this.road.lengthM));
      const keep = fresh ? 0 : Math.exp(-dt / ROAD_MOON_EASE_SEC);
      this.roadMoonDir.multiplyScalar(keep).addScaledVector(this.scratchMoon.set(d.x, d.y, d.z), 1 - keep).normalize();
      this.roadMoonRing = moonHaloRadius(fov, cam.aspect) * ROAD_MOON_SIZE;
      this.roadMoonLeg = leg;
    }
    const m = this.roadMoonDir;
    this.sky.setMeetingMoon(m.x, m.y, m.z, roadMoonAmount(starness), this.roadMoonRing, 0);
  }

  /** The animal of a meeting, built the first time it is met, and the spots it might stand at. */
  private animalMet(met: EncounterDef, figure: AnimalFigure, seed: number, known: boolean): MetAnimal {
    const rand = mulberry32(subSeed(seed, 'meeting'));
    // Nine hares are a company: at the far end one of the ring ran out of a phone's frame.
    const bearing = companyBearing(withinBand(MEETING_BEARING, rand()), figure === 'hares' ? 9 : 1, this.rig.screenTallness);
    let creature = this.creatures.get(figure);
    if (!creature) {
      creature =
        figure === 'deer'
          ? new Deer(this.app.globals, this.road.seed)
          : figure === 'fox'
            ? new Fox(this.app.globals, this.road.seed)
            : figure === 'dog'
              ? new Dog(this.app.globals, this.road.seed)
              : figure === 'owl'
                ? new Owl(this.app.globals, this.road.seed)
                : figure === 'nightingale'
                  ? new Nightingale(this.app.globals, this.road.seed)
                  : figure === 'kingfisher'
                    ? new Kingfisher(this.app.globals, this.road.seed)
                    : figure === 'heron'
                      ? new Heron(this.app.globals, this.road.seed)
                      : figure === 'hares'
                        ? new Hares(this.app.globals, this.road.seed)
                        : new Cat(this.app.globals, this.road.seed);
      this.creatures.set(figure, creature);
      this.actors.add(creature.group);
      if (creature.perch) this.actors.add(creature.perch);
    }
    // Each animal keeps its own distance. The deer stands furthest — a
    // wild thing at conversation distance would read as tame, and its
    // line is about choosing to stay. The fox sits a little closer; the
    // cat closest of all, because a cat concedes nothing by proximity.
    // The dog stands at meeting distance — he has a job, and the job is
    // you; the wild things keep theirs. The owl sits with the fox: not
    // tame, but not shy either — it means to be looked at. The
    // nightingale sits further out again, just inside the deer's own
    // band: a hidden singer does not come close to be seen. The
    // kingfisher shares the cat/dog band, the closest of all — "a thrown
    // stone" is a close-range image, and it is gone almost as soon as
    // it is seen either way. The heron stands with the fox and owl: the
    // line has you playing quietly *around* it, which needs room, and a
    // bird nearly a metre tall reads plainly at six. The hares' circle
    // (1.1 m in radius) is centred in the fox's band, so its near side
    // sits at the cat's distance: half-metre animals in verge grass are
    // lost behind the tufts much further out (landscape phone, run 403).
    const young = known && bringsYoung(met.id);
    if (young) addYoung(creature, this.app.globals, this.road.seed);
    if (creature.young) creature.young.group.visible = young;
    const wideRadius =
      figure === 'hares'
        ? 4.5 + rand()
        : figure === 'deer'
        ? 6.5 + rand() * 2.5
        : figure === 'nightingale'
          ? 6 + rand() * 2
          : figure === 'fox' || figure === 'owl' || figure === 'heron'
            ? 5 + rand() * 2
            : 3.5 + rand() * 1.5;
    // The hares are a ring of nine: any nearer and the bard stands in it.
    const radius =
      figure === 'hares' ? wideRadius : animalRadius(wideRadius, this.rig.screenTallness);
    // Out of the picture until it has a place.
    this.showAnimal(creature, false);
    // The drawn spot is tried first, so a meeting that was always clear is
    // exactly the meeting it always was.
    return { creature, spots: sightCandidates({ bearing, radius }), blocked: [], line: 0, spot: null };
  }

  /**
   * One more sight line tried for an animal (task 302), and once a spot's are done it is stood at the first the camera
   * can see it at from there, or failing that the clearest: see `sightCandidates`.
   */
  private lookForSpot(animal: MetAnimal, from: CameraSubject): void {
    const { creature, spots, blocked } = animal;
    if (animal.line === 0) blocked.push(0);
    const at = blocked.length - 1;
    if (this.blockedSight(creature, spots[at], from, SIGHT_LINES[animal.line])) blocked[at]++;
    animal.line = (animal.line + 1) % SIGHT_LINES.length;
    if (animal.line > 0) return;
    if (blocked[at] > 0 && blocked.length < spots.length) return;
    animal.spot = clearestSpot(spots.slice(0, blocked.length), (s) => blocked[spots.indexOf(s)]);
    this.standCreature(creature, animal.spot, from);
  }

  private placeMeeting(met: EncounterDef): void {
    const seed = this.currentStop ? this.currentStop.seed : this.road.seed;
    let bearing = meetingBearing(withinBand(MEETING_BEARING, mulberry32(subSeed(seed, 'meeting'))()), this.rig.screenTallness);
    // The staging follows the writing (meetingFigureFor): a person for a
    // traveller, the creature's own figure where one exists, and NOTHING
    // where one does not — for most of this game's life every encounter
    // stood a random human, so on a deer day the prose said deer and the
    // frame showed a walker playing understudy (wave 17's emotion lens
    // caught it verbatim). An unstaged line is honest; a mis-staged one
    // actively contradicts the caption.
    const figure = meetingFigureFor(met);
    // Whoever the last meeting stood and has not finished leaving goes now:
    // the hares never walk off on their own, and one drift record serves
    // one creature, so an earlier figure would otherwise be left stood.
    if (this.creatureDrift) {
      const last = this.creatures.get(this.creatureDrift.figure);
      if (last) last.group.visible = false;
      this.creatureDrift = null;
    }
    if (this.perch) this.perch.visible = false;
    this.perch = null;
    if (figure === 'person') {
      const company = this.companyMet(met, seed);
      bearing = company.bearing;
      for (const { person, side } of company.people) {
        this.stand(person, bearing, company.radius, 1, side);
        // Arms up already as the camera comes round to them.
        if (this.knownHere) person.setCheer(HAIL_CHEER, true);
      }
      if (this.knownHere) this.hailSec = HAIL_SEC;
    } else if (figure) {
      // Where he saw it as he came, if he did.
      const seen = this.nextMet?.animal;
      const animal = seen && seen.creature === this.creatures.get(figure) ? seen : this.animalMet(met, figure, seed, this.knownHere);
      while (!animal.spot) this.lookForSpot(animal, this.subject);
      const { creature, spot } = animal;
      this.showAnimal(creature, true);
      this.perch = creature.perch ?? null;
      this.creatureDrift = {
        figure,
        departing: false,
      };
      bearing = spot.bearing;
    }
    this.nextMet = null;
    // The bard turns toward what the line describes even when nothing is
    // stood there — a creature the frame cannot show yet still happened in
    // a particular direction. Weather is everywhere, so he stays square.
    // The whole way round, not part of it. See `BUSK_FACING_OFFSET`: a half
    // turn from this camera is the one angle that hides the instrument, and a
    // full one comes out the other side at the same three-quarter view.
    this.facing = met.kind === 'weather' ? 0 : bearing;
  }

  /**
   * The staged creature's stillness, and what it does when the bard walks on.
   *
   * Only what can really go does (M91, run 520): a bird flies (`updateFlight`), and
   * the grey dog comes along (`updateEscort`), because his line is a walk. The
   * deer holds still, the fox pretends to rest, the heron does not care, the cat
   * did not get up and the hares do not scatter. Until then most of them
   * slid away on stiff legs.
   */
  private updateCreature(dt: number, travelled: number): void {
    // A bird's post stays where the bird was met, long after the bird.
    if (this.perch && this.perch.position.distanceTo(this.subject.position) > STAYS_M) {
      this.perch.visible = false;
      this.perch = null;
    }
    if (!this.creatureDrift) return;
    const creature = this.creatures.get(this.creatureDrift.figure);
    if (!creature || !creature.group.visible) return;
    creature.leaving = this.creatureDrift.departing;
    creature.update(dt);
    creature.young?.update(dt);
    if (!this.creatureDrift.departing) return;
    if (creature instanceof Dog) {
      this.updateEscort(creature, dt, travelled);
      return;
    }
    if (creature instanceof Bird) {
      this.updateFlight(creature, dt);
      return;
    }
    // Everybody else stays where they are, and it is the bard who leaves.
    if (creature.group.position.distanceTo(this.subject.position) > STAYS_M) {
      creature.group.visible = false;
      this.creatureDrift = null;
    }
  }

  /** A bird, up off its post and away over the road ahead (core/birdFlight.ts). */
  private updateFlight(bird: Bird, dt: number): void {
    const drift = this.creatureDrift;
    if (!drift || dt <= 0) return;
    const at = bird.group.position;
    drift.flight ??= { ...this.placeOnRoad(at.x, at.z), sec: 0 };
    const { flight } = drift;
    flight.sec += dt;
    if (flight.sec > FLOWN_SEC) {
      bird.group.visible = false;
      this.creatureDrift = null;
      return;
    }
    const { on, right, up } = flightAt(bird.kind, flight.right, flight.sec);
    const side = sampleRoad(this.road, flight.s + on, this.escortSample);
    const x = side.x - Math.cos(side.heading) * right;
    const z = side.s + Math.sin(side.heading) * right;
    // It comes round as it goes: it had its side to the bard.
    const nose = bird.group.rotation.y + bird.sideOn;
    const to = Math.atan2(x - at.x, z - at.z) - nose;
    bird.setHeading(nose + Math.atan2(Math.sin(to), Math.cos(to)) * Math.min(1, dt * 9) - bird.sideOn);
    at.set(x, roadSurfaceHeight(this.road, x, z) + up, z);
  }

  /** A place on the ground told as metres along the road, and to the right of it. */
  private placeOnRoad(x: number, z: number): { s: number; right: number } {
    const side = this.escortSample;
    let s = z;
    let right = 0;
    for (let i = 0; i < 4; i++) {
      sampleRoad(this.road, s, side);
      right = (side.x - x) * Math.cos(side.heading) + (z - s) * Math.sin(side.heading);
      s = z - Math.sin(side.heading) * right;
    }
    return { s, right };
  }

  /** The grey dog, going along with him to the end of his street (core/escort.ts). */
  private updateEscort(dog: Dog, dt: number, travelled: number): void {
    const drift = this.creatureDrift;
    if (!drift || dt <= 0) return;
    const at = dog.group.position;
    const side = this.escortSample;
    if (!drift.escort) {
      const { s, right } = this.placeOnRoad(at.x, at.z);
      drift.escort = beginEscort(right, s - this.journey.s);
      if (this.rig.calm) {
        // The shot cuts, and he would be out of it on the right: he is in his place when it does.
        Object.assign(drift.escort, BESIDE);
        sampleRoad(this.road, this.journey.s + BESIDE.forward, side);
        at.set(side.x - Math.cos(side.heading) * BESIDE.right, at.y, side.s + Math.sin(side.heading) * BESIDE.right);
        dog.setHeading(side.heading - CRAB - dog.sideOn);
      }
    }
    const escort = drift.escort;
    // Not the one they met at, which can still be a step ahead.
    const stop = nextStop(this.road, this.journey.s + ARRIVE_RADIUS + 1);
    stepEscort(escort, dt, travelled, stop ? stop.s - this.journey.s : Infinity);

    let nose = dog.group.rotation.y + dog.sideOn;
    const turn = (to: number, rate: number): void => {
      nose += Math.atan2(Math.sin(to - nose), Math.cos(to - nose)) * Math.min(1, dt * rate);
    };
    const { position } = this.subject;
    const toBard = Math.atan2(position.x - at.x, position.z - at.z);
    dog.sitting = escort.stage === 'sat';
    if (dog.sitting) {
      dog.ground = 0;
      // He turns round to see him by, and then only his head follows.
      if (escort.forward > 2) turn(toBard, 5);
      const look = Math.atan2(Math.sin(toBard - nose), Math.cos(toBard - nose));
      dog.look = Math.max(-1.3, Math.min(1.3, look));
      if (escort.forward < -STAYS_M) {
        dog.group.visible = false;
        this.creatureDrift = null;
      }
    } else {
      sampleRoad(this.road, this.journey.s + escort.forward, side);
      const x = side.x - Math.cos(side.heading) * escort.right;
      const z = side.s + Math.sin(side.heading) * escort.right;
      dog.ground = Math.hypot(x - at.x, z - at.z);
      if (dog.ground > 0.15 * dt) turn(Math.atan2(x - at.x, z - at.z) - (escort.stage === 'beside' ? CRAB : 0), 7);
      // Over the shoulder the bard is behind.
      dog.look = looksBack(escort, this.pace < 0.05) ? -1.55 : 0;
      at.set(x, roadSurfaceHeight(this.road, x, z), z);
    }
    dog.setHeading(nose - dog.sideOn);
  }

  // --- meetings and camp -------------------------------------------------

  private startEncounter(): EncounterDef {
    const stop = this.currentStop;
    // Whoever he saw as he came is who it is, whatever the hour has turned to since.
    const settled = stop && this.nextMet?.stop === stop ? this.nextMet : null;
    // `placeMeeting` has still to ask where it stands.
    if (!settled) this.nextMet = null;
    // Counted on the way in, so 1 is the first of the whole journey.
    const { roll, known } =
      settled ?? this.rollMeeting(stop ? stop.seed : this.road.seed, stop ? stop.s : this.journey.s, this.journey.totalEncounters);
    // Asked before it is noted: somebody met before knows him (`meetingAgain.ts`).
    this.knownHere = known;
    if (this.knownHere) roll.def = metAgain(roll.def);
    this.journey = noteMet(this.journey, roll.def.id);
    // The full telling is for the fire; it is also the one place anybody names
    // the road the day is shared on. See `encounterLine`.
    const line = encounterEntry(stop ? stop.seed : this.road.seed, roll, roadName(this.road.seed));
    this.journey = earn(this.journey, roll.coins, roll.delight);
    // A lovely meeting goes into the journal under its own kind, which is all
    // a memento is: the same line, marked, so tonight's page shows it pressed
    // flat like a flower. No second store, no tally — see `leavesMemento`.
    this.journey = recordEntry(this.journey, {
      kind: leavesMemento(roll) ? MEMENTO_KIND : 'encounter',
      line,
    });
    // Here and now: a few words, and the gift as a picture (M22, run 441).
    const gift = giftShown(roll.gift);
    const words = gift ? `${roll.def.said} ${gift.name}` : roll.def.said;
    this.holdSec = encounterHoldSec(readingHoldSec(words, ENCOUNTER_HOLD_SEC));
    this.hud.say(roll.def.said, this.holdSec + 2);
    if (gift) this.hud.showGift(gift);
    this.pay = rollPay(stop ? stop.seed : this.road.seed, roll);
    // The purse fills once, when their coin gets there.
    if (!this.pay) this.hud.setCoins(this.journey.coins);
    return roll.def;
  }

  /** The camp is there, its fire lit, before he can see that far: he walks up to it, it never pops up round him (M103). */
  private comeToCamp(): void {
    const stop = this.road.stops[this.road.stops.length - 1];
    if (stop?.kind !== 'campfire') return;
    const metres = stop.s - this.journey.s;
    this.world.showSmoke(metres);
    if (!this.campfire && this.journey.phase === 'walking' && metres < CAMP_IN_SIGHT_M) this.pitchCamp(1);
    // He is already sitting: the camp was still on its way when he got here.
    if (!this.campfire && this.journey.phase === 'resting') {
      if (this.lateParts.here) this.settleCamp();
      else this.lateParts.fetch().catch(() => {});
    }
  }

  /** The last stretch of the walk turns toward the fire, so that it is still in the picture when he gets there. */
  private glanceAtFire(): number {
    if (!this.campfire || this.journey.phase !== 'walking') return 0;
    const { group, layout } = this.campfire;
    const { position, heading } = this.subject;
    const dx = group.position.x + layout.fire.x - position.x;
    const dz = group.position.z + layout.fire.z - position.z;
    const off = Math.atan2(dx, dz) - heading;
    const { fov, aspect } = this.camera;
    const halfWidth = Math.atan(Math.tan((fov * Math.PI) / 360) * aspect);
    return glanceToward(Math.atan2(Math.sin(off), Math.cos(off)), Math.hypot(dx, dz), halfWidth);
  }

  /** The last steps to a busk or a meeting turn to whoever is there, so that they are not lost off the edge as he halts. */
  private glanceAtWaiting(): number {
    const { phase, s } = this.journey;
    const ahead = phase === 'walking' ? this.whoIsAhead() : null;
    if (!ahead) {
      // Let go as the stop's own shot comes round, no faster and no slower: slower, and it went past them and came back.
      if (phase !== 'busking' && phase !== 'encounter') this.greeting = 0;
      return this.greeting * this.rig.leftOfLastShot;
    }
    const { position, heading } = this.subject;
    // Of several, the one furthest round: the others are nearer the middle of the picture.
    let bearing = 0;
    for (const { group } of ahead.who) {
      const off = Math.atan2(group.position.x - position.x, group.position.z - position.z) - heading;
      const round = Math.atan2(Math.sin(off), Math.cos(off));
      if (Math.abs(round) > Math.abs(bearing)) bearing = round;
    }
    this.greetHow = ahead.how;
    this.greeting = greetTurn(bearing, ahead.stop.s - ARRIVE_RADIUS - s, this.rig.screenTallness, ahead.how);
    return this.greeting;
  }

  /** Whoever he is coming to, once they are stood there. */
  private whoIsAhead(): { stop: RoadStop; who: { group: Group }[]; how: Greeting } | null {
    if (this.nextMet) {
      const { stop, people, animal } = this.nextMet;
      const who = animal?.spot ? [animal.creature] : people.map(({ person }) => person);
      return { stop, who, how: who.length > 1 ? GREET_COMPANY : GREET_MET };
    }
    const stop = this.waiting && this.road.stops.find(({ id }) => id === this.waiting?.stopId);
    return this.waiting && stop ? { stop, who: [this.waiting.person], how: GREET_LISTENER } : null;
  }

  private greeting = 0;
  private greetHow: Greeting = GREET_LISTENER;

  /** Whether the camp at the end of this road is the festival's. Sitting down counts the fire, so on the way there it is one short. */
  private festivalAhead(): boolean {
    return legsToFestival(this.journey) <= (this.journey.phase === 'resting' ? 0 : 1);
  }

  /** What arrives after the first note, or null: then `again` runs once it is here, and a lost connection is said. */
  private lateOr(again: () => void): LateParts | null {
    const { here } = this.lateParts;
    if (!here) this.lateParts.fetch().then(again, () => this.hud.say('That needs a connection, just once.', 6));
    return here;
  }

  /** Everything of the camp that is there without him. */
  private pitchCamp(across: number): void {
    const late = this.lateParts.here;
    if (!late) {
      this.lateParts.fetch().catch(() => {});
      return;
    }
    const stop = this.road.stops[this.road.stops.length - 1];
    const at = sampleRoad(this.road, stop ? stop.s : this.journey.s);
    const anchor = new Vector3(at.x, at.y, at.s);
    const palette = BIOME_PALETTES[biomeAt(this.road, at.s)] ?? DEFAULT_PALETTE;
    const seed = stop ? stop.seed : this.road.seed;
    // The camp is laid out in its own frame around the anchor, so the
    // ground query has to be translated into world space to match.
    const groundHeightAt = (x: number, z: number): number => terrainHeight(this.road, anchor.x + x, anchor.z + z) - anchor.y;

    this.campfire = new late.Campfire(this.app.globals, seed, {
      heading: at.heading,
      palette,
      particleDensity: this.app.quality.particleDensity,
      groundHeightAt,
      burn: 1,
      across,
    });
    this.campfire.group.position.copy(anchor);
    this.scene.add(this.campfire.group);

    // The thirteenth night, or the thirteenth since the last festival, and the
    // camp is pitched at the festival's rim (task 163's last piece). The grounds
    // place themselves beyond the camp, on its far side from the road.
    if (this.festivalAhead()) {
      this.festivalGrounds = new late.FestivalGrounds(this.app.globals, seed, {
        heading: at.heading,
        palette,
        groundHeightAt,
        festivals: this.journey.festivals,
      });
      this.festivalGrounds.group.position.add(anchor);
      this.scene.add(this.festivalGrounds.group);
      this.festivalGrounds.stageAt(this.stageAt);
    }
  }

  /** The camp round him, and him at his place in it. */
  private settleCamp(): void {
    if (!this.campfire) this.pitchCamp(0);
    this.campfire?.setAcross(0);
    if (this.festivalGrounds) {
      this.gatherFestival();
      this.festivalPlace = 'edge';
      if (!this.toSeat) {
        // Reopened tonight, he was seated before the grounds were here to stand in.
        this.bard.setPose('walking', 0.6);
        this.rig.setMood('festival', this.rig.isSettledIn ? 2.2 : 0);
      }
    }
    // Put there in one frame (less motion, a camp that came late), the camera steps with him so the walk-to-fire blend starts
    // with him in the picture (run 408, task 325). Walking in, it is a step of nothing.
    const off = this.subject.position.clone();
    this.syncSubject();
    this.rig.carry(this.subject.position.clone().sub(off));
  }

  /** He walks from the lane to his place; not for less motion, which cuts to the fire. */
  private get walksToSeat(): boolean {
    return this.campfire !== null && this.rig.isSettledIn && !this.rig.calm;
  }

  /** He is there: down onto the log, from in front of it. At the festival he stays on his feet. */
  private endWalkIn(seconds: number): void {
    this.toSeat = null;
    if (this.festivalGrounds) {
      this.bard.setPose('walking', seconds);
      if (this.campPageWaitSec !== null) this.campPageWaitSec = Math.min(this.campPageWaitSec, FESTIVAL_PAGE_WAIT_SEC - EDGE_STAND_SEC);
      return;
    }
    this.bard.setPose('sitting', seconds);
    if (seconds === 0) this.bard.settlePose();
  }

  private makeCamp(): void {
    // Sitting belongs to the camp, not to the transition: a day RESUMED at
    // the fire comes through the constructor rather than `setPhase`, and it
    // finds him sitting. Having walked here, he walks the rest of the way too.
    if (this.walksToSeat && this.campfire) {
      const { seat, group } = this.campfire;
      const { position, heading } = this.subject;
      this.toSeat = new ToTheSeat(
        { x: position.x, z: position.z, heading },
        this.festivalGrounds ? this.festivalSpot() : { x: group.position.x + seat.x, z: group.position.z + seat.z, heading: seat.heading },
        this.festivalGrounds !== null,
      );
      this.shotFrom = heading + this.rig.glance;
      this.rig.setMood('walking', 0.6);
      this.bard.setPose('walking', 0.4);
    } else this.endWalkIn(0);
    this.settleCamp();

    // What the day turned up is named here, and only here.
    //
    // The alternative was to announce an instrument the moment its threshold
    // was crossed, and that moment is always a bad one: thresholds are
    // lifetime totals, so they are crossed mid-tune, mid-hill, or three
    // seconds after a stranger has finished talking. The fire is the one
    // place in the day the game already stops and accounts for itself, and a
    // thing you found is exactly what belongs in that accounting.
    const found = this.noteUnlocks();
    for (const instrument of found) {
      this.journey = recordEntry(this.journey, {
        kind: UNLOCK_KIND,
        line: `${article(instrument.name)} ${instrument.name} travels with you now. ${instrument.character}`,
      });
    }
    if (found.length > 0) this.refreshCase();

    // Everything the evening has to say is on tonight's page. There was a
    // journal line here too, and the page waited 14 s for it to be read
    // (run 431): two readings of one day, the useful one second.
    this.hud.clearSay();
    this.campPageWaitSec = 0;
    this.campSkyUnseen = !this.festivalPlace;
    this.campSky = isFestivalEve(this.journey) ? null : fireSky(this.journey);
  }

  /**
   * Open tonight's page once the camera has settled on the fire. Stands down
   * for good if anything else opens the page first (a tap), if a rehearsal
   * starts, or if the camp is struck — a page the player folded is never
   * re-opened behind their back.
   */
  private updateCampPage(dt: number): void {
    if (this.campPageWaitSec === null) return;
    if (this.journey.phase !== 'resting' || this.performance || this.hud.isPageOpen) {
      this.campPageWaitSec = null;
      return;
    }
    this.campPageWaitSec += dt;
    if (this.toSeat) return;
    const wait = this.festivalPlace ? FESTIVAL_PAGE_WAIT_SEC : CAMP_PAGE_WAIT_SEC;
    if (this.campPageWaitSec >= wait) this.openTonightsPage(this.campSkyUnseen ? CAMP_SKY_SEC : 0);
  }

  private openTonightsPage(skySec = 0): void {
    this.campPageWaitSec = null;
    this.campSkyUnseen = false;
    this.hud.showPage(this.composeTonightsPage(), skySec);
  }

  /**
   * Tonight's page, as it stands right now. Its own method rather than a
   * one-shot inside `makeCamp` because the page can be re-opened by a tap
   * at the fire, and a re-opened page must be current — the rehearsal's
   * journal line on it, the spent offer off it.
   */
  private composeTonightsPage(): CampfirePage {
    // An id that no longer has a tune comes back as some other song.
    const today = this.journey.tunes.map((id) => ({ id, song: songForPass(id, '', 0) })).filter(({ id, song }) => song.id === id);
    const heart = this.heartTune();
    const page = campfirePage(
      this.journey,
      fireOffer(
        { line: this.journey.fireLine?.done !== undefined || !this.tonightsLine(), heart: this.journey.rehearsed },
        heart !== null,
      ),
      roadName(this.road.seed),
      today.map(({ song }) => song),
    );
    if (page.offer === 'heart' && heart) page.heart = heart.id;

    // In the place of what was played, which has been read by now and which a
    // short screen never drops.
    const kept = this.journey.fireLine;
    const foundIn = kept?.done === 'found' ? songForPass(kept.song, '', 0) : null;
    if (kept && foundIn?.id === kept.song) {
      page.played = lineFoundLine(foundIn.title);
      page.playedBrief = LINE_FOUND_BRIEF;
      page.tunes = [foundIn.id];
    }
    if (this.heartHeard) {
      page.played = this.heartHeard.line;
      page.playedBrief = 'You played it by heart.';
      page.tunes = [this.heartHeard.id];
      page.moments = page.moments.filter(({ text }) => text !== page.played);
    }

    // The night the long way ends, the page is the festival's (task 163):
    // the songs they ask for, as pictures, and one button. The walk-on door
    // comes off it: the road on is still there at every fire after. The day's
    // stories do too, so that the lanterns are not behind them (run 523).
    if (isFestivalEve(this.journey)) {
      const songs = this.festivalSongs();
      const arrival = festivalArrival(songs.map((song) => song.title), this.journey.festivals > 0);
      page.title = arrival.title;
      page.festival = arrival.festival;
      page.played = arrival.asked;
      page.tunes = songs.map((song) => song.id);
      page.offer = 'festival';
      page.moments = page.moments.filter((moment) => moment.instrument);
      delete page.walkOn;
      delete page.rest;
      delete page.fires;
      delete page.tomorrow;
    }
    return page;
  }

  /**
   * What is found at this fire. What is already in the case stays there: a save
   * from before run 497 may hold more than its fires would give.
   */
  private noteUnlocks(): Instrument[] {
    const found = instrumentsBy(this.journey.campfires).filter(
      (instrument) => !this.journey.unlockedInstruments.includes(instrument.id),
    );
    for (const instrument of found) {
      this.journey = unlockInstrument(this.journey, instrument.id);
    }
    return found;
  }

  /** Hand the HUD the contents of the case, and which one is in hand. */
  private refreshCase(): void {
    this.hud.setCase(
      this.journey.unlockedInstruments
        .filter(isInstrumentId)
        .map((id) => ({ id, name: instrumentById(id).name })),
      this.journey.instrumentId,
    );
    this.hud.setCloaks(this.journey.cloakId, this.journey.cloaks);
  }

  /** Put a cloak on, bought if need be. It is seen at once: the page has closed. */
  private wear(id: string): void {
    const before = this.journey;
    this.journey = wearCloak(before, id);
    if (this.journey.cloakId === before.cloakId) return;
    this.bard.setCloak(cloakById(id));
    this.hud.setCoins(this.journey.coins);
    this.refreshCase();
    saveJourney(this.journey, true);
    this.startAudio();
    TRY_OUT.forEach((semitone, i) => this.playPitch(semitone, i * TRY_OUT_GAP_SEC));
  }

  /**
   * Take an instrument out of the case.
   *
   * Refused during a busk, and refused twice over: the HUD stops taking taps
   * on the corner in that mode as well. `tempoFeel` is baked into every beat
   * time when the busk is built, so swapping voices mid-tune would leave the
   * staff flying at one tempo and the music sounding at another for the rest
   * of the pass — which is the one kind of wrongness a game about reading
   * notation cannot afford.
   *
   * The save is forced rather than throttled. This is a deliberate choice the
   * player made about their own bard, and it is the sort of thing that must
   * survive the tab being closed a second later.
   */
  private takeOut(id: string): void {
    // Only a busk locks the case (see the doc above). The walk's own tune is
    // restarted below instead: unlike a busk it has no crowd, no takings and
    // no end to protect, so the kind answer to "new instrument, new tempo"
    // is a fresh schedule rather than a refusal.
    if (this.tuneMode === 'busk') return;
    const before = this.journey.instrumentId;
    this.journey = chooseInstrument(this.journey, id);
    if (this.journey.instrumentId === before) return;

    const instrument = this.instrument();
    this.bard.setInstrument(instrument);
    this.notes.setInstrument(instrument);
    this.hud.setInstrument(instrument.name);
    this.refreshCase();
    saveJourney(this.journey, true);
    // What it sounds like, before a note of the tune is asked for.
    this.startAudio();
    TRY_OUT.forEach((semitone, i) => this.playPitch(semitone, i * TRY_OUT_GAP_SEC));
    if (this.tuneMode === 'walk') {
      this.closeWalkTune();
      // A tune chosen from a page opens as the first one did: its first note waits.
      this.tuneOpened = false;
      this.startWalkingTune();
    }
  }

  /**
   * Pin one song for the road to play, or hand the rotation back (v0.8
   * item 3 — the songbook choice, made diegetic). Refused mid-busk for the
   * same reason the case is: the tune in the air is the tune being judged.
   * The walking tune restarts at once on the new song, because a choice
   * that only takes effect at the next stop reads as a broken button.
   */
  private pinSong(id: string | null): void {
    if (this.tuneMode === 'busk') return;
    const before = this.journey.songChoice;
    this.journey = chooseSong(this.journey, id);
    if (this.journey.songChoice === before) return;

    this.refreshSongbook();
    saveJourney(this.journey, true);
    if (this.tuneMode === 'walk') {
      this.closeWalkTune();
      // A tune chosen from a page opens as the first one did: its first note waits.
      this.tuneOpened = false;
      this.startWalkingTune();
    }
  }

  /**
   * Let one of the family's own tunes go (task 247), once its row's question
   * was answered yes. Only ever a custom tune — the HUD offers the × on no
   * other row, and `deleteCustomSong` only touches the family's shelf. If
   * the tune was pinned the walk hands back to wandering, the same path the
   * wander row takes (refused mid-busk like any pin change, so the busk's
   * tune is never pulled from under it — the book is shut then anyway).
   */
  private letTuneGo(id: string): void {
    const song = loadCustomSongs().find((s) => s.id === id);
    if (!song) return;
    if (this.journey.songChoice === id) {
      if (this.tuneMode === 'busk') return;
      this.pinSong(null);
    }
    deleteCustomSong(id);
    this.refreshSongbook();
    this.hud.say(letGoFarewell(song.title), 8);
  }

  /** Hand the HUD the songbook and which tune is pinned. */
  private refreshSongbook(): void {
    // The same per-song walk record the festival's set list is drawn from —
    // a diary fact, so a page may wear without the book ever grading it.
    const walks = allSongWalks();
    const entries: SongEntry[] = SONGS.map((song) => ({
      id: song.id,
      name: song.title,
      wear: wearTier(walks[song.id] ?? 0),
    }));
    // Book Two stands on its own shelf once the festival has heard the
    // by-heart book (task 165; DESIGN's post-festival choice). Growth is a
    // new volume, never a change to Book One — and a household that has
    // not reached the festival sees the book exactly as it always was.
    if (this.journey.festivals >= 1) {
      for (const song of BOOK_TWO_SONGS) {
        // Each page names its key on the shelf: the volume is about true
        // keys, so the reader can see which one a tune lives in before
        // opening it.
        const keyName = song.key ? keyDisplayName(song.key) : null;
        entries.push({
          id: song.id,
          name: song.title,
          wear: wearTier(walks[song.id] ?? 0),
          ...(keyName ? { keyName } : {}),
        });
      }
    }
    // A family's own tunes (task 176's last piece): a shelf that exists only
    // once something has been recorded, same no-shelf-until-earned pattern
    // as Book Two above. Wear tracks like any other song — a custom tune
    // carried on the road wears in exactly the same way.
    const customSongs = loadCustomSongs();
    if (customSongs.length > 0) {
      entries.push({ id: '', name: 'Your songs', heading: true });
      for (const song of customSongs) {
        entries.push({ id: song.id, name: song.title, wear: wearTier(walks[song.id] ?? 0), letGo: true });
      }
    }
    // The ladder row names what it opens (task 238): practice, while the
    // pinned tune has notes to find; otherwise a blank page to make a song.
    this.hud.setSongbook(entries, this.journey.songChoice, freePlayRowLabel(this.practiceSong()));
  }

  /** The tune the free-play ladder opens with as practice, or null to wander. */
  private practiceSong(): Song | null {
    return this.journey.songChoice
      ? songForPass(this.journey.songChoice, biomeAt(this.road, this.journey.s), 0)
      : null;
  }

  private strikeCamp(): void {
    this.toSeat = null;
    this.closeLine();
    this.heartHeard = null;
    this.hud.hidePage();
    // A rehearsal cut short by the day turning over is simply not written:
    // the next fire asks again, which is the kind reading of a closed tab.
    // An interrupted festival set is the same, whole: the eve returns.
    if (this.tuneMode === 'rehearsal') {
      this.performance = null;
      this.tuneMode = null;
      this.rehearsalSong = null;
      this.ink = null;
      this.notes.setActive(false);
      this.notes.setHeadsAlpha(1);
    }
    this.festivalQueue = null;
    this.festivalBreathSec = 0;
    this.festivalCheerSec = 0;
    this.hud.putChoiceAway();
    if (this.festivalPlace) {
      this.festivalPlace = null;
      this.disperse();
      this.listenerSlots.length = 0;
      this.buskCrowd = null;
      this.hushApplause?.();
      this.hushApplause = null;
    }
    if (this.festivalGrounds) {
      this.scene.remove(this.festivalGrounds.group);
      this.festivalGrounds.dispose();
      this.festivalGrounds = null;
    }
    if (!this.campfire) return;
    this.scene.remove(this.campfire.group);
    this.campfire.dispose();
    this.campfire = null;
  }

  // --- idle --------------------------------------------------------------

  /**
   * What the case caught while nobody was here.
   *
   * Collected once, and the open-case record is cleared the moment it pays out
   * so a crash between here and the next save cannot pay twice. The purse is not
   * seen to fill yet: `showLeft` does that on the walk. One thing a leg, however
   * often the phone is put down, and at the fire only the coins.
   */
  private collectIdle(): void {
    const { coins, delight } = idleYield(loadIdle(), Date.now());
    saveIdle(null);
    if (coins <= 0 && delight <= 0) return;
    this.journey = earn(this.journey, coins, delight);
    if (this.journey.phase === 'resting' || this.journey.journal.some((entry) => entry.kind === IDLE_JOURNAL_KIND)) {
      if (!this.left) this.hud.setCoins(this.journey.coins);
      return;
    }
    this.left = leftThing(this.journey.campfires);
    this.journey = recordEntry(this.journey, { kind: IDLE_JOURNAL_KIND, line: this.left.line });
  }

  /**
   * He looks into the case: what was left there, held up over the road, and its
   * coins on their way to the purse (M87). After the first few notes, when the
   * sign has gone and nothing else is being said or is about to happen.
   */
  private showLeft(): void {
    const { left, hud } = this;
    if (!left) return;
    // A price is being read: the purse must be the true one.
    if (hud.isMenuOpen) hud.setCoins(this.journey.coins);
    if (hud.isMenuOpen || hud.isSignUp || hud.journalHoldLeft > 0 || hud.hasWaitingLine) return;
    if ((this.performance?.hits ?? 0) < LEFT_AFTER_HITS || this.wait.heldMs > 0 || !this.nothingAhead()) return;
    this.left = null;
    hud.say(left.said, LEFT_HOLD_SEC);
    hud.showGift(left, true);
    hud.awaitCoins(true);
    this.leftCoins = window.setTimeout(
      () => flyCoins(this.hudHost, hud.giftAt, hud.purseAt, 3, this.coinLanded, 1, hud.roundTheGift),
      LEFT_COINS_AFTER_MS,
    );
  }

  /**
   * The songbook's endpapers: press the whole save into a small file the
   * family keeps, or unfold one back in. This is the only backstop that
   * survives Safari ITP's 7-day storage eviction, a cleared browser, or a
   * new device — and it fits the no-accounts constraint because it is
   * paper, not login. The file work lives here rather than in
   * `core/keepsake.ts` so the core stays pure and testable; this method is
   * DOM glue by design.
   */
  private keepsake(action: 'save' | 'restore'): void {
    const late = this.lateOr(() => this.keepsake(action));
    if (!late) return;
    if (action === 'save') {
      // Write the newest state out first, so the file holds this very
      // moment rather than the last throttled save.
      this.persist();
      const { exportKeepsake, KEEPSAKE_FILENAME } = late;
      const text = exportKeepsake();
      if (!text) {
        this.hud.say('There is no walk to save yet.', 5);
        return;
      }
      void handOver('keep', KEEPSAKE_FILENAME, new Blob([text], { type: 'application/json' })).then(
        (how) => how === 'downloaded' && this.kept(true),
        () => this.kept(false),
      );
      return;
    }

    const input = document.createElement('input');
    input.type = 'file';
    // Android greys out files of any other type, and a keepsake that came back
    // through a message has often lost its own. Ours says what it is inside.
    const phone = phoneFiles();
    if (!phone || phone.picksByType) input.accept = '.json,application/json';
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (!file) return;
      file
        .text()
        .then((text) => {
          const result = late.importKeepsake(text);
          if (result === 'restored') {
            // From here the records in storage are truer than this stage's
            // memory. Hold every save until the reload re-reads them — see
            // `restoring`'s comment for the overwrite this prevents.
            this.restoring = true;
            copyToShelf();
            this.hud.say('Your walk is back.', 6);
            setTimeout(() => location.reload(), 1200);
          } else if (result === 'nothing-inside') {
            this.hud.say('That saved walk is empty.', 8);
          } else {
            this.hud.say('That file is not a saved walk.', 8);
          }
        })
        .catch(() => {
          this.hud.say('That file would not open.', 8);
        });
    });
    whenFingerLifts(() => input.click());
  }

  /** The copy of the walk is somewhere safe, or is not. The phone app's shell calls this. */
  kept(safe: boolean): void {
    this.hud.say(safe ? 'Saved. That file brings your walk back on any phone.' : 'The copy could not be saved there.', 6);
  }

  /**
   * Press tonight's road into a postcard: the frame as it stands, in a
   * painted border, with the road's name and the tune that was carried.
   *
   * The game uploads nothing: no share endpoint and no link. The card is a PNG
   * in the downloads folder, or in the app one for the phone's share sheet,
   * and what happens to it afterwards is the player's business and nobody's metric. That is also
   * why the card can say nothing gradable (`core/postcardCard.ts` carries
   * the whole argument, and a test enforces it): the one artefact this game
   * hands to somebody who is not playing it must show presence, never
   * performance.
   *
   * The capture is the delicate part. The renderer runs with
   * `preserveDrawingBuffer: false`, so by the time any handler reads the
   * canvas the buffer has already been presented and cleared — drawing the
   * WebGL canvas into a 2D context here would copy black and press a
   * postcard of nothing. `tools/postcard.mjs` learned this the hard way and
   * the fix is the same one: render explicitly, then `readPixels` in the
   * same task, before the browser gets a turn. The rows come back bottom-up
   * from GL, so they are flipped on the way into the image.
   */
  private pressPostcard(): void {
    const late = this.lateOr(() => this.pressPostcard());
    if (!late) return;
    const renderer = this.app.renderer;
    const gl = renderer.getContext();
    const w = gl.drawingBufferWidth;
    const h = gl.drawingBufferHeight;
    if (!w || !h) {
      this.hud.say('The light is not right for a postcard just now.', 7);
      return;
    }

    this.app.renderFrame(this.scene, this.camera, 8);
    const pixels = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

    const frame = document.createElement('canvas');
    const onStage = this.festivalPlace === 'stage';
    frame.width = w;
    // Upright, below the stage there is only bare ground.
    frame.height = onStage && h > w ? Math.round(h * 0.86) : h;
    const frameCtx = frame.getContext('2d');
    if (!frameCtx) return;
    const image = frameCtx.createImageData(w, h);
    const stride = w * 4;
    for (let y = 0; y < h; y++) {
      const from = (h - 1 - y) * stride;
      image.data.set(pixels.subarray(from, from + stride), y * stride);
    }
    frameCtx.putImageData(image, 0, 0);

    const carried = this.journey.songChoice
      ? songForPass(this.journey.songChoice, biomeAt(this.road, this.journey.s), 0).title
      : null;
    const card = onStage ? late.festivalPostcard(this.journey.festivals) : late.postcardLines(roadName(this.road.seed), carried, this.journey.campfires);
    this.paintPostcard(frame, card, late.POSTCARD_FILENAME);
  }

  /**
   * The card itself: the picture matted on parchment, the road's name under
   * it, the two lines under that.
   *
   * Everything is sized off the captured frame's width so the card comes out
   * the same postcard on a phone as on a desktop — a fixed 24px title would
   * be a caption on one and a headline on the other. The mat is a hairline
   * of the dark warm ink the HUD uses for its washes, which is the only
   * thing keeping a dusk frame from bleeding into the cream.
   */
  private paintPostcard(frame: HTMLCanvasElement, card: PostcardCard, filename: string): void {
    const w = frame.width;
    const margin = Math.round(w * 0.06);
    const mat = Math.max(1, Math.round(w * 0.006));
    const titleSize = Math.max(16, Math.round(w * 0.042));
    const bodySize = Math.max(12, Math.round(w * 0.027));
    const gap = Math.round(bodySize * 1.7);

    const cardW = w + margin * 2;
    const textTop = margin + frame.height + Math.round(margin * 0.9);
    const cardH = textTop + titleSize + Math.round(gap * 0.6) + gap * card.lines.length + margin;

    const canvas = document.createElement('canvas');
    canvas.width = cardW;
    canvas.height = cardH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const parchment = ctx.createLinearGradient(0, 0, 0, cardH);
    parchment.addColorStop(0, '#f2e6cd');
    parchment.addColorStop(1, '#e3d0ab');
    ctx.fillStyle = parchment;
    ctx.fillRect(0, 0, cardW, cardH);

    ctx.fillStyle = '#2a1e20';
    ctx.fillRect(margin - mat, margin - mat, w + mat * 2, frame.height + mat * 2);
    ctx.drawImage(frame, margin, margin);

    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#3b2a20';
    ctx.font = `italic ${titleSize}px ${BOOK_FACE}`;
    ctx.fillText(card.title, margin, textTop + titleSize);

    ctx.fillStyle = '#5a4433';
    ctx.font = `italic ${bodySize}px ${BOOK_FACE}`;
    let y = textTop + titleSize + Math.round(gap * 0.6);
    for (const line of card.lines) {
      y += gap;
      ctx.fillText(line, margin, y);
    }

    canvas.toBlob((blob) => {
      if (!blob) {
        this.hud.say('The postcard would not take the ink. The road walks on.', 7);
        return;
      }
      void handOver('send', filename, blob).then(
        (how) => how === 'downloaded' && this.hud.say('The postcard is pressed. Keep it, or send it to somebody.', 8),
        () => this.hud.say('The postcard would not take the ink. The road walks on.', 7),
      );
    }, 'image/png');
  }

  /**
   * The choice after the festival (DESIGN.md: autonomy is the design): three
   * pictures on paper, with the crowd still there above them (M96, run 526).
   * Until something is chosen a tap on the road makes everybody cheer again.
   */
  private showFestivalChoice(): void {
    this.hud.showChoice(FESTIVAL_CHOICE.title, [
      { label: FESTIVAL_CHOICE.postcard, picture: postcardMark, pick: () => this.postcardOfTheCrowd() },
      // Nothing new to somebody who carries a tune from it already.
      ...(openedBookTwo(this.journey, allSongWalks())
        ? []
        : [{ label: FESTIVAL_CHOICE.bookTwo, picture: (size: string) => doorMark('bookTwo', size), pick: () => this.showBookTwo() }]),
      { label: FESTIVAL_CHOICE.walkOn, picture: (size) => doorMark('walkOn', size), pick: () => this.walkOn() },
    ]);
  }

  /** Everybody's hands go up, and then the picture is taken. */
  private postcardOfTheCrowd(): void {
    this.cheerAgain();
    window.setTimeout(() => {
      if (this.festivalPlace === 'stage') this.pressPostcard();
    }, 450);
  }

  /** What the second book is about: a real half step, through the voice in his hands. */
  private showBookTwo(): void {
    this.hud.showChoice(
      HALF_STEP.title,
      [
        {
          label: HALF_STEP.open,
          picture: (size) => doorMark('bookTwo', size),
          pick: () => {
            // Back at the three doors when the book is shut.
            this.showFestivalChoice();
            this.hud.openBookTwo();
          },
        },
        { label: HALF_STEP.back, picture: (size) => doorMark('back', size), pick: () => this.showFestivalChoice() },
      ],
      {
        label: HALF_STEP.again,
        play: () => {
          this.startAudio();
          this.playPitch(5, 0);
          this.playPitch(6, HALF_STEP_SEC);
        },
      },
    );
    if (this.journey.journal.some((entry) => entry.line === BOOK_TWO_JOURNAL_LINE)) return;
    this.journey = recordEntry(this.journey, { kind: 'festival', line: BOOK_TWO_JOURNAL_LINE });
    saveJourney(this.journey, true);
  }

  /** One cheer at a time, however fast the thumb. */
  private cheerAgain(): void {
    if (this.cheerRestSec > 0) return;
    this.cheerRestSec = FESTIVAL_ENCORE_SEC;
    this.thankHim(1, FESTIVAL_ENCORE_SEC);
  }

  /**
   * Open the free-play staff (task 176 piece 4): the songbook's "Make a
   * song" door. `startAudio` runs first for the same reason `tap()` runs
   * it — this row's own pointerdown is the gesture, and a browser will not
   * hand out an AudioContext without one. If audio genuinely cannot start
   * (`audioFailed`), the screen stays unopened rather than opening silent
   * and unexplained; the songbook itself remains reachable either way.
   */
  private openFreePlay(): void {
    if (this.freePlayScreen || this.lineScreen) return;
    this.startAudio();
    const ctx = this.ctx;
    const destination = this.musicBus ?? this.master;
    if (!ctx || !destination) return;
    const late = this.lateOr(() => this.openFreePlay());
    if (!late) return;
    this.freePlayScreen = new late.FreePlayScreen(this.hudHost, ctx, destination, {
      voice: this.instrument().voice,
      scaffold: this.scaffold,
      // Task 233: a tune pinned in the songbook comes with the ladder as
      // practice (a pip on its next note); wandering opens plain free play.
      practice: this.practiceSong(),
      paper: this.hud.paperNow,
      chrome: () => this.hud.layout,
      onClose: () => this.closeFreePlay(),
    });
    this.hud.setPractising(true);
  }

  /**
   * Tonight's line: from the carried tune, else from the ones played today, the
   * latest first. The first fire asks for an opening, the line anyone knows.
   */
  private lineFor(): { song: Song; line: LineNote[] } | null {
    const { songChoice, tunes, campfires } = this.journey;
    const biome = biomeAt(this.road, this.journey.s);
    const ids = songChoice ? [songChoice] : tunes.length > 0 ? [...tunes].reverse() : [null];
    const songs = ids.map((id) => songForPass(id, biome, 0));
    const known = this.lineKnown;
    if (campfires > 1) {
      return mostUsefulLine(songs, known, (step) => readingOf(this.scaffold, step), this.scaffold.lines, (step) => claimOf(this.scaffold, step));
    }
    const line = fireLine(songs[0], known);
    return line.length > 0 ? { song: songs[0], line } : null;
  }

  private readonly lineKnown = (step: number) => askOutright(this.scaffold, step);

  /** The line begun at this fire and not finished (M233), or else the one it would ask for. */
  private tonightsLine(): { song: Song; line: LineNote[]; from?: KeptLine } | null {
    const kept = this.journey.fireLine;
    if (kept && !kept.done) {
      const song = songForPass(kept.song, '', 0);
      const line = song.id === kept.song ? lineByKey(song, kept.key, this.lineKnown) : null;
      if (line) return { song, line, from: kept };
    }
    return this.lineFor();
  }

  /** Kept at every tap: the phone may ring at any of them. Once it is answered, the next fires ask for another. */
  private keepLine(line: readonly LineNote[], kept: KeptLine): void {
    this.journey = noteFireLine(this.journey, kept);
    if (kept.done) {
      this.scaffold.lines = rememberLine(this.scaffold.lines ?? [], line);
      saveScaffold(this.scaffold, true);
    }
    saveJourney(this.journey, true);
  }

  /** The tune this fire asks for by heart, once its line is done with (core/byHeart.ts). */
  private heartTune(): Song | null {
    const { songChoice, tunes, roads, hearts } = this.journey;
    const biome = biomeAt(this.road, this.journey.s);
    const easy = (id: string) => {
      const song = songForPass(id, biome, 0);
      return song.id === id && song.notes.every((note) => {
        const step = note.rest ? null : stepInKey(note.semitone, songKey(song));
        return step === null || letterGone(this.scaffold, step);
      });
    };
    const id = byHeartTune(songChoice, tunes, roads, easy, hearts);
    return id === null ? null : songForPass(id, biome, 0);
  }

  /** The fire's line (core/fireLine.ts). Leaving early is an answer too, and nothing is said about it. */
  private openLine(): void {
    const tonight = this.tonightsLine();
    if (this.lineScreen || this.freePlayScreen || !tonight) return;
    this.startAudio();
    const late = this.lateOr(() => this.openLine());
    if (!late) return;
    const { song, line, from } = tonight;
    let kept: KeptLine = from ?? { song: song.id, key: lineKey(line), progress: LINE_START, told: [] };
    this.keepLine(line, kept);
    const { ctx } = this;
    const destination = this.musicBus ?? this.master;
    const answers = new FireAnswers(this.scaffold);
    this.lineScreen = new late.FireLineScreen(this.hudHost, {
      ...tonight,
      voice: this.instrument().voice,
      sound: ctx && destination ? { ctx, destination } : null,
      paper: this.hud.paperNow,
      chrome: () => this.hud.layout,
      onAsked: (step, found) => {
        answers.answer(step, found);
        saveScaffold(this.scaffold, true);
      },
      onProgress: (progress, told) => {
        // Found at the last note, not when it has played back.
        kept = { ...kept, progress, told, ...(lineFound(progress, line) ? { done: 'found' as const } : {}) };
        this.keepLine(line, kept);
      },
      onClose: () => {
        this.closeLine();
        if (!kept.done) this.keepLine(line, { ...kept, done: 'left' });
        this.openTonightsPage();
      },
    });
    this.hud.setPractising(true);
  }

  private closeLine(): void {
    if (!this.lineScreen) return;
    this.lineScreen.destroy();
    this.lineScreen = null;
    this.hud.setPractising(false);
  }

  private closeFreePlay(): void {
    this.freePlayScreen?.destroy();
    this.freePlayScreen = null;
    this.hud.setPractising(false);
    // Picks up anything saved this visit (task 176's last piece) — cheap
    // either way, so this doesn't need to know whether a save happened.
    this.refreshSongbook();
  }

  /**
   * Open the MIDI file picker (task 177, piece 4's last slice): the
   * songbook's "Import a song" door. No audio to start here — nothing
   * plays until the imported tune is actually walked with — so unlike
   * `openFreePlay` this needs no `AudioContext`, only the row's own
   * pointerdown as the gesture the browser's file picker requires.
   */
  private openImportMidi(): void {
    if (this.importDialog) return;
    const late = this.lateOr(() => this.openImportMidi());
    if (!late) return;
    this.importDialog = new late.ImportSongDialog(this.hudHost, {
      onSaved: () => this.refreshSongbook(),
      onDone: () => this.closeImportMidi(),
    });
  }

  private closeImportMidi(): void {
    this.importDialog?.destroy();
    this.importDialog = null;
  }

  /** One exact pitch through the current instrument, `delaySec` from now. */
  private playPitch(semitone: number, delaySec: number): void {
    const ctx = this.ctx;
    const destination = this.musicBus ?? this.master;
    if (!ctx || !destination) return;
    try {
      playVoiceNote(
        ctx,
        destination,
        this.instrument().voice,
        semitoneToFrequency(AUDIO_MANIFEST.rootFrequencyHz, semitone),
        ctx.currentTime + 0.005 + Math.max(0, delaySec),
        { holdSec: 0.7, gain: 0.2 },
      );
    } catch {
      // One silent note; the card still shows the sign.
    }
  }

  /**
   * Change bench cushions (task 157), by the contract profiles.ts wrote
   * down after the race was measured: every save path keys through the
   * pointer at WRITE time, so the order here is load-bearing —
   * force-save the leaving session under its own bookmark, then guard
   * every later save (the keepsake import's `restoring` pattern; the
   * reload's own pagehide would otherwise write this session into the
   * arriving bookmark's keys), then move the pointer, then reload.
   */
  private switchBookmark(to: 0 | 1): void {
    this.persist();
    this.restoring = true;
    setActiveBookmark(to);
    location.reload();
  }

  /** The four pictures (M81). A tier is only ever applied at a start, so another one needs one. */
  private pictures(): PictureChoice[] {
    return pictureChoices(loadQualityOverride(), this.app.quality.tier, this.app.autoTier);
  }

  /** The reload's own pagehide saves the walk, so it comes back where it stood. */
  private choosePicture({ tier, restarts }: PictureChoice): void {
    saveQualityOverride(tier);
    this.persist();
    if (restarts) location.reload();
  }

  /** Write everything down now. */
  persist(): void {
    if (this.restoring) return;
    saveScaffold(this.scaffold, true);
    saveJourney(this.journey, true);
    saveIdle({
      // A page closed while hidden was left when it was hidden.
      since: this.leftAtMs ?? Date.now(),
      instrumentId: this.journey.instrumentId,
      // The busk's crowd, when there is one. The walk's tune also carries a
      // warmth, but it has no crowd, and letting it stand in here would
      // quietly halve the idle yield of anyone who closed the tab mid-road.
      quality: this.tuneMode === 'busk' && this.performance ? this.performance.peakWarmth : 0.5,
    });
    copyToShelf();
  }

  // --- particles ---------------------------------------------------------

  private buildFields(density: number): void {
    const budget = (n: number) => Math.max(6, Math.round(n * density));
    const palette = DEFAULT_PALETTE;
    const add = (id: string, field: ParticleField) => {
      field.setOpacity(0);
      this.scene.add(field.mesh);
      this.fields.push({ id, field, opacity: 0 });
    };
    add('fluff', new ParticleField(seedFluff(budget(90)), this.road.seed));
    add(
      'leaf',
      new ParticleField(
        fallingLeaves(budget(70), palette.canopy, palette.accentAlt),
        this.road.seed + 3,
      ),
    );
    add('dust', new ParticleField(sunDust(budget(120)), this.road.seed + 7));
    add('firefly', new ParticleField(fireflies(budget(80)), this.road.seed + 11));
    add('tide', new ParticleField(seedFluffTide(budget(480)), this.road.seed + 13));
    add('mist', new ParticleField(kneeMist(budget(110)), this.road.seed + 17));
    add('rain', new ParticleField(sunShower(budget(900)), this.road.seed + 19));
    add('snow', new ParticleField(unseasonalSnow(budget(1100)), this.road.seed + 23));
    add('beetles', new ParticleField(glowBeetles(budget(130)), this.road.seed + 29));
  }

  /**
   * Which motes belong here, now.
   *
   * Keyed to biome and to the light rather than switched on by a flag: seed
   * fluff over open pasture in the middle of the day, leaves under the
   * forest canopy, dust where the sun rakes low, and fireflies only once it
   * is properly late. Targets are crossfaded over a couple of seconds so
   * walking out of a wood does not switch the air off.
   */
  private updateFields(dt: number): void {
    const biome = biomeAt(this.road, this.journey.s);
    const shape = dayShape(this.shownDayFraction);
    this.world.moveView(dt);
    // Both last over midnight, where the hour starts again from 0 (run 511).
    const hour = this.shownDayFraction;
    this.world.lightWindows(Math.max(smoothstep(0.62, 0.8, hour), 1 - smoothstep(0.02, 0.08, hour)));
    const own: Record<AirField, number> = {
      fluff: biome === 'village' ? shape.daylight * 0.85 : 0,
      leaf: biome === 'forest' ? 0.75 : 0,
      dust: shape.twilight * 0.8,
      // Dusk, and not a moment before. A firefly at noon is a bug in both
      // senses; the ramp starts after the light has properly gone amber.
      firefly: Math.max(smoothstep(0.8, 0.88, hour), 1 - smoothstep(0.08, 0.16, hour)),
      tide: 0,
      mist: 0,
      rain: 0,
      snow: 0,
      beetles: 0,
    };
    // A weather meeting shows its weather (task 307): the line is the page,
    // and the page should match the picture.
    const targets: Record<string, number> = withMeetingAir(own, this.metAir);

    const wind = this.app.globals.uWindDirection.value;
    const strength = this.app.globals.uWindStrength.value;
    const time = this.app.globals.uTime.value;
    const blend = Math.min(1, dt * 0.5);

    for (const entry of this.fields) {
      const target = targets[entry.id] ?? 0;
      const met = this.metAir?.[entry.id as AirField];
      entry.opacity += (target - entry.opacity) * (met ? Math.min(1, dt * MEETING_AIR_RATE) : blend);
      entry.field.setOpacity(entry.opacity);
      if (entry.opacity > 0.001) {
        entry.field.update(this.subject.position, time, wind, strength);
      }
    }
  }

  // --- interruptions (ROADMAP M6) ------------------------------------------
  //
  // A call, the lock button, another app, a headset pulled out. One rule for
  // all of them: save, go quiet, and on the way back let the next note wait to
  // be tapped, so nothing went by while nobody was looking.

  /** The game is no longer on screen. There may be no later chance to save. */
  private leave(): void {
    if (this.leftAtMs !== null) return;
    this.leftAtMs = Date.now();
    this.pauseTune();
    this.persist();
  }

  private comeBack(): void {
    const left = this.leftAtMs;
    if (left === null) return;
    const awayMs = Date.now() - left;
    if (!this.restoring && dayKey() !== this.journey.dayKey && !staysOnRoad(this.journey.phase, awayMs)) {
      // A new day, a new road. `leave` has saved, and saving again now would
      // forget how long they were away, so hold the reload's own save off.
      this.restoring = true;
      location.reload();
      return;
    }
    this.leftAtMs = null;
    if (this.restoring) return;
    if (awayMs >= WELCOME_AFTER_MS) {
      this.collectIdle();
    } else {
      // Playing again: an absence that is over must not pay out later.
      saveIdle(null);
    }
    if (!this.hushed) this.wakeSound();
  }

  /** Go silent until the next touch. The phone app's shell calls this. */
  hush(): void {
    this.hushed = true;
    this.pauseTune();
  }

  /** Close the top thing that is open; false when there is nothing to close. */
  back(): boolean {
    if (this.importDialog) this.closeImportMidi();
    else if (this.freePlayScreen) this.freePlayScreen.back();
    else if (this.lineScreen) this.lineScreen.back();
    else if (this.rehearsalSong && !this.festivalQueue && !this.hud.isMenuOpen) this.finishRehearsal(true);
    else return this.hud.closeTop();
    return true;
  }

  private pauseTune(): void {
    const { ctx, performance } = this;
    this.turn.want(false);
    this.tuneToSimClock();
    if (ctx) {
      this.soundWatch.stop(ctx.currentTime);
      void ctx.suspend().catch(() => undefined);
    }
    if (performance && !this.posed) {
      this.wait.pickUp(this.beats, performance.noteIndex);
    }
  }

  /**
   * Somebody is reading the songbook or the case (M11). The bard stands and the
   * next note waits, so choosing a tune costs nothing; the sound plays on.
   */
  private holdForMenu(open: boolean): void {
    if (open && this.performance && !this.posed) {
      this.wait.pickUp(this.beats, this.performance.noteIndex);
    }
  }

  private tuneToSimClock(): void {
    if (this.performance) this.tuneSimMs = this.tuneNowMs();
    this.tuneAnchorSec = Number.NaN;
  }

  /** Ask for sound again, unless the game is off screen. Safe on every touch. */
  private wakeSound(): void {
    if (this.leftAtMs !== null) return;
    this.hushed = false;
    const { ctx } = this;
    if (ctx) this.turn.want(this.soundOn);
    if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') {
      void ctx.resume().catch(() => undefined);
    }
  }

  private watchSound(): void {
    if (!this.ctx) return;
    const change = this.soundWatch.look(this.ctx.currentTime, performance.now());
    if (change === 'stopped') this.tuneToSimClock();
    else if (change === 'back' && this.performance) this.anchorToSimClock();
  }

  // --- audio -------------------------------------------------------------

  /**
   * Bring the audio up, inside a gesture.
   *
   * Every browser refuses an AudioContext outside one, and a game that
   * discovers this by throwing on frame one is a game that is silent for
   * the whole session. So this is called from the tap handler, is safe to
   * call on every tap, and gives up quietly and permanently if the browser
   * says no — the walk is still worth taking without sound.
   */
  private startAudio(): void {
    if (this.audioFailed) return;
    if (this.ctx) {
      this.wakeSound();
      return;
    }
    try {
      const ctx = new AudioContext();
      // The mute-switch and interruption/backgrounding fixes from
      // docs/research/mobile-friendly.md finding 2: opt into the playback
      // audio session (Safari-only, feature-detected — WebKit bug 237322),
      // and nudge the context awake on any state it didn't ask to be in,
      // rather than only on the next tap, so a call ending or the tab
      // regaining focus recovers sound as soon as the OS allows it.
      applyAudioSession(navigator as unknown as NavigatorWithAudioSession, this.soundOn);
      ctx.onstatechange = () => {
        if (!this.hushed) this.wakeSound();
      };
      const { volume: master, outdoors } = makeOutput(ctx);
      if (!this.soundOn) master.gain.value = 0;
      this.ctx = ctx;
      this.master = master;
      // The music and the outdoors are separate buses on purpose: the whole
      // "the walk sounds like white noise" failure was ambience sharing a
      // level with a music bed that was not there. `ambienceBusGain` is the
      // enforced ceiling (never more than half the music bus) and the only
      // legal way to set the ambience level — see audio/mix.ts.
      const musicBus = ctx.createGain();
      musicBus.gain.value = musicBusGain();
      musicBus.connect(master);
      this.musicBus = musicBus;
      this.ambience = new Ambience(ctx, outdoors, {
        seed: this.road.seed,
        masterGain: ambienceBusGain(this.mixInput()),
      });
      this.buildLayers(ctx, musicBus);
      if (this.performance) {
        // A busk already running keeps its clock: the anchor is set so that
        // the audio clock agrees with the simulation clock the notes have
        // been flying on, rather than restarting the tune.
        this.anchorToSimClock();
      }
      this.wakeSound();
    } catch {
      this.audioFailed = true;
      this.ctx = null;
      this.master = null;
    }
  }

  /**
   * The sound switch. Turns the volume down and nothing else: the tune is timed
   * by the audio clock, so stopping the sound itself would stop the walk.
   */
  private switchSound(on: boolean): void {
    this.soundOn = on;
    saveSoundOn(on);
    copyToShelf();
    // This tap may be the first one, and turning sound on should bring it.
    if (on) this.startAudio();
    const { ctx, master } = this;
    if (!ctx || !master) return;
    // Silent, the game leaves the phone to whatever else is playing.
    applyAudioSession(navigator as unknown as NavigatorWithAudioSession, on);
    this.turn.want(on);
    // Too short to hear as a fade, long enough not to click.
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(on ? MASTER_GAIN : 0, ctx.currentTime, 0.015);
  }

  /**
   * The backing band, as five held voices (`audio/output.ts`).
   *
   * `audio/adaptive.ts` decides *membership* — who has joined in and when —
   * and hands back bar-aligned ramps. All this has to provide is something
   * for those ramps to move.
   */
  private buildLayers(ctx: AudioContext, destination: AudioNode): void {
    for (const id of BACKING_LAYER_IDS) this.layers.set(id, makeBackingVoice(ctx, destination, id));
  }

  /**
   * The one description of the moment the whole mix keys off — mode, drive,
   * scene. `adaptiveDrive` picks the mode's own signal (crowd warmth in the
   * square, song meter on the road) so no second file re-invents the ternary.
   */
  private mixInput(): MixInput {
    const mode: AdaptiveMode = this.journey.phase === 'busking' ? 'busking' : 'walking';
    return {
      mode,
      drive: adaptiveDrive({
        mode,
        warmth: this.performance?.warmth ?? 0,
        meter: this.performance?.meter ?? 0,
      }),
      instrument: this.instrument(),
      dayFraction: this.shownDayFraction,
      biomeId: biomeAt(this.road, this.journey.s),
      weather: this.app.globals.uWindStrength.value > 0.95 ? 'breezy' : 'clear',
      water: this.world.riverHeardAt(this.journey.s),
    };
  }

  private updateAudio(): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const mix = this.mixInput();
    this.ambience?.setScene(mix);
    this.ambience?.update(ctx.currentTime);
    // The ear's lag, re-checked every frame but only followed when it moves
    // by more than the settle band — see audio/heardClock.ts.
    this.heardOffsetMs = settleHeardOffsetMs(this.heardOffsetMs, ctx);
    // Ducked, not fixed: as the arrangement fills, the outdoors steps back;
    // when the bard stops playing, the outdoors comes up. Safe every frame —
    // setMasterGain no-ops on sub-1e-4 changes.
    this.ambience?.setMasterGain(ambienceBusGain(mix));

    // The arrangement runs in every phase — gating it on a live performance
    // was exactly the "walk is silent" bug. The only real requirement is a
    // bar grid for layers to enter on.
    const barSec = (beatIntervalMs(this.tuneBpm) * this.tuneBeatsPerBar) / 1000;
    if (!Number.isFinite(this.tuneAnchorSec) || !(barSec > 0)) return;

    const update = updateAdaptive(this.adaptive, {
      mode: mix.mode,
      meter: this.performance?.meter ?? 0,
      warmth: this.performance?.warmth ?? 0,
      biomeId: mix.biomeId,
      key: this.tuneKey,
      instrument: mix.instrument,
      dayFraction: mix.dayFraction,
      nowSec: ctx.currentTime,
      barSec,
      barAnchorSec: this.tuneAnchorSec + this.tuneFirstBarMs / 1000,
    });
    this.adaptive = update.state;

    for (const command of update.changes) {
      const voice = this.layers.get(command.id);
      if (!voice) continue;
      const at = Math.max(command.startAtSec, ctx.currentTime);
      const hz = semitoneToFrequency(AUDIO_MANIFEST.rootFrequencyHz, command.semitoneOffset);
      for (const osc of voice.oscillators) {
        osc.frequency.cancelScheduledValues(at);
        osc.frequency.setValueAtTime(osc.frequency.value, at);
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, hz), at + command.rampSec);
      }
      voice.gain.gain.cancelScheduledValues(at);
      voice.gain.gain.setValueAtTime(voice.gain.gain.value, at);
      voice.gain.gain.linearRampToValueAtTime(command.targetGain, at + command.rampSec);
    }
  }

  /** One played note, at the pitch the staff is showing. */
  private sound(beat: Pick<SongBeat, 'semitone' | 'beats' | 'rest'>, gain?: number): void {
    const ctx = this.ctx;
    const destination = this.musicBus ?? this.master;
    if (!ctx || !destination || beat.rest) return;
    // One note per moment of the audio clock. While a call holds that clock
    // still, every tap would otherwise queue up and sound at once afterwards.
    if (ctx.currentTime === this.lastNoteSec) return;
    this.lastNoteSec = ctx.currentTime;
    const instrument = this.instrument();
    const holdSec = (beat.beats * beatIntervalMs(this.tuneBpm)) / 1000;
    const mix = this.mixInput();
    try {
      playVoiceNote(
        ctx,
        destination,
        instrument.voice,
        semitoneToFrequency(AUDIO_MANIFEST.rootFrequencyHz, beat.semitone),
        // A hair ahead of now: a note asked to sound in the past is a note
        // some browsers drop outright.
        ctx.currentTime + 0.005,
        // `melodyGain` is what makes a stopped bard noodle quietly in place:
        // 0.15 at an empty meter, 0.22 in full stride, smoothstepped so a
        // jittering meter does not tremolo the tune.
        { holdSec, gain: gain ?? melodyGain(mix.mode, mix.drive) },
      );
    } catch {
      // A voice that will not build is one silent note, not a broken busk.
    }
  }

  /** Send the whole backing away over a few seconds. Never a cut. */
  private fadeLayers(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const voice of this.layers.values()) {
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setValueAtTime(voice.gain.gain.value, now);
      voice.gain.gain.linearRampToValueAtTime(0, now + 3);
    }
    this.adaptive = initialAdaptiveState(now);
  }

  /**
   * The road's greeting, with the hour word following the SHOWN sky.
   * Run 94 caught the aside saying "this morning" over a dusk frame:
   * a resumed save (or a posed screenshot) opens at the hour it left,
   * and a greeting that contradicts the sky it hangs in breaks the one
   * moment the road speaks for itself.
   */
  private sayRoadAside(): void {
    this.saidTrailheadAside = true;
    const hourWord =
      this.journey.legIndex >= 1
        ? 'by moonlight'
        : this.shownDayFraction < 0.5
          ? 'this morning'
          : this.shownDayFraction < 0.85
            ? 'this afternoon'
            : 'this evening';
    this.hud.say(`${roadName(this.road.seed)}, ${hourWord}.`, 6);
  }

  // --- frame -------------------------------------------------------------

  render(_alpha: number, frameDt: number): void {
    const state = skyStateAt(this.shownDayFraction, morningOf(this.journey.campfires, this.journey.legIndex), eveningOf(this.journey));
    applyTimeOfDay(this.app.globals, state, this.app.sun);
    const biome = biomeAt(this.road, this.journey.s);
    // The land key's colour is the biome's; its strength is the hour's
    // (set inside applyTimeOfDay). Together: daylight binds the green
    // ladder toward the family of wherever the bard stands.
    this.app.globals.uLandKeyColor.value.setHex(
      LAND_KEYS[biome as keyof typeof LAND_KEYS] ?? LAND_KEYS.forest,
    );
    // Fog reach follows the same hour and biome (task 193 piece 2,
    // fogReach.ts, wiring the color-script's "Fog reach" spec): night and
    // noon pull it in, dawn/golden push it out, riverside's water band
    // gets its own longer reach so fog never desaturates it.
    const reach = fogReachAt(state.sunDirection.y, biome, TERRAIN_REACH);
    this.app.globals.uFogNear.value = reach.near * state.reach;
    this.app.globals.uFogFar.value = reach.far * state.reach;
    // The skylight-ambient-saturation gate (task 194 piece 3, skylightGate.ts):
    // keyed on dayFraction directly, not sun geometry, so it ranks the hours
    // the colour script needs (dawn/golden/dusk/night stay exactly 0) rather
    // than the sunAmount/sunHeight gates piece 2 measured leaking there.
    this.app.globals.uSkylightSatGate.value = skylightSatGate(this.shownDayFraction);
    this.sky.apply(state, this.app.globals.uTime.value);

    // Raise or lower tomorrow's road with the phase. A linear ramp rather
    // than an exponential ease: 0.8 per second means a frame posed at the
    // fire is at full strength in a second and a quarter, inside the settle
    // the screenshot tools already wait out, where an exponential of the same
    // nominal rate would still be a third short of it. Slow enough that a
    // player standing up from the fire sees the horizon let go rather than
    // blink.
    const wanted = this.journey.phase === 'resting' ? 1 : 0;
    const step = frameDt * 0.8;
    this.tomorrowShown += Math.max(-step, Math.min(step, wanted - this.tomorrowShown));
    this.tomorrowShown = Math.max(0, Math.min(1, this.tomorrowShown));
    this.sky.setTomorrow(this.tomorrowShown);

    // The first star arrives over a few seconds while met and goes the same
    // way after (task 313). Linear, like tomorrow's road, so a posed frame is
    // fully there inside the settle the screenshot tools wait out.
    // Placed afresh each frame at the fire, where a phone may be turned while it is up.
    if (this.campSky === 'moon') this.hangFireMoon(frameDt);
    else if (this.campSky) this.placeInSky('resting', this.campSky);
    const starStep = frameDt * MEETING_STAR_RATE;
    const starWanted = this.metStar ? 1 : 0;
    this.metStarShown = Math.max(
      0,
      Math.min(1, this.metStarShown + Math.max(-starStep, Math.min(starStep, starWanted - this.metStarShown))),
    );
    const sd = this.metStarDir;
    const kind = this.metSkyKind;
    const shown = this.metStarShown;
    this.sky.setMeetingStar(sd.x, sd.y, sd.z, kind === 'star' ? shown * (1 + starFlare(this.rings.at, this.app.globals.uTime.value)) : 0);
    if (this.journey.legIndex < 1) this.sky.setMeetingMoon(sd.x, sd.y, sd.z, kind === 'moon' ? shown : 0, this.metMoonRing);
    this.sky.setMeetingGreen(sd.x, sd.z, kind === 'green' ? shown : 0);

    // The journal card takes its wash from the sky it is floating in. It is
    // the only piece of DOM in the game that overlaps the world, and a fixed
    // neutral behind it was the one grey in a game that does not use grey.
    this.hud.setTone(state.horizon.r, state.horizon.g, state.horizon.b);

    // Wind gusts on a slow cycle, shared by grass, trees and the cloak.
    const t = this.app.globals.uTime.value;
    this.app.globals.uWindStrength.value =
      0.7 + Math.sin(t * 0.11) * 0.25 + Math.sin(t * 0.037 + 2.1) * 0.18;

    this.rig.calm = wantsCalm();
    const atFire = this.glanceAtFire();
    this.rig.glance = atFire || this.glanceAtWaiting();
    this.rig.glanceSwing = atFire ? 1 : this.greetHow.swing;
    this.rig.glanceBack = atFire ? 0 : this.greetHow.back;
    if (this.toSeat?.standing) {
      const back = Math.sin(this.shotFrom - this.festivalSpot().heading) < 0 ? -1 : 1;
      this.rig.glance = back * EDGE_SHOT.lag * Math.sin(Math.PI * this.toSeat.share);
      this.rig.glanceSwing = 0;
      this.rig.glanceBack = EDGE_SHOT.back / EDGE_SHOT.lag;
    }
    this.rig.update(this.subject, frameDt, (x, z) => terrainHeight(this.road, x, z));
    this.app.aimSunAt(this.subject.position);
    this.sky.mesh.position.copy(this.rig.camera.position);
    if (this.journey.legIndex >= 1) this.hangRoadMoon(state.starness, frameDt);
  }

  resize(width: number, height: number): void {
    this.rig.applyAspect(width, height);
    this.hud.resize();
  }

  // --- debug / tooling handles ------------------------------------------

  /**
   * Pose the game for a screenshot. Used by `tools/postcard.mjs`, which
   * cannot play the game and therefore needs it to hold still somewhere
   * specific. Kept deliberately small and side-effect-light: it moves the
   * bard and the clock and nothing else, so a posed frame is the same
   * frame a player would see standing there.
   */
  pose(options: { s?: number; dayFraction?: number; phase?: Phase | 'vista'; mood?: CameraMood }): void {
    // Let the tune run and the bard walk: the shutter has no thumb.
    this.posed = true;
    this.viewTune = null;
    this.closeMeetingTune();
    this.dropPay();
    this.flock.clear();
    this.blooms.clear();
    this.wait.cancel();
    this.notes.setWaiting(null);
    if (this.halted) {
      this.halted = false;
      this.pace = 1;
      this.bard.setPose('walking', 0);
    }
    if (options.s !== undefined) {
      this.journey = { ...this.journey, s: Math.max(0, Math.min(this.road.lengthM, options.s)) };
      this.world.update(this.journey.s);
      this.syncSubject();
      this.rig.reset();
    }
    if (options.dayFraction !== undefined) {
      this.journey = { ...this.journey, dayFraction: options.dayFraction };
      this.shownDayFraction = options.dayFraction;
      // The trailhead aside may still be on screen inside its hold; its
      // hour word must follow the clock this pose just set (run 94 caught
      // "this morning" over a dusk frame).
      if (this.saidTrailheadAside) this.sayRoadAside();
    }
    // 'vista' is a camera framing, not a journey phase — a vista is a place
    // you walk past and look at, not a state the game enters. Accepting it
    // here anyway, and translating it, is worth the two lines: it is the
    // obvious thing for a caller to ask for and silently crashing on
    // `FRAMINGS[undefined]` is a poor way to explain the distinction.
    if (options.phase === 'vista') {
      this.setPhase('walking');
      // A posed vista matches a real one: the tune rests while the camera
      // hands the frame to the landscape (see `arriveAt`).
      this.closeWalkTune();
      this.fadeLayers();
      this.walking = false;
      this.rig.setMood('vista', 0);
    } else if (options.phase !== undefined) {
      this.setPhase(options.phase);
    }
    if (options.mood !== undefined) this.rig.setMood(options.mood, 0);
    // A posed busk has to have notes in the air by the time the shutter
    // opens, and the tool only waits a couple of seconds. Winding the busk
    // clock to the second bar puts a full staff of notes on screen without
    // touching anything a player would experience differently.
    if (options.phase === 'busking' && this.performance) {
      // Everybody who would have come has come.
      if (this.buskCrowd) this.buskCrowd.present = this.buskCrowd.capacity;
      for (const slot of this.listenerSlots) {
        slot.away = false;
        slot.shownRadius = slot.radius;
      }
      this.updateListeners(0);
      this.tuneSimMs = beatIntervalMs(this.tuneBpm) * 3;
      this.anchorToSimClock();
      this.notes.update(this.tuneNowMs());
    }
    // Land the pose and the framing, rather than starting them easing.
    //
    // Everything above sets a *transition* going: `setPhase` blends the
    // bard's pose over 0.6 s and the rig's mood over 1.6 s. A player never
    // notices, because a player's browser runs sixty of those steps a
    // second. The screenshot harness does not: `App` caps a frame's
    // simulation at `MAX_CATCHUP_MS` (250 ms) and SwiftShader takes roughly
    // 600 ms to draw one of these frames, so the whole 1800 ms the tool
    // waits buys about three sim steps — 0.75 s. Measured on the campfire
    // shot, the bard's pose blend came back 0.417 on one run and 1.0 on the
    // next, off the same build. Every postcard of the seated bard has been
    // a coin toss between the pose and a crouch half-way out of a walk, and
    // that is what four rounds of critique described as a hunched red mass
    // with a lute floating off his shoulder. See `Bard.settlePose`.
    //
    // Note the `reset` moved down here from the `s` branch, where it ran
    // *before* `setPhase` started the mood transition and so was undone by
    // it. That is why a posed 'resting' frame was shot from a camera still
    // most of the way back at the walking framing, and it means any earlier
    // sweep of a `resting` framing constant was measured through the wrong
    // lens as well as at the wrong pose.
    // The turn toward whoever he is with lands too, and for exactly the
    // reason the pose blend does: it eases at 3.2 per second and the harness
    // buys about three quarters of a second of simulation, so a posed
    // encounter would otherwise be shot a third of the way through it.
    this.shownFacing = this.facing;
    if (this.toSeat) this.endWalkIn(0);
    this.bard.settlePose();
    this.syncSubject();
    this.rig.reset();
  }

  /** What the world looks like here, for the debug overlay. */
  describe(): string {
    return `${this.road.dayKey} · ${Math.round(this.journey.s)}/${Math.round(this.road.lengthM)} m · ${biomeAt(this.road, this.journey.s)} · ${skyStateAt(this.shownDayFraction).label}`;
  }

  dispose(): void {
    this.persist();
    this.app.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('pagehide', this.onPageHide);
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.removeEventListener('pointerdown', this.onAnyTouch, true);
    window.removeEventListener('pointerup', this.onAnyTouch, true);
    window.removeEventListener('pointerdown', this.onEveryTouch, true);
    this.freePlayScreen?.destroy();
    this.importDialog?.destroy();
    window.clearTimeout(this.leftCoins);
    this.touchRing.dispose();
    this.hud.dispose();
    this.notes.dispose();
    for (const entry of this.fields) {
      this.scene.remove(entry.field.mesh);
      entry.field.dispose();
    }
    this.strikeCamp();
    this.ambience?.dispose();
    for (const voice of this.layers.values()) {
      for (const osc of voice.oscillators) {
        try {
          osc.stop();
        } catch {
          // Already stopped; there is nothing left to silence.
        }
        osc.disconnect();
      }
      voice.filter.disconnect();
      voice.gain.disconnect();
    }
    this.layers.clear();
    void this.ctx?.close().catch(() => undefined);
    this.world.dispose();
    this.bard.dispose();
    this.contact.dispose();
    this.flock.dispose();
    this.blooms.dispose();
    for (const person of this.people) person.dispose();
    this.people.length = 0;
    this.sendPasserOff();
    this.disposeMet();
    this.shown.length = 0;
    this.sky.dispose();
  }
}

function article(name: string): string {
  return /^[aeiou]/i.test(name) ? 'An' : 'A';
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Whether a mesh the sight ray met would actually hide something: shown all
 * the way up its parents, and neither haze nor a glint (the same skips
 * `tools/meeting-frame.mjs` makes).
 */
function seenBy(object: Object3D): boolean {
  for (let p: Object3D | null = object; p; p = p.parent) if (!p.visible) return false;
  const m = (object as Object3D & { material?: Material | Material[] }).material;
  const first = Array.isArray(m) ? m[0] : m;
  if (first && first.depthTest === false) return false;
  if (first && first.transparent && first.opacity < 0.35) return false;
  return true;
}
