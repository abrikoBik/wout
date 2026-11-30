FROM golang:1.22-alpine AS builder

WORKDIR /app
COPY go.mod ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -o /wout-api ./cmd/api

FROM alpine:3.20
WORKDIR /app
COPY --from=builder /wout-api /app/wout-api
COPY migrations ./migrations

EXPOSE 8080
CMD ["/app/wout-api"]
