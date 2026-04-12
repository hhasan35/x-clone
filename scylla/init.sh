#!/bin/bash
set -e

SCYLLA_HOST=${SCYLLA_HOST:-scylla}
echo "Waiting for ScyllaDB at $SCYLLA_HOST:9042 to be ready..."

until cqlsh "$SCYLLA_HOST" 9042 -e "describe keyspaces" > /dev/null 2>&1; do
  echo "ScyllaDB not ready yet, retrying in 5s..."
  sleep 5
done

echo "ScyllaDB is ready! Applying schema..."
cqlsh "$SCYLLA_HOST" 9042 -f /scylla/init.cql
echo "Schema applied successfully!"
