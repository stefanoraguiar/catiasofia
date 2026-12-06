import assert from "node:assert/strict"
import test from "node:test"
import { planChanges, retargetEventUrl, treeEntries } from "./git-tree"

test("retarget keeps brand images and moves event uploads", () => {
  assert.equal(retargetEventUrl("/brand/hero.svg", "velho", "novo"), "/brand/hero.svg")
  assert.equal(retargetEventUrl("/events/velho/a.jpg", "velho", "novo"), "/events/novo/a.jpg")
})

test("save replaces one image and deletes only the old file", () => {
  const changes = planChanges({
    jsonPath: "content/events/retiro.json",
    jsonBytes: Buffer.from("{}"),
    previousJsonPath: "content/events/retiro.json",
    uploads: [{ path: "public/events/retiro/nova.jpg", bytes: Buffer.from("nova") }],
    existingPaths: ["public/events/retiro/antiga.jpg", "public/events/retiro/fica.jpg"],
    keepPaths: ["public/events/retiro/fica.jpg", "public/events/retiro/nova.jpg"],
  })
  const removed = changes.filter((change) => change.bytes === null).map((change) => change.path)
  const written = changes.filter((change) => change.bytes !== null).map((change) => change.path)
  assert.deepEqual(removed, ["public/events/retiro/antiga.jpg"])
  assert.ok(written.includes("public/events/retiro/nova.jpg"))
  assert.ok(written.includes("content/events/retiro.json"))
  assert.equal(written.includes("public/events/retiro/fica.jpg"), false)
})

test("delete commit removes the json and every image in the folder", () => {
  const changes = planChanges({
    jsonPath: "content/events/retiro.json",
    jsonBytes: Buffer.alloc(0),
    previousJsonPath: null,
    uploads: [],
    existingPaths: ["public/events/retiro/a.jpg", "public/events/retiro/b.jpg"],
    keepPaths: [],
  }).map((change) => (change.path.endsWith(".json") ? { ...change, bytes: null } : change))
  const entries = treeEntries(changes, () => "should-not-be-used")
  assert.deepEqual(
    entries.map((entry) => [entry.path, entry.sha]),
    [
      ["content/events/retiro.json", null],
      ["public/events/retiro/a.jpg", null],
      ["public/events/retiro/b.jpg", null],
    ],
  )
})

test("renaming drops the previous json and the old image folder", () => {
  const changes = planChanges({
    jsonPath: "content/events/novo.json",
    jsonBytes: Buffer.from("{}"),
    previousJsonPath: "content/events/velho.json",
    uploads: [{ path: "public/events/novo/a.jpg", bytes: Buffer.from("a") }],
    existingPaths: ["public/events/velho/a.jpg", "public/events/velho/b.jpg"],
    keepPaths: ["public/events/novo/a.jpg"],
  })
  const removed = changes.filter((change) => change.bytes === null).map((change) => change.path).sort()
  assert.deepEqual(removed, [
    "content/events/velho.json",
    "public/events/velho/a.jpg",
    "public/events/velho/b.jpg",
  ])
})
