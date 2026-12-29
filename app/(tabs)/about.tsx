import { LegalPage } from '@/src/ui/murmurfield/LegalPage';
export default function AboutScreen() { return <LegalPage title="About Murmurfield" sections={[
  { title: 'A quieter place, made locally', body: 'Murmurfield is a free offline ambient soundscape mixer. Combine up to four simple textures—rain, thunderstorm, stream, wind, ocean, airflow, colored noise, fire, rainforest, and distant coast—then keep the mix playing while you read, work, rest, or move through your day.' },
  { title: 'Original procedural audio', body: 'Every included sound was synthesized mathematically for Murmurfield from a recorded deterministic seed. No songs, performances, field recordings, downloaded samples, radio stations, or third-party audio are included.' },
  { title: 'Private by design', body: 'There are no accounts, advertisements, purchases, analytics, notifications, or external audio requests. Saved fields and your last active mix remain on your device.' },
  { title: 'No health claims', body: 'Murmurfield is a lifestyle sound tool, not a medical or therapeutic product. It does not diagnose, treat, cure, or prevent any condition, and it does not promise sleep, focus, or health outcomes.' },
]} />; }
