// The words printed on the boards. Longer text will not fit: three lines each.
import { links, site } from '../lib/site.js';
export const PROJECTS = [
  { id: 'tracks', name: 'Tracks', text: 'Type “chai 20 gpay” and your spending is logged. It stays on your phone.', links: [['Open Tracks', links.tracks.live], ['Android app', links.tracks.apk]], code: links.tracks.code },
  { id: 'safespace', name: 'SafeSpace', text: 'Checks a suspicious link before you open it. There’s a Chrome extension too.', links: [['Check a link', links.safespace.live], ['Extension', links.safespace.extension]], code: links.safespace.code },
  { id: 'kuralagam', name: 'Kuralagam', text: 'All 1,330 couplets of the Thirukkural, with meanings in 26 languages.', links: [['Open Kuralagam', links.kuralagam.live]], code: links.kuralagam.code },
  { id: 'icarus', name: 'Icarus', text: 'You jumped. Now dodge everything on the way down.', links: [['Play Icarus', links.icarus.live]], code: links.icarus.code },
  { id: 'crawlix', name: 'Crawlix', text: 'Reads your page the way a search engine does, and shows what it trips on.', links: [['Open Crawlix', links.crawlix.live]], code: links.crawlix.code },
  { id: 'filo', name: 'Filo', text: 'Turns a message, PDF or screenshot into a reminder. Still being built.', links: [['See its offline model', links.filo.models]] },
  { id: 'contact', name: 'Say hello', text: `Something to build, fix or take apart? ${site.email}`, links: [['Email', `mailto:${site.email}`], ['GitHub', site.github], ['LinkedIn', site.linkedin], ['Rewind', '#rewind']] },
];
