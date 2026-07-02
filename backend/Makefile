.PHONY: swagger run build

swagger:
	go run github.com/swaggo/swag/cmd/swag@latest init \
		-g cmd/api/main.go \
		-o docs \
		--parseDependency \
		--parseInternal

run:
	go run ./cmd/api

build:
	go build -o bin/api ./cmd/api
