#!/bin/sh
# Builds src/lib.rs into world/scripts/people/people.wasm. Commit the new file with the change in the source.
set -e
cd "$(dirname "$0")"
cargo build --release --target wasm32-unknown-unknown --locked
cp target/wasm32-unknown-unknown/release/people.wasm ../../scripts/people/people.wasm
