// Q&A slides (final pitch). Content taken from "CIUP Fast Track – Q&A slides.pdf".
// Static, trusted HTML. Slides with `html: null` are placeholders still to be written.
const QA_GROUPS = [
  { q: 'Q1', label: 'Technical' },
  { q: 'Q2', label: 'Competitors' },
  { q: 'Q3', label: 'User contributions' },
];

const QA_SLIDES = [
  {
    group: 0, kicker: 'Technical build and design', title: 'How CIUP Fast Track is built',
    html: `
<div class="qa-flow">
  <div class="qa-box"><span class="qa-tag">User</span><strong>Resident’s browser</strong><p>Phone or laptop, no download needed</p></div>
  <div class="qa-arrow"><span>opens</span></div>
  <div class="qa-box qa-box-on"><span class="qa-tag">Hosting</span><strong>Render</strong><p>Runs the live website for free at maniproject.onrender.com</p></div>
  <div class="qa-arrow"><span>queries</span></div>
  <div class="qa-box qa-box-on"><span class="qa-tag">Backend</span><strong>Supabase</strong><p><b>Auth:</b> sign-up and login</p><p><b>Database:</b> contacts by house, staff type and purpose, with hours, location and languages</p></div>
  <div class="qa-box qa-code"><span class="qa-tag">Code</span><strong>GitHub / VSCode</strong><p>Version history, two builders, undo mistakes</p><div class="qa-deploy">auto-deploys to Render</div></div>
</div>
<div class="qa-notes">
  <div class="qa-note"><strong>Built by two non-engineers</strong><p>Nele and Joachim, in VS Code with Claude helping write the code.</p></div>
  <div class="qa-note"><strong>Three versions</strong><p>v0 clickable prototype → v1 after the think-aloud test → v2 live website.</p></div>
  <div class="qa-note"><strong>Privacy by design</strong><p>Only public contact data. No complaints or resident data are stored.</p></div>
</div>`,
  },
  {
    group: 0, kicker: 'Technical – features', title: 'What the app does, and its current limits',
    html: `
<div class="qa-cols">
  <div>
    <h3 class="qa-h3">The path: 5 steps</h3>
    <ol class="qa-steps">
      <li><b>Log in.</b> Own Fast Track account, clearly flagged on the sign-up page.</li>
      <li><b>Search.</b> Keywords with autocomplete, or pick a common problem category.</li>
      <li><b>Specify.</b> House, type of staff, purpose. Houses with shared management appear together; the summary can be edited.</li>
      <li><b>Contact card.</b> Opening hours, where to find it, languages spoken, plus a campus map.</li>
      <li><b>Reach out.</b> Copy the email or call, outside the app. No in-app messaging, by design.</li>
    </ol>
  </div>
  <div>
    <h3 class="qa-h3">Known limits → next step</h3>
    <div class="qa-table-wrap"><table class="qa-table">
      <thead><tr><th>Limit today</th><th>Next step</th></tr></thead>
      <tbody>
        <tr><td><b>Separate login</b> from the CIUP account</td><td>CIUP single sign-on (needs CIUP)</td></tr>
        <tr><td><b>Unknown words</b> still move to step 3</td><td>“No results” page and more keywords</td></tr>
        <tr><td><b>Contact gaps:</b> some houses publish none</td><td>Verify with house management</td></tr>
        <tr><td><b>No proof</b> that a contact replied</td><td>Progress tracker (needs staff)</td></tr>
        <tr><td><b>Free hosting</b> tier</td><td>Paid tier if usage grows</td></tr>
      </tbody>
    </table></div>
  </div>
</div>`,
  },
  {
    group: 1, kicker: 'Competitors', title: 'What residents use today, and the gap we fill',
    html: `
<div class="qa-table-wrap"><table class="qa-table qa-table-wide">
  <thead><tr><th>Option</th><th>What residents get</th><th>What’s missing</th></tr></thead>
  <tbody>
    <tr><td><b>CIUP resident portal</b> (official app)</td><td>Official information and services</td><td>Limited contact info, and sometimes out of date during our test.</td></tr>
    <tr><td><b>House WhatsApp groups</b></td><td>Quick answers from neighbours</td><td>Noisy, unofficial, nobody is responsible for an answer</td></tr>
    <tr><td><b>Reception and security</b></td><td>A person on site</td><td>Not digital; 4 of 6 residents went there first</td></tr>
    <tr><td><b>Operator apps</b> (Ma Résidence by Crous)</td><td>Report a problem, track it, message the manager</td><td>Only exist where the housing operator runs them; not at CIUP</td></tr>
    <tr class="qa-us"><td><b>CIUP Fast Track</b></td><td>Problem → right contact in a few clicks, in English, across houses</td><td>Can’t guarantee a reply yet: that needs CIUP on board</td></tr>
  </tbody>
</table></div>
<p class="qa-edge"><b>Our edge:</b> independent, needs no staff to join, built for newcomers who don’t speak French. We are a custom application for a specific problem that has not been addressed yet.</p>`,
  },
  {
    group: 2, kicker: 'User contributions', title: 'How residents shape the app',
    html: `
<div class="qa-cols">
  <div>
    <h3 class="qa-h3">So far: residents built it with us</h3>
    <ul class="qa-cards">
      <li><span class="qa-num">6</span><p><b>Interviews</b> moved the problem from “local democracy” to “who do I contact?”</p></li>
      <li><span class="qa-num">2</span><p><b>First walkthroughs</b> showed missing contacts, so contact data became the priority.</p></li>
      <li><span class="qa-num">11</span><p><b>Think-aloud points</b> on v0; 6 fixed in v1, e.g. six contact buttons cut to one.</p></li>
      <li><span class="qa-num">2</span><p><b>Resident tests</b> on v1 led to a “no results” state, more keywords and common problems higher up.</p></li>
    </ul>
  </div>
  <div>
    <h3 class="qa-h3">Next: contributing inside the app</h3>
    <ul class="qa-cards qa-next">
      <li><p><b>Flag a contact.</b> Report a missing or wrong contact; our team checks it.</p></li>
      <li><p><b>Notice board.</b> Short campus notices like “Maison internationale closed today”, in the style of Waze (Sprint 2).</p></li>
      <li><p><b>Search gaps.</b> Anonymised searches with no match become new keywords.</p></li>
      <li><p><b>Reply check.</b> One tap, “Did they answer?”, shows which contacts respond.</p></li>
    </ul>
  </div>
</div>`,
  },
];
