import assert from 'node:assert/strict'

async function json(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(25000) })
  if (!response.ok) throw new Error('Source returned HTTP ' + response.status)
  return response.json()
}

export async function verifyExternal(record) {
  const source = record.evidence
  const doi = source.notice_doi
  assert.match(doi, /^10\.1371\/journal\.pone\.[0-9]{7}$/)
  const crossrefUrl = 'https://api.crossref.org/works/' + doi
  const plosUrl = 'https://api.plos.org/search?q=id%3A%22' + encodeURIComponent(doi) + '%22&fl=id,article_type,title_display,body&wt=json'
  assert.equal(source.crossref, crossrefUrl)
  assert.equal(source.publisher_api, plosUrl)
  const [{ message }, { response }] = await Promise.all([json(crossrefUrl), json(plosUrl)])
  assert.equal(message.DOI.toLowerCase(), doi)
  const rows = message['update-to'].filter(row => row.source === 'publisher')
  assert.equal(rows.length, 1)
  assert.equal(rows[0].DOI.toLowerCase(), source.original_doi)
  assert.equal(rows[0].type, source.kind)
  assert.equal(rows[0].updated['date-time'].slice(0, 10), source.date)
  assert.equal(response.docs.length, 1)
  const notice = response.docs[0]
  assert.equal(notice.id.toLowerCase(), doi)
  assert.equal(notice.article_type.toLowerCase().replaceAll(' ', '-'), source.kind)
  assert.equal(notice.title_display.trim().split(/\s+/u).join(' '), source.title)
  assert.equal(notice.body.trim().split(/\s+/u).join(' '), source.body)
}
