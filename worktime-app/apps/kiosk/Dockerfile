FROM node:20-alpine
WORKDIR /app

# NEXT_PUBLIC_* vars are inlined at build time
ARG NEXT_PUBLIC_API_URL=http://localhost:3001
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

ARG NEXT_PUBLIC_LOCATION_ID=00000000-0000-0000-0000-000000000001
ENV NEXT_PUBLIC_LOCATION_ID=$NEXT_PUBLIC_LOCATION_ID

# Copy workspace manifests first for layer caching
COPY package.json package-lock.json ./
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/api-client/package.json ./packages/api-client/
COPY packages/ui-components/package.json ./packages/ui-components/
COPY apps/kiosk/package.json ./apps/kiosk/

RUN npm ci

# Copy source
COPY tsconfig.base.json ./
COPY packages/ ./packages/
COPY apps/kiosk/ ./apps/kiosk/

WORKDIR /app/apps/kiosk
RUN npm run build

EXPOSE 3000

CMD ["npm", "run", "start"]
