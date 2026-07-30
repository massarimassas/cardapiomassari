# Arquitetura Massari

## Princípio central

O frontend apresenta e solicita. O banco garante integridade. Funções protegem operações
sensíveis quando banco, RLS e cliente autenticado não forem suficientes.

## Primeiro marco

O primeiro marco funcional será **Massari Catalog API Ready**:

- migrations reproduzíveis;
- catálogo modelado;
- leitura pública segura;
- frontend renderizando dados reais;
- matriz de autorização coberta por testes SQL.

Esta entrega ainda não implementa esse marco. Ela estabelece apenas a base necessária.
