---
title: Build Your First Connectum Service
description: Follow a greeting contract through generation, a typed handler, a successful RPC and a rejected invalid request.
docType: concept
outline: 2
---

<script setup>
import GuideOverview from '../../.vitepress/theme/components/GuideOverview.vue';
import overview from '../../.vitepress/theme/assets/diagrams/guide/quickstart.html?raw';
import QuickstartShowcase from '../../.vitepress/theme/components/QuickstartShowcase.vue';
</script>

# Build Your First Connectum Service

Recommended first route: [Build the service step by step](/en/guide/quickstart-manual).
Use Node.js and npm for this route: define a `.proto`, generate protobuf-es
types, write a typed handler and run the service. Verify a greeting, then send an
empty name and observe `InvalidArgument`. This path needs no broker, identity
provider or telemetry backend.

The responses below were checked with the published Connectum 1.3.0 packages
from npm. The tutorial uses unpinned install commands, so a fresh install can
resolve newer versions.

Install Node.js ≥25.2.0 and [grpcurl](https://github.com/fullstorydev/grpcurl#installation)
before starting. The tutorial installs Buf and the code generator with the project.
Select Node.js and npm in the tutorial's tabs and keep those selections throughout.
Other tabs provide alternatives. See [runtime requirements and limits](/en/guide/runtime-compatibility).

<figure class="technical-diagram" data-guide-overview="quickstart" aria-label="Build and verify the first RPC">
<GuideOverview :source="overview" />
<figcaption>grpcurl uses h2c; curl over plaintext HTTP/1.1 requires changing the listener mode and restarting. Verify a greeting and a rejected invalid request before adding TLS, authentication and resilience.</figcaption>
</figure>

## What you will build

The Greeter service accepts a nonempty name and returns a greeting. The
`min_len` rule lives in the contract; the configured validation interceptor
rejects an empty name before the handler runs.

The tutorial's `Alice` request returns:

```json
{
  "message": "Hello, Alice!"
}
```

The empty-name request exits with code 67 in grpcurl. Its error begins with:

```text
ERROR:
  Code: InvalidArgument
  Message: name: must be at least 1 characters [string.min_len]
```

The remaining error details identify the field and the `string.min_len` rule.

## Choose how to start

Follow [the Greeter tutorial](/en/guide/quickstart-manual) for the recommended
first success and validation check. If you already know the file layout,
[scaffold a service](/en/guide/scaffolding) or inspect its files in
[Builder](/en/builder). The default scaffold has no constraint on the greeting
name; follow [validation setup](/en/guide/validation-setup) to add one.

## Add a protected endpoint

Stop the Greeter server before starting this example. Both use port 5000.

Use the optional example below when callers need
authentication. It selects auth and observability explicitly. Configure its
JWKS endpoint, expected issuer and audience; configure telemetry exporters separately.

A `PageService` returns private content only to an authenticated caller. The
contract owns the access requirement; the handler owns the content. OpenAPI is
generated in a separate step from the same contract and authorization reader.

<QuickstartShowcase />

::: details Greeter contract excerpt
The complete manual tutorial builds a `GreeterService` that accepts a name and
returns a greeting:

```proto
service GreeterService {
  rpc SayHello(SayHelloRequest) returns (SayHelloResponse);
}
```

This is a contract excerpt. The tutorial supplies both messages, the handler,
server, generation configuration and commands.
:::

For events, telemetry and deployment, choose an
[optional next step](/en/guide/about#choose-your-path) after the first RPC.

<GuideSections route="/en/guide/quickstart" />
