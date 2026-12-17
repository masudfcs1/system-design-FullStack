.PHONY: dev start build test db-sync setup

dev:
	node scripts/run-all.mjs dev

start:
	node scripts/run-all.mjs start

setup:
	npm run setup

db-sync:
	npm run db:sync

build:
	npm run build

test:
	npm run test
