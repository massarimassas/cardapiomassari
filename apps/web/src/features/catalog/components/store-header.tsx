import { ShoppingBag, Truck } from 'lucide-react';

import { Container } from '../../../components/layout/container';
import { Badge } from '../../../components/ui/badge';
import type { StoreStatus } from '../../commerce/commercial-rules';
import type { PublicCatalog } from '../types';

type StoreHeaderProps = {
  settings: PublicCatalog['settings'];
  status: StoreStatus;
  store: PublicCatalog['store'];
};

export function StoreHeader({ settings, status, store }: StoreHeaderProps) {
  return (
    <header className="store-hero">
      <Container className="store-hero__content">
        <div className="store-hero__brand">
          <div className="store-hero__identity">
            <p className="eyebrow">Massa artesanal</p>
            <img
              className="store-hero__logo"
              src="/assets/massari/Logo_Massari_Verde.svg"
              alt={store.name}
              fetchPriority="high"
              height="480"
              width="1920"
            />
          </div>
        </div>

        <div className="store-hero__intro">
          <Badge tone={status.isOpen ? 'positive' : 'attention'}>{status.label}</Badge>
          <p>{status.detail}</p>
          {settings.coverage_intro ? <p>{settings.coverage_intro}</p> : null}
        </div>

        <div className="store-hero__details" aria-label="Informações de atendimento">
          {settings.delivery_enabled ? (
            <span>
              <Truck aria-hidden="true" />
              Entrega disponível durante o horário de funcionamento.
            </span>
          ) : null}
          {settings.pickup_enabled ? (
            <span>
              <ShoppingBag aria-hidden="true" />
              Retirada disponível
            </span>
          ) : null}
        </div>
      </Container>
    </header>
  );
}
