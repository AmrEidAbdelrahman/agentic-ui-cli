import { type ImproveDraft, type TeamRules, type Adapter, type Annotation, type Handler, type Rect, type Target, type TeamAction, type TeamActionResult, type TeamNote, type TeamStatusList, type FlowCounts, type FlowEvent } from '../core/index.js';
import type { AgentLink } from './agent-link.js';
import { type PageProblem } from './problems.js';
import { type Settings, type ToolbarStorage } from './store.js';
export interface InitOptions {
    adapters?: Adapter[];
    handlers?: Handler[];
    /**
     * Handlers that are always shown, with no switch under Send to in the settings, e.g. the
     * extension's Export (a site turns it off in its own settings instead). A switch turned
     * off before is ignored.
     */
    alwaysOn?: string[];
    /** Namespace for saved annotations and settings. Defaults to the page origin. */
    project?: string;
    /**
     * Origins linked to this site (staging, for localhost). The stored notes may include notes made
     * there: they show on the same paths here, with pins in their own colour.
     */
    linkedOrigins?: string[];
    /**
     * Reads an export file (JSON, or the ZIP with screenshots) for the Notes panel's Import: a
     * tester's notes from staging show here as pins on the same pages, ready to send on.
     */
    importNotes?: (file: File) => Promise<{
        notes: Annotation[];
        origins: string[];
    }>;
    /**
     * Claude Code in development: the Claude panel pairs this page with a session's bridge (a code
     * from /agentic-ui-pair), shows the project's sessions, and picks the one that gets notes.
     */
    agentLink?: AgentLink;
    /** A panel to open once mounted (the host mounts again after pairing). */
    initialPanel?: 'claude';
    /** Team-wide defaults; a developer's saved settings override them. */
    defaults?: Partial<Settings>;
    /** Settings fixed to `defaults`: left out of the settings panel, and saved values ignored. */
    locked?: Array<'theme' | 'position' | 'shortcut' | 'color'>;
    /** What can be noted. Each defaults to true. `source: false` leaves file paths and lines out of notes. */
    capture?: {
        text?: boolean;
        area?: boolean;
        source?: boolean;
    };
    privacy?: {
        /** CSS selectors of elements that can't be noted. */
        mask?: string[];
        /** URL parameters kept in a note's address; the rest are dropped. */
        keepUrlParams?: string[];
    };
    ignoreAttribute?: string;
    /** Where annotations and settings are kept. Default localStorage. */
    storage?: ToolbarStorage;
    /** Storage key for settings. Default `agentic-ui:<project>:settings`. */
    settingsKey?: string;
    /** Shadow root mode. The extension uses 'closed' so page scripts can't read or click the toolbar. */
    shadowMode?: ShadowRootMode;
    /** Sets `data-agentic-ui-toolbar` on <html>, so the extension knows to step aside. Default true. */
    marker?: boolean;
    /** Short label shown on the bar, e.g. the environment ("staging"). */
    badge?: string;
    /**
     * Adds to a new annotation before it is saved, e.g. a screenshot and build info.
     * `hideUi()` hides the toolbar and pins until the returned function is called.
     */
    enrich?(a: Annotation, ctx: EnrichContext): Promise<Annotation>;
    /**
     * Shows the notes somewhere else when the Notes button is clicked, e.g. the extension's
     * side panel. Resolve false to show the toolbar's own list instead.
     */
    openNotes?(): boolean | Promise<boolean>;
    /** Screenshots a note keeps at most, up to 5 (MAX_SCREENSHOTS). */
    maxScreenshots?: number;
    /** Download buttons under the notes list, e.g. PDF or Spreadsheet. Each gets every note on this site. */
    downloads?: Array<{
        id: string;
        label: string;
        run(notes: readonly Annotation[]): Promise<void>;
    }>;
    /** Extra buttons for the settings panel, e.g. "Extension settings". */
    links?: Array<{
        label: string;
        onClick(): void;
    }>;
    /** Adds a close button to the bar; the host takes the toolbar down (e.g. the extension stops showing it on the tab). */
    onClose?(): void;
    /** Extra controls in a draft note's popover, e.g. a Jira assignee. */
    noteFields?: NoteField[];
    /** Called after a note is added or saved, with the values of `noteFields`. */
    afterSave?(a: Annotation, values: NoteFieldValues, toolbar: ToolbarController): void;
    /** Records the page as a video. Without it, there is no Flow button. */
    flow?: FlowHost;
    /**
     * The page's errors, warnings and failed requests, caught as they happen: counted on the
     * bar, listed to pick from, and made into notes. Without it, problems are only counted
     * while a flow records (FlowHost.events).
     */
    problems?: ProblemsHost;
    /**
     * Picks, releases or moves on a teammate's note in the tracker it was filed to (Jira, Azure
     * DevOps): start, review (deployed), resolve, and reopen with `opts.reason` and, when the
     * reporter keeps it ticked, `opts.screenshot` of the page now (a data: URL). Only notes with a
     * `stage` get the flow's actions. Resolve after the team's notes are reloaded with `setTeamNotes`.
     * Without it, their pins are read-only.
     */
    teamAction?(note: TeamNote, action: TeamAction, opts?: {
        reason?: string;
        screenshot?: string;
    }): Promise<TeamActionResult>;
    /**
     * The statuses a ticket can move to now, and moving it there: the note menu's Change status,
     * on team notes and on the user's own notes filed as a ticket. Without both, there is none.
     * Resolve `teamSetStatus` after the team's notes are reloaded.
     */
    teamStatuses?(note: TeamNote): Promise<TeamStatusList>;
    teamSetStatus?(note: TeamNote, to: string): Promise<TeamActionResult>;
    /**
     * Ticket fields on notes (Expected, Actual, Steps, Severity) and Improve, which drafts
     * them with a model. The tester always confirms a draft. Without it, notes are just comments.
     */
    improve?: ImproveHost;
}
/** Ticket fields and Improve: the host keeps the team's rules and talks to the model. */
export interface ImproveHost {
    /** Asked each time a popover opens. Null: no ticket fields on this site. */
    settings(): Promise<ImproveSettings | null>;
    /**
     * Drafts the fields for a note that has its screenshot and details. `clarified` is the
     * tester's answer to the model's question; then the model asks no other.
     */
    run(a: Annotation, ctx: {
        flowSteps: string[];
        clarified?: {
            question: string;
            answer: string;
        };
    }): Promise<ImproveDraft>;
    /** Opens the settings where a model is chosen. */
    setup?(): void;
}
export interface ImproveSettings {
    rules: TeamRules;
    /**
     * The model Improve uses, and where the note goes, e.g. "Sends the note and screenshot to
     * Anthropic". Null: no model, so only the form.
     */
    model: {
        label: string;
        privacy: string;
    } | null;
    /** No model yet, and the team hasn't turned AI off: Improve offers to connect one (`ImproveHost.setup`). */
    connect?: boolean;
}
/**
 * Records a flow: the host does the recording (the extension captures the tab), the
 * toolbar shows the button and the time. Errors thrown are shown on the toolbar.
 */
export interface FlowHost {
    /** Starts recording; `replay` also records the page's DOM (when `replay` below is offered). */
    start(opts?: {
        replay?: boolean;
    }): Promise<FlowRun>;
    /** Stops recording and saves it. */
    stop(): Promise<FlowRecording>;
    /**
     * Where the recording can go with a title and description, e.g. a Jira issue or Claude Code.
     * The first is the form's main button; after sending to one, the form offers the others.
     * Without it, the form can't send.
     */
    send?: FlowSend | FlowSend[];
    /** Opens the recording to watch or download it. */
    watch?(rec: FlowRecording): void;
    /** Deletes the recording. */
    discard?(rec: FlowRecording): Promise<void>;
    /** Deletes every recording of the site that wasn't sent (offered when several are waiting). Returns how many. */
    discardAll?(): Promise<number>;
    /** The problems so far in the recording, for the counters' list. */
    events?(): Promise<FlowEvent[]>;
    /** A recording already running when the toolbar mounts, e.g. after a page load. */
    running?: FlowRun;
    /**
     * Offers "Video + replay" next to Flow: the page's DOM recorded with the video. `on` is
     * the site's default. Without it, flows are video only.
     */
    replay?: {
        on: boolean;
    };
    /** False when a flow has no video: its steps and the page's problems, and maybe a page replay. Default true. */
    video?: boolean;
    /** No video, but the page is recorded as a replay (the npm toolbar): for the wording. */
    pageReplay?: boolean;
}
/** The page's problems, offered as a list to pick from and make into notes (InitOptions.problems). */
export interface ProblemsHost {
    /** Every problem kept, oldest first. */
    list(): PageProblem[];
    /** Called after each new problem. Returns the unsubscribe. */
    subscribe(fn: () => void): () => void;
    /** Adds the host's extras (e.g. build info) to a note made from a problem. */
    prepare?(a: Annotation): Promise<Annotation>;
}
/** One place a recorded flow can be sent. */
export interface FlowSend {
    /** e.g. "Send to Jira". */
    label: string;
    /** Whether sending is set up for this site. */
    available(): Promise<boolean>;
    /** `recordingKept`: the video didn't go with it and can still be downloaded (Watch). */
    run(rec: FlowRecording, form: {
        title: string;
        description: string;
    }): Promise<FlowSent>;
    /** Opens the destination's settings, for when it isn't set up. */
    setup?(): void;
}
export interface FlowSent {
    message: string;
    link?: string;
    key?: string;
    recordingKept?: boolean;
}
/** A recording in progress. */
export interface FlowRun {
    id: string;
    startedAt: number;
    counts?: FlowCounts;
    replay?: boolean;
}
/** `kept`: a replay made from the minutes the browser kept (no video). */
export interface FlowRecording {
    id: string;
    durationMs?: number;
    bytes: number;
    counts?: FlowCounts;
    kept?: boolean;
}
export type NoteFieldValues = Record<string, string | boolean>;
export interface NoteField {
    id: string;
    label: string;
    kind: 'select' | 'checkbox';
    /** Choices for a select. Reloaded each time a popover opens; the last list shows meanwhile. */
    options?(): Promise<Array<{
        value: string;
        label: string;
    }>>;
    /** Whether to show the field; checked each time a popover opens. Default true. */
    visible?(): boolean | Promise<boolean>;
    /** Show the field only when adding a note, not when editing one. */
    newOnly?: boolean;
    /** The handler the field is for (Jira's assignee): hidden while that handler is switched off. */
    handler?: string;
    /** The value to show: from the note being edited, or for a new note when `a` is null. */
    initial(a: Annotation | null): string | boolean;
    /** Writes the value onto the note. Fields that only steer `afterSave` can leave this out. */
    apply?(a: Annotation, value: string | boolean): Annotation;
}
export interface EnrichContext {
    anchor: Element | null;
    /** The annotation colour in use, as #rrggbb, for outlines drawn outside the toolbar. */
    color: string;
    /**
     * The part of the page the note is about, measured now, in viewport pixels: the
     * selected words for a text note. Null when it is the anchor element itself.
     */
    region?(): Rect | null;
    /**
     * Every element the note is about, measured now, in viewport pixels, each with its 1-based place
     * in `target.elements`: more than one for a shift-click selection. Elements no longer on the page
     * are left out. Empty when there is only `region` or the anchor.
     */
    regions?(): Array<Rect & {
        n: number;
    }>;
    hideUi(): Promise<() => void>;
}
export interface ToolbarController {
    readonly annotations: readonly Annotation[];
    isAnnotating(): boolean;
    setAnnotating(on: boolean): void;
    /** Shows a short message on the toolbar. */
    notify(message: string, error?: boolean): void;
    /**
     * Sends draft notes through one handler: all drafts, or only `ids`. Sends through the
     * same handler run one after another, so a call made during a send waits its turn.
     */
    send(handler: string, ids?: string[]): Promise<void>;
    /**
     * Notes the team filed from this site (e.g. open Jira issues), shown as read-only pins
     * on the pages they were filed from. Replaces the previous list.
     */
    setTeamNotes(notes: TeamNote[]): void;
    /**
     * Opens a teammate's note by its key (e.g. SHOP-142), scrolled into view: now if it's on this
     * page, else when the next `setTeamNotes` brings it. Says so if that doesn't have it either.
     * `send`: then sends it to the site's coding agent, when the user has picked it.
     */
    openTeamNote(key: string, opts?: {
        send?: boolean;
    }): void;
    /** Scrolls to one of the user's notes and opens its card (the side panel's "Show on page"). */
    openNote(id: string): void;
    /** The flow recording started, or stopped (null). */
    setFlow(run: FlowRun | null): void;
    /** How many problems the page has had since the recording started. */
    setFlowCounts(counts: FlowCounts): void;
    /** A recording ended without the toolbar's Stop (e.g. a time limit): asks for its title and description. */
    flowStopped(rec: FlowRecording, message?: string, opts?: {
        waiting?: number;
    }): void;
    /** Adds notes made elsewhere, e.g. a recorded flow saved as a note. */
    addNotes(notes: Annotation[]): void;
    destroy(): void;
}
/** Bumped when the marker's meaning changes. */
export declare const MARKER_ATTRIBUTE = "data-agentic-ui-toolbar";
export declare const MARKER_VERSION = "0.1";
/**
 * Who works on a note sent to a two-way handler, from its label: "Send to Codex" is "Codex",
 * and Claude Code is just "Claude". "The agent" when it's unknown.
 */
export declare function agentWho(handlers: readonly Pick<Handler, 'name' | 'label' | 'twoWay'>[], a: Pick<Annotation, 'sentTo'>): string;
/** The note's address with only the kept URL parameters, e.g. ?tab=billing; the rest often carry tokens. */
export declare function withParams(url: string, search: string, keep: readonly string[]): string;
/** The target without file paths and lines: the component's name and hierarchy stay. */
export declare function withoutSource(t: Target): Target;
/** One destination's records in a "delete the note too?" prompt. */
export interface UnfilePart {
    where: string;
    records: string[];
    closes?: boolean;
    noun?: string;
}
/**
 * The words of the prompt for deleting a note with what it was filed as: "Also delete SHOP-1 in
 * Jira and close #12 in GitHub?". GitHub issues are closed, not deleted.
 */
export declare function unfileWords(parts: UnfilePart[]): {
    question: string;
    detail: string;
    both: string;
    keep: string;
};
/** "SHOP-142" for a Jira browse URL, "#1234" for an Azure DevOps work item or a GitHub or GitLab issue, "ENG-12" for Linear, "Slack" for a message; otherwise the last path segment or the host. */
export declare function linkLabel(url: string): string;
export declare class Toolbar implements ToolbarController {
    private readonly registry;
    private readonly handlers;
    private readonly store;
    private readonly storage;
    private readonly settingsKey;
    private settings;
    private readonly capture;
    private readonly options;
    private saving;
    /** A teammate's note to open once it's loaded (openTeamNote). */
    private wantedTeam;
    private wantedSend;
    /** A pick or release on its way to the tracker, by the team note's key. */
    private teamBusy;
    private teamBusyAct;
    /** The team note whose card asks the reporter why it isn't fixed, by key, and what they typed. */
    /** Not fixed, being written: the reason, whether a screenshot of the page goes with it, and while it's taken. */
    private teamReopen;
    private readonly fieldOptions;
    private readonly fieldState;
    private readonly fieldVisible;
    /** The team's rules and the model, from the host; null when the site has no ticket fields. */
    private improveSettings;
    /** The download being built, by id. */
    private downloading;
    /** Listens for the tester coming back after connecting a model (see `watchConnect`). */
    private connectWatch;
    /** Each pinned element's clipping ancestors, for `inView`. */
    private clippers;
    private readonly host;
    private readonly ui;
    private readonly root;
    /** Kept because a closed shadow root is unreachable from `host.shadowRoot`. */
    private readonly shadow;
    private cursorStyle;
    private mode;
    private hovered;
    private hoverToken;
    private selection;
    private down;
    private dragging;
    private altSelecting;
    private pending;
    /** Questions and permission requests already put in front of the user, so each pops up once. */
    private readonly shownAsks;
    private panel;
    /** The Claude panel's pairing form. */
    private pairing;
    private claudePoll;
    /** The next flow records a replay too: the site's default until the tester picks. */
    private flowReplay;
    private recordingShortcut;
    private readonly anchors;
    /** Each multi-element note's elements, found once and kept while they stay in the page. */
    private readonly targetEls;
    private readonly available;
    private readonly sending;
    /** The latest send per handler; the next one starts after it. */
    private readonly sendQueue;
    private toastTimer;
    private frame;
    /** Pins kept between redraws, by note ID, so the one under the cursor stays hovered and clickable. */
    private readonly pinEls;
    /** The pin under the cursor, whose element is outlined. */
    private focusPin;
    /** The note whose pin (or issue key) is under the cursor: it holds still until the cursor leaves or the page scrolls. */
    private heldPin;
    /** A pin in the group of pins that's open (stacked out of its circle), or null. */
    private openGroup;
    /** The circles standing for groups of pins on one spot, by their first pin. */
    private readonly clusterEls;
    /** Text the user selected outside annotate mode, offered for a comment by the Comment button. */
    private askRange;
    /** Where each text note's words are on the page, by note ID ('' for the note being written). */
    private readonly textRanges;
    private team;
    /** The recording in progress, or null. */
    private flowRun;
    private flowCounts;
    /** Counters that just went up, to pulse once. */
    private flowBumped;
    private bumpTimer;
    /** The problems list: which kind it shows ('all' for every kind), and the problems once loaded. */
    private problems;
    private flowBusy;
    private flowTimer;
    private flowClock;
    /** The form for a recorded flow, until it's sent or discarded. */
    private flowForm;
    /** Problems ticked in the list, by seq, to make into notes. */
    private readonly picked;
    private readonly cleanups;
    /** Origins whose notes in the store show here too (see InitOptions.linkedOrigins). */
    private readonly linked;
    /** Import is reading a file. */
    private importing;
    constructor(options: InitOptions);
    get annotations(): readonly Annotation[];
    private get maxShots();
    /** Settings the team fixed in its config, whatever was saved. */
    private withLocked;
    private canNote;
    isAnnotating(): boolean;
    setAnnotating(on: boolean): void;
    destroy(): void;
    notify(message: string, error?: boolean): void;
    setFlow(run: FlowRun | null): void;
    addNotes(notes: Annotation[]): void;
    /** The page's problems the counters and list are about: since the recording started, or all. */
    private problemsNow;
    private problemsChanged;
    setFlowCounts(counts: FlowCounts): void;
    private bumpCounts;
    private openProblems;
    private loadProblems;
    private renderProblems;
    /** The page's problems with a tick each: the ticked ones become notes. */
    private renderPageProblems;
    /** Problems already made into notes, by their key. */
    private notedProblems;
    /** One note per ticked problem, oldest first. A note made while recording is the flow's next step. */
    private noteProblems;
    flowStopped(rec: FlowRecording, message?: string, opts?: {
        waiting?: number;
    }): void;
    private flowSends;
    private focusFlowTitle;
    /** Sends to one destination; by default the first that's set up and not sent to yet. */
    private sendFlow;
    private discardFlow;
    /** Discard all: every recording of the site that wasn't sent, not just the one shown. */
    private discardAllFlows;
    private closeFlowForm;
    private renderFlowForm;
    private toggleFlow;
    private replayWanted;
    /** What Flow records: a video, or a video and the page's DOM. */
    private renderFlowMode;
    /** Updates the recording time in place: redrawing the bar every second would steal hover and focus. */
    private tickFlow;
    openNote(id: string): void;
    /**
     * Opens a note's page: the same path here, for a note from a linked or imported site. The note
     * opens once that page has loaded (wantedNote), or right away when only the hash route changed.
     */
    private goToNote;
    /** The note goToNote asked for, once its page is showing. */
    private openWantedNote;
    /** For a note whose element isn't on the page: where the tester had scrolled to when they wrote it. */
    private scrollToWhere;
    openTeamNote(key: string, opts?: {
        send?: boolean;
    }): void;
    /** Opens the note asked for by openTeamNote, if it's here; after a load (`final`), gives up with a message. */
    private showWantedTeam;
    /** The site's coding agent, when it's switched on. */
    private siteAgent;
    setTeamNotes(notes: TeamNote[]): void;
    /** Teammates' notes for this page that aren't already the user's own. */
    private teamHere;
    send(handler: string, ids?: string[]): Promise<void>;
    /** Hides the toolbar, pins and highlights for a screenshot. Resolves once the page has repainted. */
    private hideUi;
    private listen;
    private inHost;
    private nodeInHost;
    /** The element under the event, looking into the app's open shadow roots. */
    private eventElement;
    private onKeyDown;
    /** While annotating, the app must not react to clicks. Alt-drag text selection still works. */
    private onBlock;
    private onPointerDown;
    private onPointerMove;
    private onPointerUp;
    private dragRect;
    private hover;
    private positionHover;
    private annotateElements;
    private annotateArea;
    private annotateSelection;
    private annotateRange;
    /** Shows the Comment button over the selected text, or hides it when there's nothing to offer. */
    private offerSelection;
    private hideAsk;
    /** Centered above the selection, or below it near the top of the window. */
    private positionAsk;
    /**
     * Where a text note's words are now: the cached range while it still holds the same
     * text, else found again inside the note's element. Null for other notes, or when the
     * words are gone from the page.
     */
    private textRangeOf;
    /** A soft highlight on every text note's words, stronger on the note that's open. */
    private renderMarks;
    private openPopover;
    /** Works out which extra fields to show and loads select choices, redrawing the popover when ready. */
    private prepareFields;
    private fieldValue;
    /** Extra fields shown for a new note (`existing` undefined) or the note being edited. */
    private shownFields;
    private fieldControls;
    /** The note with every visible extra field's value applied. */
    private withFields;
    /**
     * Whether a click away may close the card: not while it's working, and not when closing would
     * lose something typed (a new note, an edited comment or fields, a follow-up, a reason).
     */
    private closesOnClickAway;
    private closePopover;
    /** A new note before its screenshot and details: the comment, page and target, and its step when a flow is recording. */
    private baseNote;
    /** Adds the host's extras (screenshot, build, details) to a new note. On failure the note goes without them. */
    private enrichNew;
    /** The ticket fields the tester has in the popover, with the team's severity mapping; none when empty. */
    private withReport;
    /** Required sections the note is missing, by label. */
    private missing;
    /** Every new note gets a draft before it's added (the team's "Improve on every note"). */
    private autoImprove;
    /** New notes can be sent to Claude as they're added: the toolbar has the agent and the pairing is usable. */
    private sendsNewNotes;
    private save;
    /** Loads the team's rules and the model each time a popover opens, redrawing when they change. */
    private prepareImprove;
    /** While the "Connect AI" card is open, coming back to the page checks for the new model. */
    private watchConnect;
    private stopConnectWatch;
    /**
     * Where Improve can rewrite a sent note: each destination that filed it and can update the
     * record, when the note is the only one there (a batch issue holds other notes too).
     */
    private refilers;
    /** Use this on a sent note: keeps the draft on the note and rewrites its issues to match. */
    private refileNote;
    /** Drafts the ticket fields with the model; the popover shows the draft to confirm. */
    private improve;
    /** Use this: keep the draft and save. Edit: open it in the form. Keep mine: drop it. */
    private decide;
    /** The sent note Improve is working on, or undefined for a note that isn't sent yet. */
    private sentImprove;
    private improveCard;
    /** The ticket fields as a form: no model needed. */
    private reportForm;
    /** Enables the save button once the required sections are filled, without redrawing the form. */
    private refreshSubmit;
    /** A sent note's ticket fields, read-only. */
    private reportView;
    private renderPopover;
    /** The note card's main actions (Save, Send to…), on the right; none when there's nothing to do. */
    private noteActions;
    /** For each destination that can delete what it filed, the notes whose records would go with these. */
    private unfilePlan;
    /** Deletes a note. A note filed somewhere that can delete it too (a Jira issue) asks first, in its popover. */
    private deleteNote;
    /** "Also delete SHOP-142 in Jira?" with Delete both, Keep issue and Cancel. */
    private confirmDeleteBox;
    /** Deletes the note's records, then the note. If a record can't be deleted, the note stays so nothing is lost. */
    private deleteWithRecords;
    /** Every follow-up and reply, oldest first, scrolled to the newest. */
    private threadBox;
    /** "Add a follow-up" on a note sent to a destination that takes them (Claude Code). As many as wanted. */
    private followUpBox;
    private sendFollowUp;
    /** The agent's question, or its request to use a tool, with the controls to answer. */
    /** Says where a note is when its element isn't on this page, with a link there if it's another page. */
    private elsewhere;
    private askBox;
    private answerAsk;
    /**
     * A teammate's note: what they wrote, where the issue stands, and a link to it. Pick or Release
     * when the host can; on trackers with the flow (a `stage`), the flow's buttons (teamFlowBox).
     */
    private renderTeamCard;
    /**
     * The ⋯ menu in a note card's header: Change status for a note filed as a ticket the team
     * works on (Jira, Azure DevOps), and Update / Remove screenshot for the user's own notes. A
     * sent note's screenshot changes on its record too, where the destination can do that.
     * Null when there's nothing in it.
     */
    private noteMenu;
    /**
     * The tester/developer flow's moves for a ticket, as menu items: the assignee marks it deployed
     * (or releases it, on its team card); the reporter says whether it's fixed. None when it's done.
     */
    private flowItems;
    /** A flow move from the ⋯ menu: it stays open, working, until the tracker answers. Not fixed asks why on the card. */
    private menuTeamAction;
    /**
     * The check beside ⋯: one click to move the ticket on. Empty while it's being fixed, half filled
     * once it's deployed (in review), filled when done. The assignee's click marks it deployed; the
     * reporter's resolves it. Someone who is both marks it deployed first, then resolved.
     */
    private quickCheck;
    /** Under the screenshot items: where else the change goes, or that it stays in this browser. */
    private reshootNote;
    /** Focuses the open menu's working item, else its first. */
    private focusMenu;
    /** Change status: shows the ticket's statuses, asked of the tracker now. */
    private openStatusMenu;
    private setTicketStatus;
    /** Destinations that can swap the screenshot on what a note was filed as, when the note is alone there. */
    private reshooters;
    /**
     * New screenshot takes one of the note's element as the page is now and adds it (5 at most);
     * Remove drops them all. A sent note's records get the change too, where the destination can make it.
     */
    private reshoot;
    private teamButton;
    /**
     * The tester/developer flow for a ticket, on its team card or on the user's own note filed as it
     * (a tester's note, or a developer's picked copy): the assignee marks it deployed, and the
     * reporter says whether it's fixed, with a reason when it isn't. Null when there's nothing to do.
     */
    private teamFlowBox;
    /** The ticket the user's own note was filed as, or picked from, when the tracker lists it. */
    private teamFor;
    /** "staging", or "the site", for the Mark deployed tip. */
    private envName;
    /** The reporter says it isn't fixed: the card asks why before sending it back. */
    private askWhyNotFixed;
    /**
     * Sends a teammate's issue the user picked to a coding agent. It's copied in as the user's own
     * note (same ID, so its team pin gives way to a numbered one), linked to the issue so it isn't
     * filed again, and marked picked so deleting the copy never deletes the teammate's issue.
     */
    private sendTeamNote;
    /** Not fixed: takes the screenshot of the page now when it's ticked, then sends the reason and it. */
    private sendBack;
    private runTeamAction;
    private positionPopover;
    private anchorFor;
    /**
     * Whether an element's box is on screen, inside the viewport and every box that clips it
     * (an overflow: auto panel, a modal). Its clipping boxes are found once and kept.
     */
    private inView;
    /** Imported notes' sites count as linked: their notes show on the same paths here. True when one was added. */
    private linkImported;
    /** Whether one of the user's notes was made on this page, here or on a linked site. */
    private here;
    /** A note made on a linked site (staging's, shown on localhost). */
    private fromLinked;
    /** A teammate's note (already filtered to this page in teamHere), or one of the user's made on this page. */
    private belongsHere;
    /** All the elements of a note on several elements; empty for any other note. */
    private elementsFor;
    /** The elements the open popover is about, when there are several. */
    private pendingElements;
    /**
     * Places a pin per note. Runs often (scroll, page changes, every 500 ms), so pins are
     * updated in place, never recreated: a click needs the same element under the press
     * and the release, and :hover is lost when the element is replaced. The pin under the
     * cursor also holds still, so a page whose element changes size on hover can't make it
     * jump away (the pin covers the element, which loses :hover, shrinks, moves the pin…).
     */
    private renderPins;
    /** Outlines what the hovered pin is about: its words for a text note, else its element. */
    private positionFocus;
    private renderSelection;
    /** Re-positions everything that follows page elements, at most once per frame. */
    private schedule;
    private enabledHandlers;
    private connectHandlers;
    private applyUpdate;
    private refreshAvailability;
    private applyResult;
    /** Queues a send behind any send in progress through the same handler, so none is dropped. */
    private sendWith;
    private sendNow;
    private toast;
    private render;
    /**
     * The agent's question or permission request shows on its note's pin, but the user may be on
     * another page, scrolled away, or looking at a state where the element is hidden. Then an alert
     * slides in at the right side, top or bottom (toward the pin when it's on this page), without taking the
     * keyboard or covering the page; it goes once the pin is in view, the note is opened, or it's dismissed.
     */
    private renderAskAlert;
    /** Where the note's pin is from the user's view. */
    private pinPlace;
    /** The note's page path when it's another page of this site. */
    private notePath;
    /** From the alert: opens the note in the alert's place at the right side, with the answer box ready, and scrolls its pin into view. */
    private showAskNote;
    private renderBar;
    /** Flow: starts a recording; while recording, shows the time, stops it, and counts the page's problems. */
    private flowControls;
    /** The error, warning and failed-request counters; `onlySome`: only the kinds there are any of. */
    private problemCounters;
    private flowButton;
    /** The Notes button: the host's own view of the notes when it has one, else the toolbar's list. */
    private notesClicked;
    private togglePanel;
    private renderPanel;
    /** The Claude panel: sessions checked every few seconds while it's open. */
    private openClaude;
    private closeClaude;
    private renderClaude;
    /** How to get a code from a Claude Code session, and the box to enter it. */
    private pairForm;
    private panelHead;
    private renderList;
    /** A tester's download: the PDF, the JSON, or the JSON's ZIP with screenshots. */
    private importButton;
    private runImport;
    private runDownload;
    private renderSettings;
}
/** 83000 → "1:23". */
export declare function formatClock(ms: number): string;
/** 3_400_000 → "3.2 MB". */
export declare function formatBytes(n: number): string;
/** A note's comment for a problem: what, where, when and how often. */
export declare function problemComment(p: PageProblem): string;
