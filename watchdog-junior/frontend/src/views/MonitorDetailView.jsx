import { Link, useParams } from 'react-router';

export default function MonitorDetailView() {
  const { id } = useParams();

  return (
    <section>
      <h1>Historique du site {id}</h1>
      <Link to="/">← Retour aux sites</Link>
    </section>
  );
}
