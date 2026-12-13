
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import { server } from './mocks/server';

describe('Infraestrutura de testes', () => {
  it('deve renderizar componentes React no JSDOM', () => {
    render(
      <div>
        <h1>Coworking Manager</h1>
        <button>Nova reserva</button>
      </div>,
    );

    expect(
      screen.getByRole('heading', {
        name: 'Coworking Manager',
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole('button', {
        name: 'Nova reserva',
      }),
    ).toBeEnabled();
  });

  it('deve interceptar requisicoes HTTP com MSW', async () => {
    server.use(
      http.get(
        'http://localhost:8080/api/test/health',
        () => {
          return HttpResponse.json({
            status: 'UP',
            mocked: true,
          });
        },
      ),
    );

    const response = await fetch(
      'http://localhost:8080/api/test/health',
    );

    expect(response.status).toBe(200);

    await expect(response.json()).resolves.toEqual({
      status: 'UP',
      mocked: true,
    });
  });

  it('deve limpar os dados da sessao entre os testes', () => {
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);

    localStorage.setItem('test-token', 'fake-token');
    sessionStorage.setItem('test-session', 'fake-session');

    expect(localStorage.length).toBe(1);
    expect(sessionStorage.length).toBe(1);
  });

  it('deve iniciar o proximo teste sem dados anteriores', () => {
    expect(localStorage.getItem('test-token')).toBeNull();

    expect(
      sessionStorage.getItem('test-session'),
    ).toBeNull();
  });
});
