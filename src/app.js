import '@fontsource-variable/inter'
import '@fontsource-variable/space-grotesk'
import './style.css'
import proof from '../verification/studionet.json'
import { canonical, digest, verifyDigest } from './integrity.js'
import { createSession, el, escapeHTML as e, external, isId, saveJSON, short } from './ui.js'

const validDoi = value => /^10\.1371\/journal\.pone\.[0-9]{7}$/.test(value)
const doiValue = value => value.trim().toLowerCase().replace(/^https:\/\/doi\.org\//, '')
const routes = {
  METADATA_ONLY: ['Metadata only', 'Update the bibliographic record. The recorded notice changes metadata.', 'neutral'],
  RECHECK_EVIDENCE: ['Recheck evidence', 'Reopen the relevant extraction or synthesis. The notice changes research material.', 'caution'],
  EDITORIAL_REVIEW: ['Editorial review', 'Read the notice and route it to the person responsible for the evidence review.', 'caution'],
  RETRACTED: ['Retracted', 'Flag the original DOI in the review and read the publisher’s retraction notice.', 'danger'],
}
const routeFor = value => Object.hasOwn(routes, value) ? routes[value] : routes.EDITORIAL_REVIEW
const session = createSession(proof, async ({id}) => {
  show(await session.read('get_latest', id))
  try { await loadRecent() } catch {}
}, validDoi)
const seeds = session.bundled ? proof.reviews : []
const cache = new Map(seeds.map(report => [report.id, report]))
let selected

function renderList(list) {
  const container = el('notice-list')
  container.replaceChildren()
  for (const report of list) {
    const button = document.createElement('button')
    const label = document.createElement('strong')
    const line = document.createElement('span')
    const evidence = report.evidence
    button.type = 'button'
    button.className = 'row'
    button.dataset.report = report.id
    button.setAttribute('aria-pressed', String(report.id === selected?.id))
    label.textContent = evidence?.title ?? report.title
    line.textContent = routeFor(report.route)[0] + ' · ' + (evidence?.notice_doi ?? report.doi)
    button.append(label, line)
    container.append(button)
  }
  if (!container.firstChild) container.textContent = 'No reviews have been recorded.'
}

function show(record) {
  if (!record || record.schema !== 'correctiondesk/report/1') throw new Error('No finalized report was found for this notice.')
  selected = record
  cache.set(record.id, record)
  const evidence = record.evidence
  const [label, description, tone] = routeFor(record.route)
  const receipt = session.bundled && Object.values(proof.transactions).find(tx => tx.record_id === record.id)
  const originalUrl = validDoi(evidence.original_doi) ? 'https://doi.org/' + evidence.original_doi : ''
  el('result').innerHTML = `
    <div class="record-meta"><span>Publisher ${e(evidence.kind.replaceAll('-', ' '))}</span><time>${e(evidence.date)}</time></div>
    <h3 class="record-title">${e(evidence.title)}</h3>
    <div class="verdict ${tone}"><strong>${label}</strong><p>${description}</p></div>
    <dl class="facts"><div><dt>Notice DOI</dt><dd>${e(evidence.notice_doi)}</dd></div>
      <div><dt>Original DOI</dt><dd>${external(originalUrl, evidence.original_doi)}</dd></div></dl>
    <details class="source"><summary>Publisher notice text</summary>
      <p>${e(evidence.body)}</p>
      <div class="actions">${external(evidence.publisher, 'Publisher notice')} ${external(evidence.crossref, 'Crossref metadata')} ${external(evidence.publisher_api, 'PLOS API record')}</div></details>
    <div class="actions report-actions"><button class="button primary" type="button" data-action="verify">Verify on Studionet</button>
      <button class="button quiet" type="button" data-action="export">Export report</button>
      ${receipt ? external(receipt.explorer_url, 'Finalized receipt') : ''}</div>
    <p class="small fingerprint" title="${e(record.digest)}">Report ${e(short(record.id))}</p>`
  el('doi').value = evidence.notice_doi
  for (const button of el('notice-list').querySelectorAll('[data-report]')) {
    button.setAttribute('aria-pressed', String(button.dataset.report === record.id))
  }
}

async function loadRecent() {
  const latest = await session.read('list_reports', 12)
  renderList(latest)
}

async function lookup() {
  const doi = doiValue(el('doi').value)
  if (!validDoi(doi)) throw new Error('Enter the DOI of a PLOS ONE notice.')
  show(await session.read('get_latest', doi))
}

el('notice-list').addEventListener('click', event => {
  const id = event.target.closest('[data-report]')?.dataset.report
  if (isId(id)) session.run(async () => show(cache.get(id) || await session.read('get_report', id)))
})
el('refresh').addEventListener('click', () => session.run(loadRecent))
el('lookup').addEventListener('click', () => session.run(lookup))
el('notice-form').addEventListener('submit', event => {
  event.preventDefault()
  const doi = doiValue(el('doi').value)
  session.run(async () => {
    if (!validDoi(doi)) throw new Error('Enter a PLOS ONE notice DOI.')
    await session.transact(async () => ({ kind: 'review', method: 'review_notice', args: [doi], id: doi }))
  })
})
el('result').addEventListener('click', event => {
  const action = event.target.closest('[data-action]')?.dataset.action
  if (!action || !selected) return
  const record = selected
  if (action === 'export') saveJSON({ contract: session.address, chain_id: 61999, report: record }, 'correctiondesk-' + record.id + '.json')
  if (action === 'verify') session.run(async () => {
    const final = await verifyDigest(await session.read('get_report', record.id))
    if (canonical(final) !== canonical(record) || await digest(final.evidence) !== final.evidence_sha256) {
      throw new Error('The archived source fingerprint did not match the finalized report.')
    }
    session.message('The report and publisher evidence fingerprint match finalized Studionet state.', 'success')
  })
})
renderList(seeds)
if (seeds.length) show(seeds[0])
else if (session.address) session.run(loadRecent)
const linked = doiValue(new URLSearchParams(location.search).get('notice') || '')
if (validDoi(linked) && session.address) {
  el('doi').value = linked
  session.run(lookup)
}
