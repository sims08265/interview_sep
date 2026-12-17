import { useOutletContext } from 'react-router';

export default function HomeView() {
  const { monitors } = useOutletContext();

  return (
    <section>
      <h1>Sites surveillés</h1>
      <p>{monitors ? `${monitors.length} sites` : 'Chargement…'}</p>
    </section>
  );
}
