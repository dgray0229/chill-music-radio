import { LegalPage } from '@/src/ui/murmurfield/LegalPage';
export default function TermsScreen() { return <LegalPage title="Terms of Use" effective="Effective August 16, 2026" sections={[
  { title: '1. Acceptance', body: 'By using Murmurfield, you agree to these terms. If you do not agree, do not use the app.' },
  { title: '2. Service', body: 'Murmurfield provides an offline tool for mixing included ambient sounds. Features may change through future app updates. The app is currently provided free of charge, without accounts, ads, or purchases.' },
  { title: '3. Permitted use', body: 'You may use the app and listen to its generated soundscapes for personal, lawful purposes. You may not misuse the app, bypass platform security, falsely claim ownership of Murmurfield’s software or branding, or redistribute the app as your own product.' },
  { title: '4. Audio and intellectual property', body: 'The included sounds were procedurally created for Murmurfield without third-party samples. Murmurfield’s software, branding, artwork, and bundled audio remain protected by applicable intellectual-property law. These terms do not grant a license to resell or separately distribute the bundled asset files.' },
  { title: '5. Lifestyle use only', body: 'Murmurfield is not medical advice or a treatment. Do not use audio in a way that prevents you from hearing alarms, traffic, instructions, or other safety-critical sounds.' },
  { title: '6. Disclaimer and liability', body: 'The app is provided “as is” and “as available,” without warranties to the extent permitted by law. To the maximum extent permitted by law, Murmurfield’s operator is not liable for indirect, incidental, special, or consequential loss arising from use of the app.' },
  { title: '7. Changes and contact', body: 'Updated terms will appear on this page with a new effective date. Questions may be sent through the support contact listed on Murmurfield’s store page.' },
]} />; }
