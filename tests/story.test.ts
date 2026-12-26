import { describe, expect, it } from "vitest";
import { projects } from "../content";
import { getStoryById, getStoryForProject, storyWorlds } from "../content/stories";
import { harborCafesStory } from "../content/stories/harbor-cafes";
import {
  autoAdvanceDelayMs,
  getStoryBackdrop,
  getStoryCharacter,
  isFirstLine,
  isLastLine,
  nextLineIndex,
  previousLineIndex,
  resolveCharacterMood,
  resolveSpeaker,
  scenePosition,
  speakingCharacterId,
  storyLineTotal,
} from "../lib/story/player";
import { STORY_BACKDROP_IDS } from "../lib/story/types";
import type { StoryBeat, StoryLine, StoryWorld } from "../lib/story/types";

const world = harborCafesStory;
const project = projects.find((item) => item.id === world.projectId);

function beat(id: string): StoryBeat {
  const found = world.beats[id];
  if (!found) throw new Error(`Missing beat ${id}`);
  return found;
}

describe("story registry", () => {
  it("registers the Neighborhood Cafés pilot for project p2", () => {
    expect(storyWorlds).toContain(world);
    expect(world.projectId).toBe("p2");
    expect(project?.slug).toBe("neighborhood-cafes-field-guide");
    expect(getStoryForProject("p2")).toBe(world);
    expect(getStoryById("harbor-cafes")).toBe(world);
  });

  it("returns null for unknown project or story ids", () => {
    expect(getStoryForProject("not-a-project")).toBeNull();
    expect(getStoryById("nope")).toBeNull();
  });

  it("registers a unique story world for all 9 projects", () => {
    expect(storyWorlds).toHaveLength(9);
    for (const p of projects) {
      expect(getStoryForProject(p.id), `story for ${p.id}`).not.toBeNull();
    }
  });

  it("registers at most one story world per project", () => {
    const projectIds = storyWorlds.map((item) => item.projectId);
    expect(new Set(projectIds).size).toBe(projectIds.length);
    const ids = storyWorlds.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("Harbor Cafés pilot content", () => {
  it("covers the intro, every project task, and an outro in order", () => {
    expect(world.order).toEqual(["intro", ...(project?.tasks.map((task) => task.id) ?? []), "outro"]);
    expect(Object.keys(world.beats).sort()).toEqual([...world.order].sort());
    for (const id of world.order) {
      expect(world.beats[id]?.id, id).toBe(id);
    }
  });

  it("keeps each scene cast small, valid, and declared by the world", () => {
    const castIds = new Set(world.cast.map((character) => character.id));
    const backdropIds = new Set(world.backdrops.map((backdrop) => backdrop.id));
    for (const id of world.order) {
      const scene = beat(id);
      expect(scene.cast.length, id).toBeGreaterThanOrEqual(1);
      expect(scene.cast.length, id).toBeLessThanOrEqual(2);
      for (const characterId of scene.cast) {
        expect(castIds.has(characterId), `${id}/${characterId}`).toBe(true);
      }
      expect(new Set(scene.cast).size, id).toBe(scene.cast.length);
      expect(backdropIds.has(scene.backdrop), `${id}/${scene.backdrop}`).toBe(true);
      expect(scene.title.trim(), id).not.toBe("");
    }
  });

  it("only uses speakers who exist and are on stage for that scene", () => {
    for (const id of world.order) {
      const scene = beat(id);
      const onStage = new Set(scene.cast);
      const allLines = [...scene.lines, ...(scene.after ?? [])];
      for (const line of allLines) {
        if (line.speaker === "you" || line.speaker === "narrator") continue;
        expect(onStage.has(line.speaker), `${id}/${line.speaker}`).toBe(true);
      }
    }
  });

  it("uses distinct original cast members and backdrops", () => {
    expect(world.cast.map((character) => character.name)).toEqual([
      "Maren Ortiz",
      "Ivy Laurent",
      "Dev Kapoor",
      "Theo Park",
    ]);
    expect(new Set(world.cast.map((character) => character.id)).size).toBe(world.cast.length);
    expect(world.backdrops).toHaveLength(4);
    expect(new Set(world.backdrops.map((backdrop) => backdrop.id)).size).toBe(4);
    for (const backdrop of world.backdrops) {
      expect(STORY_BACKDROP_IDS).toContain(backdrop.id);
      expect(backdrop.alt.trim().length).toBeGreaterThan(20);
    }
  });

  it("keeps every dialogue line short enough for the inline stage", () => {
    for (const id of world.order) {
      const scene = beat(id);
      expect(scene.lines.length, id).toBeGreaterThanOrEqual(1);
      expect(scene.lines.length, id).toBeLessThanOrEqual(6);
      expect(scene.after?.length ?? 0, id).toBeLessThanOrEqual(3);
      for (const line of [...scene.lines, ...(scene.after ?? [])]) {
        expect(line.text.trim().length, `${id}/${line.speaker}`).toBeGreaterThan(0);
        expect(line.text.length, `${id}/${line.speaker}`).toBeLessThanOrEqual(180);
      }
    }
  });

  it("gives the intro and every task scene a data cue naming real cafés columns", () => {
    const columns = new Set([
      "cafe_id",
      "name",
      "neighborhood",
      "rating",
      "price_tier",
      "seats",
      "has_wifi",
      "opened_year",
      "signature_drink",
    ]);
    expect(beat("outro").cue).toBeUndefined();
    for (const id of ["intro", ...(project?.tasks.map((task) => task.id) ?? [])]) {
      const cue = beat(id).cue;
      expect(cue, id).toBeDefined();
      expect(cue?.table, id).toBe("cafes");
      expect(cue?.columns.length, id).toBeGreaterThan(0);
      for (const column of cue?.columns ?? []) {
        expect(columns.has(column), `${id}/${column}`).toBe(true);
      }
    }
  });

  it("models the questions on the actual p2 task requirements", () => {
    // t1: Wi-Fi and rating >= 4.2; seven cafés qualify.
    expect(beat("t1").cue?.columns).toEqual(["name", "neighborhood", "rating", "has_wifi"]);
    expect(beat("t1").after?.map((line) => line.text).join(" ")).toMatch(/Seven spots/);

    // t2: Harbor District or Riverside, 2016–2021; three qualify.
    expect(beat("t2").cast).toEqual(["dev", "maren"]);
    expect(beat("t2").backdrop).toBe("cafe-waterfront");
    expect(beat("t2").after?.map((line) => line.text).join(" ")).toMatch(/Three cafés/);

    // t3: Old Town or Midtown, rating >= 4.0, price labels; four qualify.
    expect(beat("t3").cue?.columns).toContain("price_tier");
    expect(beat("t3").after?.map((line) => line.text).join(" ")).toMatch(/Four cafés/);

    // t4: latte/mocha crawl at 4.3+; Theo Park is on stage.
    expect(beat("t4").cast).toContain("theo");
    expect(beat("t4").cue?.columns).toContain("signature_drink");
    expect(beat("t4").after?.map((line) => line.text).join(" ")).toMatch(/Nook & Cranny/);

    // t5: seats >= 28, Wi-Fi, $ or $$, top five by seats.
    expect(beat("t5").cue?.columns).toEqual(
      expect.arrayContaining(["seats", "price_tier", "rating", "has_wifi"]),
    );
    expect(beat("t5").after?.map((line) => line.text).join(" ")).toMatch(/Cedar & Steam/);

    // Every task beat declares machine-checked factual expectations for its after beat.
    expect(beat("t1").expect).toEqual({ rowCount: 7 });
    expect(beat("t2").expect).toMatchObject({ rowCount: 3 });
    expect(beat("t3").expect).toEqual({ rowCount: 4 });
    expect(beat("t4").expect).toMatchObject({ rowCount: 4, includes: ["Nook & Cranny"] });
    expect(beat("t5").expect?.rowCount).toBe(5);

    // Every task beat teaches stakeholder judgment and includes a Postgres dialect note.
    for (const id of ["t1", "t2", "t3", "t4", "t5"]) {
      const taskBeat = beat(id);
      expect(taskBeat.clarify?.options.length, `${id} clarify options`).toBeGreaterThanOrEqual(2);
      expect(taskBeat.clarify?.options.some((opt) => opt.correct), `${id} correct clarify`).toBe(true);
      expect(taskBeat.postgresTip?.trim().length, `${id} postgresTip`).toBeGreaterThan(10);
    }
  });

  it("switches on-stage characters to their reaction mood once a task is solved", () => {
    const scene = beat("t1");
    const firstLine = scene.lines[0];
    expect(resolveCharacterMood(scene, "maren", firstLine, false)).toBe("curious");
    expect(resolveCharacterMood(scene, "ivy", firstLine, false)).toBe("neutral");
    expect(resolveCharacterMood(scene, "maren", firstLine, true)).toBe("happy");
    expect(resolveCharacterMood(scene, "ivy", firstLine, true)).toBe("happy");
  });

  it("opens with the Harbor Ledger brief and closes with the printed guide", () => {
    expect(beat("intro").cast).toEqual(["maren", "ivy"]);
    expect(beat("intro").lines.some((line) => line.speaker === "you")).toBe(true);
    expect(beat("outro").title).toMatch(/print/i);
    expect(beat("outro").lines.some((line) => line.speaker === "you")).toBe(true);
  });
});

describe("story player helpers", () => {
  it("resolves character, learner, narrator, and unknown speakers", () => {
    const marenLine: StoryLine = { speaker: "maren", text: "Hello." };
    const maren = resolveSpeaker(marenLine, world);
    expect(maren).toMatchObject({
      id: "maren",
      name: "Maren Ortiz",
      role: "Editor, Harbor Ledger",
      kind: "character",
      color: "#a84325",
      soft: "#fdeae2",
      ink: "#4b1d0e",
    });

    const you = resolveSpeaker({ speaker: "you", text: "Hi." }, world);
    expect(you).toMatchObject({
      id: "you",
      name: "You",
      role: world.roleLabel,
      kind: "you",
    });

    const narrator = resolveSpeaker({ speaker: "narrator", text: "Once." }, world);
    expect(narrator).toMatchObject({ id: "narrator", name: "Narrator", role: null, kind: "narrator" });

    const unknown = resolveSpeaker({ speaker: "ghost", text: "Boo." }, world);
    expect(unknown.kind).toBe("narrator");
    expect(unknown.name).toBe("ghost");
  });

  it("looks up cast and backdrops without throwing on unknown ids", () => {
    expect(getStoryCharacter(world, "ivy")?.name).toBe("Ivy Laurent");
    expect(getStoryCharacter(world, "nobody")).toBeNull();
    expect(getStoryBackdrop(world, "cafe-terrace")?.alt).toMatch(/terrace/i);
    expect(getStoryBackdrop(world, "nowhere")).toBeNull();
  });

  it("only highlights an on-stage character when their own line is active", () => {
    const scene = beat("t2");
    expect(speakingCharacterId(scene, { speaker: "dev", text: "Hi" })).toBe("dev");
    expect(speakingCharacterId(scene, { speaker: "you", text: "Me" })).toBeNull();
    expect(speakingCharacterId(scene, { speaker: "narrator", text: "Then" })).toBeNull();
    // Ivy is in the world cast but not on stage in t2.
    expect(speakingCharacterId(scene, { speaker: "ivy", text: "Off-stage" })).toBeNull();
    // A different scene's cast member speaking in this scene stays unhighlighted.
    expect(speakingCharacterId(scene, { speaker: "theo", text: "Not here" })).toBeNull();
  });

  it("steps through lines and clamps at both ends", () => {
    expect(storyLineTotal(beat("intro"))).toBe(5);
    expect(isFirstLine(0)).toBe(true);
    expect(isFirstLine(1)).toBe(false);
    expect(isLastLine(4, 5)).toBe(true);
    expect(isLastLine(3, 5)).toBe(false);
    expect(isLastLine(0, 0)).toBe(true);
    expect(nextLineIndex(0, 5)).toBe(1);
    expect(nextLineIndex(4, 5)).toBe(4);
    expect(nextLineIndex(9, 5)).toBe(4);
    expect(nextLineIndex(0, 0)).toBe(0);
    expect(previousLineIndex(0)).toBe(0);
    expect(previousLineIndex(3)).toBe(2);
  });

  it("computes 1-based scene positions from the world order", () => {
    expect(scenePosition(world, "intro")).toBe(1);
    expect(scenePosition(world, "t1")).toBe(2);
    expect(scenePosition(world, "t5")).toBe(6);
    expect(scenePosition(world, "outro")).toBe(7);
    expect(scenePosition(world, "missing")).toBe(0);
    expect(world.order).toHaveLength(7);
  });

  it("scales auto-play delay with line length inside 2.8–7s bounds", () => {
    expect(autoAdvanceDelayMs("")).toBe(2800);
    expect(autoAdvanceDelayMs("Short line.")).toBe(2800);
    expect(autoAdvanceDelayMs("x".repeat(100))).toBe(2200 + 100 * 28);
    expect(autoAdvanceDelayMs("x".repeat(400))).toBe(7000);
  });

  it("keeps every pilot line within the auto-play reading window", () => {
    for (const id of world.order) {
      for (const line of beat(id).lines) {
        const delay = autoAdvanceDelayMs(line.text);
        expect(delay, id).toBeGreaterThanOrEqual(2800);
        expect(delay, id).toBeLessThanOrEqual(7000);
      }
    }
  });
});

describe("story world contract", () => {
  it("supports worlds without optional cues, after beats, or an outro", () => {
    const minimal: StoryWorld = {
      id: "minimal",
      projectId: "p-min",
      title: "Minimal",
      roleLabel: "Tester",
      premise: "A tiny world used to pin the optional shape.",
      cast: world.cast,
      backdrops: world.backdrops,
      order: ["intro", "t1"],
      beats: {
        intro: {
          id: "intro",
          title: "Start",
          backdrop: "cafe-street",
          cast: ["maren"],
          lines: [{ speaker: "you", text: "Hello." }],
        },
        t1: {
          id: "t1",
          title: "Work",
          backdrop: "cafe-counter",
          cast: ["ivy"],
          lines: [{ speaker: "ivy", text: "Do the thing." }],
        },
      },
    };
    expect(minimal.beats.t1.cue).toBeUndefined();
    expect(minimal.beats.t1.after).toBeUndefined();
    expect(minimal.order).toEqual(["intro", "t1"]);
    expect(scenePosition(minimal, "t1")).toBe(2);
  });
});
