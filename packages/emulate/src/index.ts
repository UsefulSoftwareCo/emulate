import { Command } from "commander";
import { startCommand } from "./commands/start.js";
import { initCommand } from "./commands/init.js";
import { listCommand } from "./commands/list.js";

declare const PKG_VERSION: string;
const pkg = { version: PKG_VERSION };

const defaultPort = process.env.EMULATE_PORT ?? process.env.PORT ?? "4000";

const program = new Command();

program
  .name("emulate")
  .description("Local drop-in replacement services for CI and no-network sandboxes")
  .version(pkg.version);

program
  .command("start", { isDefault: true })
  .description("Start the emulator server")
  .option("-p, --port <port>", "Base port", defaultPort)
  .option("-s, --service <services>", "Comma-separated services to enable")
  .option("--seed <file>", "Path to seed config file")
  .option("--base-url <url>", "Override advertised base URL (supports {service} template)")
  .option("--portless", "Serve over HTTPS via portless (auto-registers aliases)")
  .addHelpText(
    "after",
    `

Control plane (under /_emulate on each service):
  GET  /_emulate              HTML landing page
  GET  /_emulate/manifest     machine-readable service manifest
  GET  /_emulate/quickstart   copy/paste getting-started snippet
  GET  /_emulate/specs        spec sources and coverage status
  GET  /_emulate/coverage     per-operation coverage and summary
  GET  /_emulate/connections  copyable SDK, CLI, env, and curl snippets
  GET  /_emulate/openapi      OpenAPI document (when supported)
  Stripe also serves its OpenAPI subset at /openapi.json and /openapi.yaml.
  WorkOS supports filtered GET /user_management/users queries. Its domains
  support POST /organization_domains/:id/verify and the test control route
  POST /_emulate/organization_domains/:id/verify.
  GET  /_emulate/graphql      GraphQL surface (when supported)
  GET  /_emulate/mcp          MCP surface (when supported)
  GET  /_emulate/state        current emulator state
  GET  /_emulate/ledger       request ledger (DELETE to clear)
  GET  /_emulate/faults       armed one-shot faults (POST to arm, DELETE to clear)
  GET  /_emulate/logs         webhook deliveries and recent requests
  POST /_emulate/instances    create an instance (server-generated unguessable
                              name; optional {"instance"} body adds a prefix)
  POST /_emulate/seed         seed state
  POST /_emulate/reset        reset state
  POST /_emulate/credentials  mint a credential (bearer token, API key, or
                              OAuth client, depending on the service's auth)

Global catalog:
  GET /_emulate/services      machine-readable catalog of every hosted service

  Use /_emulate/manifest and /_emulate/coverage to discover supported surfaces
  and honest coverage, /_emulate/credentials to create credentials,
  /_emulate/seed to load fixtures, /_emulate/faults to arm one-shot failures,
  and /_emulate/ledger to validate API calls.

  Hosted services:
  Available services include vercel, github, gitlab, google, slack, apple,
  microsoft, okta, aws, resend, stripe, mongoatlas, clerk, spotify, x, workos,
  autumn, context, planetscale, miro, openai, zapier, posthog, and mcp.
  PlanetScale emulates the Doorkeeper OAuth server (DCR, literal HTTP Basic
  client auth) and the hosted MCP server at /mcp/planetscale.
  Zapier emulates Zapier's managed-mode MCP server at /api/v1/connect for
  protocol 2026-07-28 and the 2025 handshake era, with OAuth per person and a
  deterministic tool list per account; change one with
  POST /_emulate/zapier/accounts/:email/tools.
  OpenAI emulates the Responses API and Chat Completions for text at /v1, with
  API keys, per-key request limits, deterministic seeded answers, paced streams,
  and a usage record at /_emulate/openai/usage.
  Miro emulates the Miro MCP server at / and its OAuth server. Its HS256 ID
  tokens omit nonce like real Miro; seed miro.id_token_nonce: echo to change it.
  Google OIDC tokens use RS256; verify them with the instance /oauth2/v3/certs.
  Gmail users.watch pushes to Pub/Sub push subscriptions set with the
  pubsub_push_subscriptions seed field or /_emulate/google/pubsub/subscriptions,
  with an OIDC token verifiable at /oauth2/v3/certs. POST
  /_emulate/google/gmail/arrive delivers mail; /_emulate/google/gmail/preview-push
  returns a push unsent.
  MCP OAuth compliance scenarios are configured under mcp.oauth in seed data;
  see the MCP manifest seed schema for issuer, resource, DCR, and token-auth knobs.
  Microsoft Graph supports JSON mail drafts, replies, sends, and file attachments
  under /v1.0/me/messages (files smaller than 3 MB; no MIME or upload sessions).
  Microsoft Graph includes OneDrive file content upload/download routes under
  /v1.0/me/drive and /v1.0/drives/:driveId.
  X emulates v2 direct messages, DM media, webhooks with X Activity API DM
  events, and X's rate limits (x-rate-limit-* headers, 429). Seed rate_limits
  or POST /_emulate/x/rate-limits to set a limit and window per instance;
  POST /_emulate/x/dm/arrive makes a message arrive, and
  POST /_emulate/x/dm/preview-delivery returns a signed delivery unsent.
  Service host:    <service>.emulators.dev (control plane only, no shared
                   instance; create one via POST /_emulate/instances)
  Instance host:   <service>.<instance>.emulators.dev
  Local/path form: <origin>/<service>/<instance>

  The apex emulators.dev is the catalog landing page that lists every emulator
  and links to its host. Per-service docs live at https://docs.emulators.dev/
  <service>.
`,
  )
  .action(async (opts) => {
    const port = parseInt(opts.port, 10);
    if (Number.isNaN(port) || port < 1 || port > 65535) {
      console.error(`Invalid port: ${opts.port}`);
      process.exit(1);
    }
    await startCommand({
      port,
      service: opts.service,
      seed: opts.seed,
      baseUrl: opts.baseUrl,
      portless: opts.portless,
    });
  });

program
  .command("init")
  .description("Generate a starter config file")
  .option("-s, --service <service>", "Service to generate config for", "all")
  .action((opts) => {
    initCommand({ service: opts.service });
  });

program
  .command("list")
  .alias("list-services")
  .description("List available services")
  .action(() => {
    listCommand();
  });

program.parse();
