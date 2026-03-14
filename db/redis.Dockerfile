FROM redis:7-alpine

LABEL maintainer="fnb_system_admin"
LABEL description="Redis cache image for F&B System"

EXPOSE 6379

CMD ["redis-server", "--appendonly", "yes"]
