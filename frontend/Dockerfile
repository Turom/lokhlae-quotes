# Stage 1: build the French and English versions. Node.js never reaches the final image.
FROM node:26.15.1-slim AS build
WORKDIR /workspace

COPY package.json package-lock.json ./
# `npm ci` installs exactly what the lock file says.
RUN npm ci --no-audit --no-fund

COPY . .
RUN npm run build

# Stage 2: nginx serves the files and passes /api to the backend. This image does not run as root.
FROM nginxinc/nginx-unprivileged:1.31.7-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /workspace/dist/quotes/browser /usr/share/nginx/html

EXPOSE 8080
