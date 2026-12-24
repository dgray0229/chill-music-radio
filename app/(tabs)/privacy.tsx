import { LegalPage } from '@/src/ui/murmurfield/LegalPage';
export default function PrivacyScreen() { return <LegalPage title="Privacy Policy" effective="Effective August 16, 2026" sections={[
  { title: '1. Scope', body: 'This policy explains how Murmurfield handles information when you use the mobile application or read its public legal pages.' },
  { title: '2. No personal data collection', body: 'Murmurfield does not create accounts and does not collect, transmit, sell, or share personal information. The app contains no advertising SDK, analytics SDK, cross-app tracker, or behavioral profiling.' },
  { title: '3. Local app data', body: 'Your saved sound mixes, last active mix, and local playback preferences (master volume and audio mixing) are stored locally on your device so the app can restore them. This information is not transmitted to us. You can remove saved mixes inside the app; deleting the app removes its remaining local data according to your operating system.' },
  { title: '4. Network use', body: 'The sound mixer and its audio assets operate offline and do not request audio or content from external services. Your device or app store may independently process standard download, update, crash, or purchase-account information under its own terms; Murmurfield does not receive that information through the app.' },
  { title: '5. Children', body: 'Murmurfield does not knowingly collect information from children or adults. The app has no social, messaging, or user-generated-content features.' },
  { title: '6. Changes and contact', body: 'If this policy changes, the effective date on this page will be updated before any new data practice is introduced. Privacy questions may be sent through the support contact listed on Murmurfield’s store page.' },
]} />; }
