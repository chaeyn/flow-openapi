# flow-openapi

A local stdio MCP server for the Flow (flow.team) OpenAPI User API. It exposes 44 Flow tools to any MCP client with only your own Flow API key: projects, tasks, posts, comments, to-dos, calendar, wiki, chat, attachments, search, employees, and divisions.

## Privacy

- The server runs on your machine. There is no hosted endpoint and no middleman, so the API key and Flow data never go to the repository owner.
- The Flow API key is read from the `FLOW_API_KEY` environment variable only. It is never printed, logged, or stored.
- No telemetry, no analytics, no log file, no database, no cache.
- Outbound connections go to `https://api.flow.team` and to file URLs that Flow itself returns (presigned uploads and attachment downloads). Nowhere else.
- Responses are returned to the MCP client as-is, except URL-like fields such as tokens and one-time links are stripped so the client's secret filter does not mask the whole response.

## Get a Flow API key

1. Open [api.flow.team/docs](https://api.flow.team/docs) and sign in to your Flow workspace.
2. Issue a personal User API key.

The key acts with your Flow permissions. Keep it private, and use one key per person.

## Register in an MCP client

Requires Node.js 20 or newer.

Run directly from GitHub with `npx`:

```json
{
  "mcpServers": {
    "flow-openapi": {
      "command": "npx",
      "args": ["-y", "github:chaeyn/flow-openapi"],
      "env": { "FLOW_API_KEY": "<your Flow API key>" }
    }
  }
}
```

Or clone the repository and run the bridge directly:

```bash
git clone https://github.com/chaeyn/flow-openapi.git
FLOW_API_KEY=<your Flow API key> node flow-openapi/flow-openapi-bridge.mjs
```

Then set the MCP client command to `node` with the absolute path to `flow-openapi-bridge.mjs` and put the key in its `FLOW_API_KEY` environment variable.

For Classify, install the Flow OpenAPI catalog plugin in Connect apps and paste the key into its `FLOW_API_KEY` field. The plugin runs the same bridge locally.

## Tools

Reading: `flow_search`, `flow_find_projects`, `flow_get_project`, `flow_query_tasks`, `flow_list_comments`, `flow_list_project_items`, `flow_get_post`, `flow_find_wiki`, `flow_get_wiki_document`, `flow_find_events`, `flow_list_calendars`, `flow_find_employees`, `flow_list_divisions`, `flow_get_my_profile`, `flow_find_alarms`, `flow_collect_project_chain`, `flow_collect_dept_chain`, `flow_get_my_worklist`, `flow_get_my_activity`, `flow_get_team_standup`, `flow_find_chat_rooms`, `flow_read_chat_messages`, `flow_search_chat_messages`, `flow_get_attachments`.

Writing: `flow_create_project`, `flow_create_column`, `flow_update_column`, `flow_create_tasks`, `flow_update_task`, `flow_create_todo`, `flow_create_wiki_document`, `flow_update_wiki`, `flow_mark_alarm_read`, `flow_upload_attachment`, `flow_save_attachment`.

Reaching other people: `flow_create_post`, `flow_create_comment`, `flow_create_schedule`, `flow_add_project_participants`, `flow_create_event`, `flow_update_event`, `send_flow_chat_message`.

Special: `flow_delete_event` deletes a calendar event and cannot be undone. `flow_api_request` calls any Flow OpenAPI endpoint with any method.

## Unattended agents and routines

- Read tools are safe to call on a schedule without anyone watching.
- Tools that post, comment, schedule, message, or add people reach other people. Clients such as Classify stop them at an approval card; if your client does not gate tool calls, do not give an unattended bot those tools.
- Do not let an unattended prompt call `flow_delete_event` or `flow_api_request`. The raw request tool can change or delete anything the key can reach.
- Name the exact tool names in the prompt, for example `flow_find_alarms`, `flow_read_chat_messages`, and `flow_search`, and say read only.

## Files on the local machine

- `flow_save_attachment` writes an attachment to `savePath` on the machine where the server runs, as the user running it, and creates parent folders. Without `savePath`, small attachments are returned as text or base64.
- `flow_upload_attachment` takes file contents as base64.

## Development

```bash
npm test
node --check flow-openapi-bridge.mjs
```

The bridge uses Node built-ins only, with no dependencies. Tests use no network and no real API key.

## License

MIT
