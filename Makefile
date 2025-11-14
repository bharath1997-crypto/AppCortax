.PHONY: help install dev build start test lint clean db-setup db-migrate db-seed docker-up docker-down

help:
	@echo "AppCortex Backend - Available Commands:"
	@echo "  make install      - Install dependencies"
	@echo "  make dev         - Start development server"
	@echo "  make build       - Build for production"
	@echo "  make start       - Start production server"
	@echo "  make test        - Run tests"
	@echo "  make lint        - Run linter"
	@echo "  make clean       - Clean build artifacts"
	@echo "  make db-setup    - Setup database (create, migrate, seed)"
	@echo "  make db-migrate  - Run database migrations"
	@echo "  make db-seed     - Seed database with sample data"
	@echo "  make docker-up   - Start Docker containers"
	@echo "  make docker-down - Stop Docker containers"

install:
	npm install

dev:
	npm run dev

build:
	npm run build

start:
	npm start

test:
	npm test

lint:
	npm run lint

clean:
	rm -rf dist node_modules

db-setup: db-migrate db-seed

db-migrate:
	npm run db:migrate

db-seed:
	npm run db:seed

docker-up:
	docker-compose up -d

docker-down:
	docker-compose down


