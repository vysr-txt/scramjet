
FROM node:24-bookworm

WORKDIR /app

# System dependencies
RUN apt-get update && apt-get install -y \
    curl \
    git \
    build-essential \
    pkg-config \
    libssl-dev \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Install recent Binaryen
RUN curl -fsSL \
    https://github.com/WebAssembly/binaryen/releases/download/version_133/binaryen-version_133-x86_64-linux.tar.gz \
    | tar -xz -C /usr/local --strip-components=1

# Verify wasm-opt version and required option
RUN wasm-opt --version \
    && wasm-opt --help | grep -q -- "--generate-global-effects"

# Rust toolchain
ENV CARGO_HOME=/root/.cargo
ENV RUSTUP_HOME=/root/.rustup
ENV PATH="/root/.cargo/bin:/root/.local/bin:${PATH}"

RUN curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \
    | sh -s -- -y --profile minimal

RUN rustup toolchain install nightly \
    --profile minimal \
    --component rust-src \
    --target wasm32-unknown-unknown

# Required WebAssembly tools
RUN cargo install wasm-bindgen-cli \
    --version 0.2.105 \
    --locked

RUN cargo install --git https://github.com/r58playz/wasm-snip

# pnpm
RUN corepack enable && corepack prepare pnpm@10.12.1 --activate

# Copy project
COPY . .

# Install dependencies
RUN corepack pnpm install --frozen-lockfile

# Public Wisp WebSocket URL
ARG VITE_WISP_URL=wss://waffle-scramjet.onrender.com/
ENV VITE_WISP_URL=${VITE_WISP_URL}

# Build WASM rewriter and Scramjet
RUN cd packages/core \
    && RELEASE=1 corepack pnpm rewriter:build \
    && corepack pnpm build

# Build demo frontend
RUN corepack pnpm --filter @mercuryworkshop/scramjet-demo build

EXPOSE 10000

CMD ["node", "server.js"]
