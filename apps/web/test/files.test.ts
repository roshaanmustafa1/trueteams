import assert from "node:assert/strict"
import { test } from "node:test"
import { base64Of, FILE_LIMIT, fileFits, fileSize } from "@/lib/files"

const sized = (size: number) => ({ size }) as File

test("sizes are shown in KB, then MB", () => {
  assert.equal(fileSize(1), "1 KB")
  assert.equal(fileSize(1536), "2 KB")
  assert.equal(fileSize(FILE_LIMIT), "2.0 MB")
})

test("empty and oversized files are refused", () => {
  assert.equal(fileFits(sized(0)), false)
  assert.equal(fileFits(sized(1)), true)
  assert.equal(fileFits(sized(FILE_LIMIT)), true)
  assert.equal(fileFits(sized(FILE_LIMIT + 1)), false)
})

test("the data address prefix is dropped", () => {
  assert.equal(base64Of("data:text/plain;base64,aGk="), "aGk=")
})
