import { LegalPage } from '@/src/ui/murmurfield/LegalPage';
export default function ContactScreen() { return <LegalPage title="Contact" sections={[
  { title: 'Support', body: 'For app support, store-review questions, accessibility feedback, or privacy inquiries, use the support email published with Murmurfield’s App Store or Google Play listing. Please include your device model and operating-system version when reporting a technical problem.' },
  { title: 'What the app sends', body: 'Murmurfield has no in-app contact form and sends no diagnostic or personal information automatically. Contacting support is optional and occurs through your chosen email provider.' },
]} />; }
