// Type definitions for @videochamada/embed

/** Feature flags that can be disabled at embed time (disable-only; DB-disabled always wins). */
export interface CallFeatures {
  chat?: boolean;
  clock?: boolean;
  controlBar?: boolean;
  closeButton?: boolean;
  raiseHand?: boolean;
  screenShare?: boolean;
  recording?: boolean;
  transcription?: boolean;
  virtualBackground?: boolean;
  hardwareTest?: boolean;
  pendingCallCard?: boolean;
  nameInput?: boolean;
  waitingRoom?: boolean;
  summary?: boolean;
}

export interface CallUrlOptions {
  /** Origin of your project — org subdomain or custom domain (e.g. https://acme.videochamada.com.br). */
  baseUrl: string;
  /** Call id returned by POST /api/calls. */
  callId: string;
  /** Pre-fill the participant name. */
  username?: string;
  /** Optional stable participant id. */
  userId?: string;
  /** Shortcut for `features.controlBar = false` so you can render your own controls. */
  hideControls?: boolean;
  /** Token from POST /api/calls/:id/access. Whoever has an attendant or supervisor token is the host. */
  accessToken?: string;
  /** `false` hides the built-in list of people waiting, so you can show your own. */
  approvalPanel?: boolean;
  /**
   * `true` only when your page was reloaded with this call on the screen: whoever was waiting or
   * approved continues. Otherwise a call mounted again asks again, as it may be another person.
   * Not needed with a `participantId` in the token.
   */
  pageReloaded?: boolean;
  /** Per-feature toggles; only `false` has an effect. */
  features?: CallFeatures;
}

/**
 * Theme tokens applied inside the call UI. Every value is a plain CSS value
 * (color, length, or font-family list). Unknown keys are ignored by the app.
 */
export interface CallTheme {
  /** Background of the call/video area. */
  background?: string;
  /** Panels/surfaces (chat, dialogs). */
  surface?: string;
  /** Control bar background. */
  controlBarBackground?: string;
  /** Standard control button background. */
  buttonBackground?: string;
  /** Control button text/icon color. */
  buttonText?: string;
  /** Accent / primary color for highlights. */
  accent?: string;
  /** End-call (hang up) button background. */
  endCallBackground?: string;
  /** Video tile background. */
  tileBackground?: string;
  /** Video tile corner radius (e.g. '14px'). */
  tileRadius?: string;
  /** Main text color. */
  textColor?: string;
  /** Font family list (e.g. 'Inter, sans-serif'). */
  font?: string;
}

export interface VideochamadaCallOptions extends CallUrlOptions {
  /** Where to mount the iframe: a CSS selector or an element. */
  container: string | HTMLElement;
  /** Theme tokens applied to the call UI on load. */
  theme?: CallTheme;
  /** iframe width (number = px). Default '100%'. */
  width?: number | string;
  /** iframe height (number = px). Default '100%'. */
  height?: number | string;
  /** iframe `allow` attribute. Defaults to camera; microphone; display-capture; autoplay; fullscreen. */
  allow?: string;
  /** iframe CSS border. Default '0'. */
  border?: string;
  /** iframe class attribute. */
  className?: string;
  /** iframe title (accessibility). */
  title?: string;
}

export interface CallStatus {
  audioEnabled?: boolean;
  videoEnabled?: boolean;
  screenShareEnabled?: boolean;
  chatOpen?: boolean;
  handRaised?: boolean;
  layoutMode?: 'mosaic' | 'sidebar' | string;
  participantCount?: number;
  isRecording?: boolean;
  connectionStatusVisible?: boolean;
}

/** Someone who asked to enter a call with host approval. */
export interface Admission {
  admissionId: string;
  name: string | null;
  /** Only when the person used an access token with a participant id. */
  participantId: string | null;
  status: 'waiting' | 'approved' | 'refused' | 'left' | 'expired';
  reason: 'gave_up' | 'connection_lost' | 'call_ended' | null;
  requestedAt: string;
  /** `false` when the waiting page stopped answering. */
  connected: boolean;
  /** Only while waiting: the meeting an approval made now is for. Pass it to `approveAdmission`. */
  meeting?: number;
}

/** What the waiting participant's own page is told. */
export interface EntryStatus {
  status: 'required' | 'waiting' | 'approved' | 'refused' | 'left' | 'expired' | 'unavailable';
  reason?: 'expired' | 'ended';
}

export interface AdmissionError {
  admissionId: string;
  code: string;
}

export type CallEvent =
  | 'ready'
  | 'status'
  | 'audioToggled'
  | 'videoToggled'
  | 'screenShareToggled'
  | 'participantJoined'
  | 'participantLeft'
  | 'callEnded'
  | 'admissionsChanged'
  | 'admissionRequested'
  | 'admissionApproved'
  | 'admissionRefused'
  | 'admissionLeft'
  | 'admissionError'
  | 'entryStatusChanged';

export const FEATURE_ALIASES: Record<string, string>;

export function buildCallUrl(opts: CallUrlOptions): string;

export class VideochamadaCall {
  constructor(options: VideochamadaCallOptions);
  readonly iframe: HTMLIFrameElement | null;
  readonly status: CallStatus;

  send(action: string, data?: unknown): void;

  toggleAudio(): void;
  mute(): void;
  unmute(): void;
  toggleVideo(): void;
  enableCamera(): void;
  disableCamera(): void;
  toggleScreenShare(): void;
  startScreenShare(): void;
  stopScreenShare(): void;

  openChat(): void;
  closeChat(): void;
  toggleChat(): void;
  toggleRaiseHand(): void;
  setLayout(layout: 'mosaic' | 'sidebar'): void;
  openLayoutDialog(): void;
  openSettings(): void;
  setTheme(theme: CallTheme): void;
  theme: CallTheme | null;
  toggleConnectionStatus(): void;
  endCall(): void;
  /** `meeting`: the one your list was showing for this person. */
  approveAdmission(admissionId: string, meeting: number): void;
  refuseAdmission(admissionId: string): void;

  getStatus(timeoutMs?: number): Promise<CallStatus>;

  on(event: 'admissionsChanged', handler: (payload: { waiting: Admission[] }) => void): () => void;
  on(event: 'admissionRequested' | 'admissionApproved' | 'admissionRefused' | 'admissionLeft', handler: (payload: Admission) => void): () => void;
  on(event: 'admissionError', handler: (payload: AdmissionError) => void): () => void;
  on(event: 'entryStatusChanged', handler: (payload: EntryStatus) => void): () => void;
  on(event: CallEvent, handler: (payload: any) => void): () => void;
  off(event: CallEvent, handler: (payload: any) => void): void;

  destroy(): void;
}

export default VideochamadaCall;
