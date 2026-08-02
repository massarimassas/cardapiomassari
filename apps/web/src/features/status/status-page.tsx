import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';

import { buildInfo } from '../../lib/build-info';
import { env } from '../../lib/env';
import {
  getOperationalSnapshot,
  type OperationalCheck,
  type OperationalSnapshot,
  type OperationalStatus,
} from './operational-health';

const statusLabels: Record<OperationalStatus, string> = {
  degraded: 'Atenção',
  not_applicable: 'Aguardando conteúdo',
  operational: 'Operacional',
  unavailable: 'Indisponível',
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(value));
}

function StatusCheck({ check }: { check: OperationalCheck }) {
  return (
    <li className="status-check">
      <span
        aria-hidden="true"
        className={`status-check__mark status-check__mark--${check.status}`}
      />
      <div>
        <strong>{check.name}</strong>
        <p>{check.detail}</p>
      </div>
      <span className={`status-pill status-pill--${check.status}`}>
        {statusLabels[check.status]}
      </span>
    </li>
  );
}

export function StatusPage() {
  const snapshotQuery = useQuery<OperationalSnapshot>({
    queryKey: ['operational-status', env.storeSlug],
    queryFn: () => getOperationalSnapshot(env.storeSlug),
    retry: false,
    staleTime: 30_000,
  });
  const snapshot = snapshotQuery.data ?? null;
  const isChecking = snapshotQuery.isFetching;

  useEffect(() => {
    document.title = 'Status operacional | Massari';
  }, []);

  const allChecks = snapshot ? [...snapshot.dependencies, snapshot.business] : [];
  const hasFailure = allChecks.some((check) => check.status === 'unavailable');
  const hasWarning = allChecks.some((check) => check.status === 'degraded');
  const overallStatus = hasFailure ? 'unavailable' : hasWarning ? 'degraded' : 'operational';

  return (
    <main className="status-page">
      <header className="status-hero">
        <p className="eyebrow">Massari · Operação</p>
        <h1>Status do cardápio</h1>
        <p>Verificação segura da experiência pública e das integrações essenciais.</p>
      </header>

      <section className="status-summary" aria-live="polite">
        <div>
          <span className={`status-summary__mark status-summary__mark--${overallStatus}`} />
          <div>
            <strong>{isChecking ? 'Verificando serviços…' : statusLabels[overallStatus]}</strong>
            <p>Última leitura: {snapshot ? formatDate(snapshot.checkedAt) : 'em andamento'}</p>
          </div>
        </div>
        <button
          className="button button--secondary"
          disabled={isChecking}
          type="button"
          onClick={() => void snapshotQuery.refetch()}
        >
          {isChecking ? 'Verificando…' : 'Verificar novamente'}
        </button>
      </section>

      <div className="status-grid">
        <section className="status-card" aria-labelledby="build-title">
          <p className="eyebrow">Build Identity</p>
          <h2 id="build-title">Versão publicada</h2>
          <dl className="status-metadata">
            <div>
              <dt>Commit</dt>
              <dd>{buildInfo.commit}</dd>
            </div>
            <div>
              <dt>Build</dt>
              <dd>{formatDate(buildInfo.builtAt)}</dd>
            </div>
            <div>
              <dt>Catálogo</dt>
              <dd>{snapshot?.catalogVersion ?? 'Verificando'}</dd>
            </div>
          </dl>
        </section>

        <section className="status-card" aria-labelledby="availability-title">
          <p className="eyebrow">Availability</p>
          <h2 id="availability-title">Aplicação pública</h2>
          <ul className="status-list">
            <StatusCheck
              check={{
                detail: 'A página pública foi entregue pelo Cloudflare Pages.',
                name: 'Frontend',
                status: 'operational',
              }}
            />
          </ul>
        </section>

        <section className="status-card status-card--wide" aria-labelledby="dependencies-title">
          <p className="eyebrow">Dependency Health</p>
          <h2 id="dependencies-title">Dependências essenciais</h2>
          {snapshot ? (
            <ul className="status-list">
              {snapshot.dependencies.map((check) => (
                <StatusCheck check={check} key={check.name} />
              ))}
            </ul>
          ) : (
            <p>Executando verificações controladas…</p>
          )}
        </section>

        <section className="status-card status-card--wide" aria-labelledby="business-title">
          <p className="eyebrow">Business Health</p>
          <h2 id="business-title">Experiência de pedido</h2>
          {snapshot ? (
            <ul className="status-list">
              <StatusCheck check={snapshot.business} />
            </ul>
          ) : (
            <p>Validando o contrato comercial…</p>
          )}
        </section>
      </div>

      <footer className="status-footer">
        <a href="/">Voltar ao cardápio</a>
        <span>Nenhuma credencial ou endereço interno é exibido nesta página.</span>
      </footer>
    </main>
  );
}
