# Zero-dependency Node 20 Alpine smoke runner for all 5 Apify Actors and Standby MCP endpoints.
# Pass APIFY_TOKEN at runtime via `docker run -e APIFY_TOKEN=...` or docker-compose.yml; never bake secrets into the image.
FROM node:20-alpine

LABEL org.opencontainers.image.title="apify-mcp-smoke-runner" \
      org.opencontainers.image.description="30-second containerized smoke runner for Apify Standby MCP endpoints and 256 MB batch runs" \
      org.opencontainers.image.licenses="MIT"

WORKDIR /app

COPY smoke-all.mjs ./

RUN addgroup -S runner && adduser -S runner -G runner
USER runner

ENTRYPOINT ["node", "/app/smoke-all.mjs"]
CMD ["--offline"]
