FROM node:24-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci
COPY . .
ARG APP_ORIGIN=https://www.club7.org.in
ENV APP_ORIGIN=$APP_ORIGIN
ARG GOOGLE_SITE_VERIFICATION=""
ARG NEXT_PUBLIC_GA4_ID=""
ARG NEXT_PUBLIC_ANALYTICS_ENABLED=false
ENV GOOGLE_SITE_VERIFICATION=$GOOGLE_SITE_VERIFICATION
ENV NEXT_PUBLIC_GA4_ID=$NEXT_PUBLIC_GA4_ID
ENV NEXT_PUBLIC_ANALYTICS_ENABLED=$NEXT_PUBLIC_ANALYTICS_ENABLED
ENV CLUB7_PREVIEW_MODE=0
ENV CLUB7_BOOKING_MODE=online
RUN npm run build -- --webpack

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
ENV CLUB7_DB_PATH=/app/.data/club7.sqlite
COPY --from=build --chown=node:node /app /app
RUN mkdir -p /app/.data && chown node:node /app/.data
USER node
EXPOSE 3000
CMD ["npm","run","start","--","--hostname","0.0.0.0","--port","3000"]
