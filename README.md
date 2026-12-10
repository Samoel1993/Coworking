# Coworking Manager

Sistema web administrativo para gerenciamento de espaços de coworking.

## Stack

- Backend: Java 21, Spring Boot 3, Maven, Spring Data JPA, Spring Security, Flyway e PostgreSQL.
- Frontend: React, TypeScript, Vite e Tailwind CSS.
- Infraestrutura: Docker e Docker Compose.

## Pré-requisitos

- Docker Engine e Docker Compose plugin.
- Git.
- Para execução fora do Docker: Java 21, Maven 3.9+ e Node.js 22+.

## Configuração inicial

1. Copie o arquivo de ambiente:

   ```bash
   cp .env.example .env
   ```

2. Edite `.env` e defina uma senha local para o PostgreSQL. Não utilize credenciais reais em arquivos versionados.

3. Construa e inicie os serviços:

   ```bash
   docker compose up --build -d
   ```

4. Consulte o estado dos serviços:

   ```bash
   docker compose ps
   ```

5. Consulte os logs:

   ```bash
   docker compose logs -f backend
   docker compose logs -f frontend
   docker compose logs -f postgres
   ```

## Endereços locais

- Frontend: http://localhost:5173
- Backend: http://localhost:8080
- OpenAPI/Swagger: http://localhost:8080/swagger-ui.html
- Health check: http://localhost:8080/actuator/health
- PostgreSQL: localhost:5432

O Swagger estará disponível quando a aplicação backend estiver iniciada e a configuração OpenAPI estiver carregada.

## Comandos úteis

Parar os serviços:

```bash
docker compose down
```

Parar e remover também o volume do banco (APAGA os dados locais):

```bash
docker compose down -v
```

Reconstruir as imagens:

```bash
docker compose build --no-cache
docker compose up -d
```

Acompanhar todos os logs:

```bash
docker compose logs -f
```

## Estrutura

```text
coworking-manager/
├── backend/
├── frontend/
├── .env.example
├── .gitignore
├── docker-compose.yml
└── README.md
```

## Migrações

As migrações SQL ficam em `backend/src/main/resources/db/migration` e são executadas automaticamente pelo Flyway durante a inicialização do backend.

A primeira migration prepara extensões PostgreSQL utilizadas pelas próximas etapas. As tabelas de negócio serão adicionadas em migrations versionadas junto com a implementação dos respectivos módulos.

## Etapas

1. Estrutura inicial e infraestrutura.
2. Segurança e autenticação.
3. Cadastros.
4. Reservas.
5. Planos e contratos.
6. Financeiro.
7. Dashboard, relatórios e auditoria.
8. Testes finais, revisão e implantação.
# Coworking
