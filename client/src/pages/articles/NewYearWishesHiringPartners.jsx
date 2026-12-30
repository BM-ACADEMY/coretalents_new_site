import { Link } from 'react-router-dom';
import { Table } from '../../components/Blocks';
import Wishes from '../../components/Wishes';

// Insights article: /insights/new-year-wishes-hiring-partners-pondicherry
// Written 30 Dec 2026. Sample messages only: no invented clients, results or statistics.
const PARTNERS = [
  'Happy New Year, [Name]. Thank you for the care you put into every profile you sent us in 2026. We look forward to building good teams with you in 2027.',
  'Dear [Name], thank you for being a hiring partner we could rely on this year. Wishing you and your team good health, steady growth and a very happy 2027.',
  'Happy New Year to everyone at [Agency]. You took the time to understand our roles before sending candidates, and it showed. Here is to another good year together.',
  'Hi [Name], some of our roles were hard to fill this year and you stayed with them. Thank you. Wishing you a bright and successful 2027.',
  'Wishing you a happy New Year, [Name]. Your honest feedback on salaries and job descriptions made us better at hiring. Please keep it coming in 2027.',
  'Happy New Year, [Name]. We are grateful for your quick replies, clear updates and patience with our changing dates. May 2027 bring you great clients and great candidates.',
];

const SHORT = [
  'Happy New Year 2027, [Name]! Thank you for all your hiring support this year.',
  'Wishing you and the [Agency] team a happy, healthy 2027. Glad to have you as our hiring partner.',
  'Happy New Year, [Name]! Thank you for every call, profile and follow-up. See you in 2027.',
  'New year, new roles, same trusted partner. Happy 2027, [Name]!',
  'இனிய புத்தாண்டு நல்வாழ்த்துகள், [Name]! Thank you for your support in 2026. Wishing you a wonderful 2027.',
];

const CLIENTS = [
  'Happy New Year, [Name]. Thank you for trusting us with your hiring in 2026. We look forward to helping you build your team in 2027.',
  'Dear [Name], thank you for your clear briefs and quick interview feedback this year. It made a real difference. Wishing you and [Company] a successful 2027.',
  'Wishing everyone at [Company] a happy New Year. It has been a pleasure to work with your team, and we are ready when your 2027 hiring plans are.',
  'Happy New Year, [Name]! May 2027 bring [Company] steady growth and the right people to support it.',
];

const CANDIDATES = [
  'Happy New Year, [Name]. Thank you for the time you gave to our interviews this year. Wishing you the right role and a great start to 2027.',
  'Hi [Name], a job search takes patience and you have shown plenty. Wishing you good news and new opportunities in 2027.',
  'Happy New Year, [Name]! We are looking forward to welcoming you on [joining date]. Call me any time if you have a question before then.',
  'Happy New Year, [Name]. We hope you are settling in well at [Company]. Wishing you a year of learning and growth.',
];

const LINKEDIN = [
  'As 2026 closes, thank you to the recruiters, consultants and placement teams who helped us find good people this year. Behind every new joiner is someone who made the calls, checked the details and followed up. Happy New Year to all our hiring partners in Pondicherry and across Tamil Nadu.',
];

const EMAIL = [
  `Subject: Thank you for 2026, and Happy New Year

Dear [Name],

As the year ends, I want to thank you and your team for your hiring support in 2026. Your help with [role or project] made a real difference to us.

We expect to hire for [roles] in the first quarter of 2027. Could we have a short call in the second week of January to go through the plan?

Wishing you, your team and your families a happy and healthy New Year.

Warm regards,
[Your name]
[Company]`,
];

export default function NewYearWishesHiringPartners() {
  return (
    <>
      <p>
        New Year&rsquo;s Day falls on Friday, 1 January 2027. It is a natural moment to thank the
        people who helped you hire this year: recruitment agencies, consultants, college placement
        officers and the clients or candidates you worked with.
      </p>
      <p>
        Below are ready-to-send New Year wishes for hiring partners in Pondicherry, grouped by who
        you are writing to. Copy one, replace the words in [brackets] and add one detail of your own.
      </p>

      <h2>New Year wishes for recruitment partners</h2>
      <p>For the agencies and consultants who source and screen candidates for you.</p>
      <Wishes items={PARTNERS} />

      <h2>Short WhatsApp wishes for hiring partners</h2>
      <p>One or two lines are enough on WhatsApp. Send them one by one with the person&rsquo;s name, not as a forward.</p>
      <Wishes items={SHORT} />

      <h2>New Year messages for clients</h2>
      <p>For recruiters and staffing teams writing to the employers they hire for.</p>
      <Wishes items={CLIENTS} />

      <h2>New Year wishes for candidates and job seekers</h2>
      <p>
        A kind message matters most to people who are waiting for an answer or a joining date. If
        someone is still waiting for interview feedback, give them the feedback along with the wish.
      </p>
      <Wishes items={CANDIDATES} />

      <h2>A New Year email and LinkedIn post you can use</h2>
      <h3>Email to a hiring partner</h3>
      <Wishes items={EMAIL} />
      <h3>LinkedIn post</h3>
      <Wishes items={LINKEDIN} />

      <h2>How to make a New Year wish feel personal</h2>
      <Table rows={[
        ['Writing to', 'Thank them for', 'Look ahead to', 'Best sent on'],
        ['Recruitment partner', 'A role they helped you fill, or their honest advice', 'Roles you plan to open in 2027', 'WhatsApp or email'],
        ['Client', 'Clear briefs and quick feedback', 'Their hiring plan for the first quarter', 'Email, then a call'],
        ['Candidate', 'Their time and patience', 'The next step, or their joining date', 'WhatsApp'],
        ['College placement officer', 'Access to students and campus support', 'Campus dates for the new year', 'Email or a visit'],
      ]} />
      <ul>
        <li><strong>Name one real thing.</strong> &ldquo;Thank you for filling the night-shift roles in June&rdquo; is worth more than a long general message.</li>
        <li><strong>Keep selling out of it.</strong> Send offers and price lists another day.</li>
        <li><strong>Protect private details.</strong> Do not name candidates, salaries or clients in a public post.</li>
        <li><strong>Send it on time.</strong> The last working days of December or the first week of January both work well.</li>
      </ul>

      <h2>Turn the greeting into a 2027 hiring plan</h2>
      <p>
        A New Year message is also an easy way to restart a conversation. In the first two weeks of
        January, share these four things with your recruitment partner:
      </p>
      <ul>
        <li>The roles you expect to open, and how many seats in each</li>
        <li>The salary band and work location</li>
        <li>The date you need people to join</li>
        <li>What worked in 2026 and what should change</li>
      </ul>
      <p>
        Plan around Pongal in mid-January, when many candidates in Puducherry and Tamil Nadu travel
        home. Our <Link to="/insights/post-deepavali-hiring-plan-tamil-nadu">post-Deepavali hiring plan</Link>{' '}
        covers how to keep offers and joining dates on track around a festival.
      </p>

      <h2>Looking for a hiring partner in Pondicherry?</h2>
      <p>
        CoreTalents is a recruitment and staffing agency based in Puducherry, hiring across Tamil
        Nadu. You pay only when a candidate joins, with no fee for profiles or interviews. See{' '}
        <Link to="/locations/puducherry">recruitment in Puducherry</Link>, our{' '}
        <Link to="/services/recruitment-staffing">recruitment and staffing service</Link> and{' '}
        <Link to="/services/campus-fresher-hiring">campus and fresher hiring</Link>.
      </p>
      <p>
        Tell us the role, number of positions, salary band and joining date, and we will send a
        written proposal within 24 hours. <Link to="/contact">Share your hiring requirement</Link>.
      </p>

      <h2>Quick answers</h2>
      <h3>What is a good New Year message for a recruitment partner?</h3>
      <p>
        Thank them for something specific, wish them and their team well, and mention that you look
        forward to working together. Two or three sentences are enough.
      </p>
      <h3>When should I send New Year wishes to hiring partners?</h3>
      <p>
        Any time from the last working days of December to the end of the first week of January.
        Send it in office hours if you are using a work number.
      </p>
      <h3>Should I send New Year wishes on WhatsApp or by email?</h3>
      <p>
        Use WhatsApp for people you already chat with there. Use email for a formal contact, a
        senior person or a message that also asks for a meeting.
      </p>
      <h3>Can I send the same message to every partner?</h3>
      <p>
        You can start from the same message, but change the name and add one line about the work you
        did together. A plain forward is easy to spot and easy to ignore.
      </p>
    </>
  );
}
