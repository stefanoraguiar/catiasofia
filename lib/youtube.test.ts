import assert from "node:assert/strict"
import test from "node:test"
import { youtubeIdFromUrl, youtubeWatchUrl } from "./youtube"

test("youtube links normalise to an id", () => {
  const id = "dQw4w9WgXcQ"
  assert.equal(youtubeIdFromUrl(""), "")
  assert.equal(youtubeIdFromUrl(`https://www.youtube.com/watch?v=${id}&t=12`), id)
  assert.equal(youtubeIdFromUrl(`https://m.youtube.com/watch?v=${id}`), id)
  assert.equal(youtubeIdFromUrl(`https://youtu.be/${id}?si=abc`), id)
  assert.equal(youtubeIdFromUrl(`https://www.youtube.com/shorts/${id}`), id)
  assert.equal(youtubeIdFromUrl(`https://www.youtube.com/embed/${id}`), id)
  assert.equal(youtubeIdFromUrl(`https://www.youtube.com/live/${id}`), id)
  assert.equal(youtubeIdFromUrl("https://vimeo.com/123"), null)
  assert.equal(youtubeIdFromUrl("https://www.youtube.com/watch?v=short"), null)
  assert.equal(youtubeWatchUrl(id), `https://www.youtube.com/watch?v=${id}`)
})
