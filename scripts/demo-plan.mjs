import assert from 'node:assert/strict'
export const name = 'CorrectionDesk'
export const sourceFile = 'correction_desk.py'
export async function runDemo({ write, read, remember }) {
  const examples = [
    ['affiliation-correction', '10.1371/journal.pone.0316746', 'METADATA_ONLY'],
    ['study-correction', '10.1371/journal.pone.0241069', 'RECHECK_EVIDENCE'],
    ['publisher-retraction', '10.1371/journal.pone.0357524', 'RETRACTED'],
  ]
  for (const [label, doi, expected] of examples) {
    await write(label, 'review_notice', [doi])
    const review = await read('get_latest', doi)
    assert.equal(review?.route, expected)
    assert.equal(review.evidence.notice_doi, doi)
    remember('reviews', review, label)
  }
}
