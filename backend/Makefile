.PHONY: tidy run build test docker-up docker-down

tidy:
	go mod tidy

run:
	go run ./cmd/api

build:
	go build -o bin/wout-api ./cmd/api

test:
	go test ./...

docker-up:
	docker compose up --build -d

docker-down:
	docker compose down
