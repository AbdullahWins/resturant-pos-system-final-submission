# Use the same lightweight version from your docker-compose
FROM postgres:16-alpine

# (Optional) Add metadata
LABEL maintainer="fnb_system_admin"
LABEL description="Custom PostgreSQL image for F&B System"

# Environment variables can be set here as defaults,
# though your docker-compose values will override these.
ENV POSTGRES_DB=fnb_system
ENV POSTGRES_USER=postgres
ENV POSTGRES_PASSWORD=postgres

# Any .sql or .sh scripts placed in this directory are
# executed in alphabetical order when the container starts for the first time.
# Useful for seeding tables or creating additional users.
# COPY ./init-scripts/ /docker-entrypoint-initdb.d/

# Healthcheck to ensure the DB is ready before other services connect
HEALTHCHECK --interval=10s --timeout=5s --retries=5 \
  CMD pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}

# Expose the default port
EXPOSE 5432
